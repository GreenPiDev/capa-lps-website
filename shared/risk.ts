// Yıldırım risk ön değerlendirmesinin soru, doğrulama ve puanlama kuralları.
// Hem arayüz hem de `api/` tarafından kullanılır; tarayıcıya veya Node'a özgü kod içermez.
// DİKKAT: Puan ağırlıkları ve eşikler taslaktır, firma onayı bekler. IEC 62305-2 hesabı değildir.

/** Her sorunun seçenekleri ve puanları. `null` puan: yalnızca raporda yer alır. */
export const QUESTIONS = {
  buildingType: { industrial: null, commercial: null, other: null },
  height: { under10: 0, from10to30: 1, over30: 2 },
  environment: { dense: 0, partlyOpen: 1, exposed: 2 },
  occupancy: { low: 0, medium: 1, high: 2 },
  criticality: { standard: 0, important: 1, critical: 2 },
  lps: { present: 0, unknown: 1, none: 2 },
  spd: { present: 0, unknown: 1, none: 2 },
  earthing: { tested: 0, unknown: 1, notTested: 2 },
} as const;

export type QuestionId = keyof typeof QUESTIONS;

export function optionsOf(question: QuestionId): string[] {
  return Object.keys(QUESTIONS[question]);
}

export const AREAS = {
  exposure: ['height', 'environment'],
  impact: ['occupancy', 'criticality'],
  gap: ['lps', 'spd', 'earthing'],
} as const satisfies Record<string, readonly QuestionId[]>;

export type AreaId = keyof typeof AREAS;
export const AREA_IDS = Object.keys(AREAS) as AreaId[];

export const LEVELS = ['low', 'medium', 'high'] as const;
export type Level = (typeof LEVELS)[number];

/** Alan puanının "orta" ve "yüksek" sayıldığı alt sınırlar. */
const AREA_THRESHOLDS: Record<AreaId, { medium: number; high: number }> = {
  exposure: { medium: 2, high: 3 },
  impact: { medium: 2, high: 3 },
  gap: { medium: 2, high: 4 },
};

export const PROVINCES = [
  'Adana', 'Adıyaman', 'Afyonkarahisar', 'Ağrı', 'Aksaray', 'Amasya', 'Ankara', 'Antalya', 'Ardahan',
  'Artvin', 'Aydın', 'Balıkesir', 'Bartın', 'Batman', 'Bayburt', 'Bilecik', 'Bingöl', 'Bitlis', 'Bolu',
  'Burdur', 'Bursa', 'Çanakkale', 'Çankırı', 'Çorum', 'Denizli', 'Diyarbakır', 'Düzce', 'Edirne',
  'Elazığ', 'Erzincan', 'Erzurum', 'Eskişehir', 'Gaziantep', 'Giresun', 'Gümüşhane', 'Hakkâri', 'Hatay',
  'Iğdır', 'Isparta', 'İstanbul', 'İzmir', 'Kahramanmaraş', 'Karabük', 'Karaman', 'Kars', 'Kastamonu',
  'Kayseri', 'Kırıkkale', 'Kırklareli', 'Kırşehir', 'Kilis', 'Kocaeli', 'Konya', 'Kütahya', 'Malatya',
  'Manisa', 'Mardin', 'Mersin', 'Muğla', 'Muş', 'Nevşehir', 'Niğde', 'Ordu', 'Osmaniye', 'Rize',
  'Sakarya', 'Samsun', 'Siirt', 'Sinop', 'Sivas', 'Şanlıurfa', 'Şırnak', 'Tekirdağ', 'Tokat', 'Trabzon',
  'Tunceli', 'Uşak', 'Van', 'Yalova', 'Yozgat', 'Zonguldak',
] as const;

export type Answers = Record<QuestionId, string> & { province: string };

export const CONTACT_FIELDS = ['name', 'company', 'email', 'phone'] as const;
export type ContactField = (typeof CONTACT_FIELDS)[number];
export type ContactDetails = Record<ContactField, string>;

export const FIELD_LIMITS: Record<ContactField, number> = { name: 80, company: 120, email: 254, phone: 30 };

export interface AssessmentRequest {
  locale: 'tr' | 'en';
  answers: Answers;
  contact: ContactDetails;
  consent: boolean;
  /** Bot tuzağı: gerçek kullanıcılar bu alanı görmez, boş kalır. */
  website: string;
}

export interface AssessmentResult {
  overall: Level;
  areas: Record<AreaId, Level>;
  /** Sonucu yükselten yanıtlar. */
  factors: { question: QuestionId; option: string }[];
}

export type AssessmentError = 'invalid' | 'unavailable' | 'failed';

export type AssessmentResponse =
  | { ok: true; result: AssessmentResult; emailSent: boolean }
  | { ok: false; error: AssessmentError };

const EMAIL_PATTERN = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[^\s@<>()[\]\\,;:".]{2,}$/;
const PHONE_PATTERN = /^[+\d][\d\s().-]{6,}$/;
// Ad ve firma alanlarına bağlantı veya HTML yazılamaz (istenmeyen e-posta önlemi).
const LINK_PATTERN = /https?:|www\.|[<>]/i;

export function invalidContactFields(contact: ContactDetails): ContactField[] {
  return CONTACT_FIELDS.filter((field) => {
    const value = contact[field].trim();
    if (value.length > FIELD_LIMITS[field]) return true;
    if (field === 'email') return !EMAIL_PATTERN.test(value);
    if (field === 'phone') return value !== '' && !PHONE_PATTERN.test(value);
    return value.length < 2 || LINK_PATTERN.test(value);
  });
}

export function isAnswered(question: QuestionId, value: unknown): value is string {
  return typeof value === 'string' && Object.hasOwn(QUESTIONS[question], value);
}

export function isProvince(value: unknown): value is string {
  return typeof value === 'string' && (PROVINCES as readonly string[]).includes(value);
}

function pointsOf(question: QuestionId, option: string): number {
  const options: Record<string, number | null> = QUESTIONS[question];
  return options[option] ?? 0;
}

export function assessRisk(answers: Answers): AssessmentResult {
  const factors: AssessmentResult['factors'] = [];

  const levelOf = (area: AreaId): Level => {
    let total = 0;
    for (const question of AREAS[area]) {
      const points = pointsOf(question, answers[question]);
      total += points;
      if (points > 0) factors.push({ question, option: answers[question] });
    }
    const { medium, high } = AREA_THRESHOLDS[area];
    if (total >= high) return 'high';
    return total >= medium ? 'medium' : 'low';
  };

  const areas = { exposure: levelOf('exposure'), impact: levelOf('impact'), gap: levelOf('gap') };
  const total = AREA_IDS.reduce((sum, area) => sum + LEVELS.indexOf(areas[area]), 0);
  let overall: Level = total >= 4 ? 'high' : total >= 2 ? 'medium' : 'low';
  // Koruma açığı düşükse genel öncelik "yüksek" olmaz.
  if (overall === 'high' && areas.gap === 'low') overall = 'medium';

  return { overall, areas, factors };
}
