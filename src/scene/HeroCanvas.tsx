import { useRef, useState, type RefObject } from 'react';
import { Canvas } from '@react-three/fiber';
import HeroStage, { type StageView } from './HeroStage';
import type { StormState } from './LightningStrike';
import VillaModel from './model/VillaModel';
import WarehouseModel from './model/WarehouseModel';

// Sıra, Hero'daki model göstergelerinin sırasıyla aynıdır.
// corner: zeminin öndeki köşesinin model merkezine göre [x, z] konumu (modeldeki BASE ölçülerinden).
const MODELS: { Model: typeof WarehouseModel; view: StageView }[] = [
  { Model: WarehouseModel, view: { corner: [-8.7, 6.9], fitWidth: 24, fitHeight: 21, targetY: 0.5 } },
  { Model: VillaModel, view: { corner: [-8.4, 7.3], fitWidth: 24, fitHeight: 23, targetY: 0.3 } },
];

export interface HeroCanvasProps {
  modelIndex: number;
  strikes: readonly number[]; // model başına yıldırım sayacı
  active: boolean; // hero ekranda ve sekme görünür
  compact: boolean; // küçük ekran veya dokunmatik cihaz: daha hafif çizim
  flashRef: RefObject<HTMLDivElement | null>;
  onReady: () => void;
  onDone: () => void;
}

export default function HeroCanvas({ modelIndex, strikes, active, compact, flashRef, onReady, onDone }: HeroCanvasProps) {
  const storm = useRef<StormState>({ dim: 0, flash: 0 });

  // İkinci model ilk gösterileceği zaman üretilir, sonra yeniden üretilmemesi için sahnede tutulur.
  const [visited, setVisited] = useState([modelIndex]);
  if (!visited.includes(modelIndex)) setVisited([...visited, modelIndex]);

  return (
    <Canvas
      frameloop={active ? 'demand' : 'never'}
      dpr={[1, compact ? 1.25 : 1.5]}
      camera={{ position: [-17, 12, 18], fov: 24, near: 1, far: 140 }}
      shadows="percentage"
      // CSS dönüşümleri tuval boyutunu değiştirmesin; dikey kaydırma dokunmatik ekranda sayfaya kalsın
      resize={{ offsetSize: true }}
      style={{ touchAction: 'pan-y' }}
    >
      <HeroStage
        storm={storm}
        flashRef={flashRef}
        view={MODELS[modelIndex].view}
        modelIndex={modelIndex}
        ambientOcclusion={!compact}
        onReady={onReady}
      />
      {MODELS.map(({ Model }, index) =>
        visited.includes(index) ? (
          <group key={index} visible={index === modelIndex}>
            <Model storm={storm} strike={strikes[index]} active={index === modelIndex} onDone={onDone} />
          </group>
        ) : null,
      )}
    </Canvas>
  );
}
