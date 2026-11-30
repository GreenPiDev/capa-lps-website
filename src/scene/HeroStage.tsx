import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import type { Pass } from 'three/examples/jsm/postprocessing/Pass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import type { StormState } from './LightningStrike';
import { readToken } from './palette';

/*
  Hero sahnesinin kamerası, gece ışıkları ve son işlemesi. Fon saydamdır; model doğrudan sayfanın lacivert
  zemininde durur.

  Isınmayı önlemek için Canvas "demand" modunda çalışır: yalnızca yıldırım animasyonu, açılış dönüşü ya da
  sürükleme sırasında kare çizilir. Gölge haritası model değiştiğinde birkaç kare çizilip bırakılır.
*/

/* ---------- Ayarlanabilir sabitler ---------- */

const VIEW_ELEVATION = 0.5; // açılış bakışının yüksekliği (yataydaki 1 birime karşılık)
// Her modelin kadrajı: sığması gereken genişlik ve yükseklik (birim); targetY büyüdükçe model aşağı iner
export type StageView = { corner: readonly [number, number]; fitWidth: number; fitHeight: number; targetY: number };
const VIEW_TURN = 0; // açılışta köşeye göre dönüklük (radyan); artı sağa, eksi sola
const SWEEP = 0.45; // model belirirken kameranın döndüğü açı (radyan)
const SWEEP_EASE = 2.4; // dönüşün yerine oturma hızı
const DRAG_SPEED = 0.006; // radyan / piksel

const MOON = { position: [-9, 14, 8] as const, intensity: 1.5, shadowSize: 2048, extent: 13 };
const SKY_INTENSITY = 0.75;
const RIM_INTENSITY = 1.1; // siluetin lacivert zeminden ayrılması için arkadan ışık
const ENVIRONMENT_INTENSITY = 0.55;
const AO = { radius: 0.55, distanceExponent: 1.4, thickness: 1, scale: 1.25, samples: 8, intensity: 1 };
const AO_RESOLUTION = 0.5;
const SHADOW_FRAMES = 3;
// Fırtına: tam karardığında kalan oranlar ve darbe anında eklenen parlaklık
const STORM = { environment: 0.45, moon: 0.35, sky: 0.5, flashMoon: 2.6, flashSky: 1.6 };
const BLOOM = { calm: 0.3, storm: 0.65, radius: 0.4, threshold: 1.1 };

// Saydam yüzeyler (userData.noAO) AO'nun derinlik/normal geçişine girmez
class StageAOPass extends GTAOPass {
  setSize(width: number, height: number) {
    super.setSize(Math.ceil(width * AO_RESOLUTION), Math.ceil(height * AO_RESOLUTION));
  }

  _overrideVisibility() {
    const cache = (this as unknown as { _visibilityCache: THREE.Object3D[] })._visibilityCache;
    this.scene.traverse((object) => {
      if (object.visible && object.userData.noAO) {
        object.visible = false;
        cache.push(object);
      }
    });
  }
}

// Metal ve cam yansımaları: gece göğü ile yumuşak ışık panelleri (harici HDR dosyası yok)
function useNightEnvironment() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);

  useEffect(() => {
    const room = new THREE.Scene();
    room.background = new THREE.Color(readToken('--color-navy'));
    const geometry = new THREE.PlaneGeometry(1, 1);
    const panels: [string, number, [number, number, number], [number, number]][] = [
      ['--color-mist', 1.6, [0, 8, 0], [14, 14]],
      ['--color-white', 1.4, [-8, 3, 4], [8, 3]],
      ['--color-mist', 0.9, [2, 3, 8], [10, 2]],
      ['--color-cyan', 0.7, [8, 2, -3], [8, 2]],
    ];
    const materials = panels.map(([token, intensity, position, [width, height]]) => {
      const material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
      material.color.set(readToken(token as `--color-${string}`)).multiplyScalar(intensity);
      const panel = new THREE.Mesh(geometry, material);
      panel.position.set(...position);
      panel.scale.set(width, height, 1);
      panel.lookAt(0, 0, 0);
      room.add(panel);
      return material;
    });

    const pmrem = new THREE.PMREMGenerator(gl);
    const target = pmrem.fromScene(room);
    scene.environment = target.texture;

    return () => {
      scene.environment = null;
      target.dispose();
      pmrem.dispose();
      geometry.dispose();
      materials.forEach((material) => material.dispose());
    };
  }, [gl, scene]);
}

interface Props {
  storm: RefObject<StormState>;
  flashRef: RefObject<HTMLDivElement | null>; // modelin arkasındaki CSS parlaması
  view: StageView;
  modelIndex: number;
  ambientOcclusion: boolean;
  onReady: () => void; // yeni model ilk karelerini çizince
}

export default function HeroStage({ storm, flashRef, view, modelIndex, ambientOcclusion, onReady }: Props) {
  const { gl, scene, size, viewport, frameloop, invalidate } = useThree();
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const moon = useRef<THREE.DirectionalLight>(null);
  const sky = useRef<THREE.HemisphereLight>(null);
  const shadowFrames = useRef(0);
  const yaw = useRef({ current: 0, target: 0 });

  useNightEnvironment();

  const { composer, passes, bloom } = useMemo(() => {
    const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
    const composer = new EffectComposer(gl, target);
    const list: Pass[] = [new RenderPass(scene, camera)];
    if (ambientOcclusion) {
      const ao = new StageAOPass(scene, camera, 1, 1);
      ao.updateGtaoMaterial(AO);
      ao.updatePdMaterial({ radius: 4, samples: 8, rings: 2 });
      ao.blendIntensity = AO.intensity;
      list.push(ao);
    }
    const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), BLOOM.calm, BLOOM.radius, BLOOM.threshold);
    list.push(bloom, new OutputPass());
    list.forEach((pass) => composer.addPass(pass));
    return { composer, passes: list, bloom };
  }, [gl, scene, camera, ambientOcclusion]);

  useEffect(
    () => () => {
      passes.forEach((pass) => pass.dispose());
      composer.dispose();
    },
    [composer, passes],
  );

  useEffect(() => {
    composer.setPixelRatio(viewport.dpr);
    composer.setSize(size.width, size.height);
    invalidate();
  }, [composer, size.width, size.height, viewport.dpr, invalidate]);

  // Sahne yeniden görünür olunca bir kare iste
  useEffect(() => invalidate(), [frameloop, invalidate]);

  useEffect(() => {
    gl.shadowMap.autoUpdate = false;
    gl.toneMapping = THREE.NeutralToneMapping;
    gl.setClearColor(0x000000, 0);
  }, [gl]);

  // Model değişince gölge yeniden çizilir ve kamera hafif yandan yerine döner
  useEffect(() => {
    shadowFrames.current = 0;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    yaw.current = { current: reduced ? 0 : -SWEEP, target: 0 };
    invalidate();
  }, [modelIndex, invalidate]);

  // Yatay sürükleme modeli döndürür; dikey hareket sayfayı kaydırmaya devam eder
  useEffect(() => {
    const element = gl.domElement;
    let lastX: number | null = null;
    const onDown = (event: PointerEvent) => {
      if (event.button !== 0 || !event.isPrimary) return;
      lastX = event.clientX;
      element.setPointerCapture(event.pointerId);
    };
    const onMove = (event: PointerEvent) => {
      if (lastX === null) return;
      yaw.current.target -= (event.clientX - lastX) * DRAG_SPEED;
      lastX = event.clientX;
      invalidate();
    };
    const onEnd = () => {
      lastX = null;
    };
    element.addEventListener('pointerdown', onDown);
    element.addEventListener('pointermove', onMove);
    element.addEventListener('pointerup', onEnd);
    element.addEventListener('pointercancel', onEnd);
    return () => {
      element.removeEventListener('pointerdown', onDown);
      element.removeEventListener('pointermove', onMove);
      element.removeEventListener('pointerup', onEnd);
      element.removeEventListener('pointercancel', onEnd);
    };
  }, [gl, invalidate]);

  // Öncelik 1: R3F'nin kendi çizimi yerine composer çizer
  useFrame((_, delta) => {
    const angle = yaw.current;
    angle.current = THREE.MathUtils.damp(angle.current, angle.target, SWEEP_EASE, Math.min(delta, 0.05));
    const moving = Math.abs(angle.target - angle.current) > 0.001;

    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
    const aspect = size.width / Math.max(1, size.height);
    const distance = Math.max(view.fitHeight / (2 * tan), view.fitWidth / (2 * tan * aspect));
    // Kamera öndeki köşenin karşısından VIEW_TURN kadar yanda durur; yana kaydırma, köşeyi açılışta kadrajın
    // ortasında (iletkenin üzerinde) tutar.
    const [cornerX, cornerZ] = view.corner;
    const length = Math.hypot(cornerX, cornerZ);
    camera.position
      .set(cornerX / length, VIEW_ELEVATION, cornerZ / length)
      .normalize()
      .applyAxisAngle(camera.up, angle.current - VIEW_TURN)
      .multiplyScalar(distance);
    camera.position.y += view.targetY;
    camera.lookAt(0, view.targetY, 0);
    camera.translateX(length * Math.sin(VIEW_TURN));

    if (shadowFrames.current < SHADOW_FRAMES) {
      shadowFrames.current++;
      gl.shadowMap.needsUpdate = true;
      if (shadowFrames.current === SHADOW_FRAMES) onReady();
      invalidate();
    }

    const { dim, flash } = storm.current;
    const mix = (to: number) => THREE.MathUtils.lerp(1, to, dim);
    scene.environmentIntensity = ENVIRONMENT_INTENSITY * mix(STORM.environment);
    if (moon.current) moon.current.intensity = MOON.intensity * mix(STORM.moon) + flash * STORM.flashMoon;
    if (sky.current) sky.current.intensity = SKY_INTENSITY * mix(STORM.sky) + flash * STORM.flashSky;
    if (flashRef.current) flashRef.current.style.opacity = String(Math.min(1, flash));
    bloom.strength = THREE.MathUtils.lerp(BLOOM.calm, BLOOM.storm, dim);
    composer.render();
    if (moving) invalidate();
  }, 1);

  const e = MOON.extent;
  const colors = useMemo(
    () => ({
      white: readToken('--color-white'),
      mist: readToken('--color-mist'),
      navy: readToken('--color-navy'),
      cyan: readToken('--color-cyan'),
    }),
    [],
  );

  return (
    <>
      {/* Gökyüzü dolgusu, soldan üstten ay ışığı, arkadan camgöbeği kenar ışığı */}
      <hemisphereLight ref={sky} args={[colors.mist, colors.navy, SKY_INTENSITY]} />
      <directionalLight
        ref={moon}
        castShadow
        position={[...MOON.position]}
        intensity={MOON.intensity}
        color={colors.white}
        shadow-mapSize={[MOON.shadowSize, MOON.shadowSize]}
        shadow-bias={-0.00025}
        shadow-normalBias={0.02}
        shadow-radius={3}
        shadow-camera-left={-e}
        shadow-camera-right={e}
        shadow-camera-top={e}
        shadow-camera-bottom={-e}
        shadow-camera-near={1}
        shadow-camera-far={45}
      />
      <directionalLight position={[8, 5, -6]} intensity={RIM_INTENSITY} color={colors.cyan} />
    </>
  );
}
