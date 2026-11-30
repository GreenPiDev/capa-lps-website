// Ön değerlendirme talebini doğrular, sonucu hesaplar ve e-postaları gönderir. Form verisi saklanmaz; yalnızca
// talep, risk seviyesi, il ve yapı türü sayaçları artırılır.
import {
  type Answers,
  assessRisk,
  type AssessmentRequest,
  type AssessmentResponse,
  CONTACT_FIELDS,
  type ContactDetails,
  invalidContactFields,
  isAnswered,
  isProvince,
  type QuestionId,
  QUESTIONS,
} from '../shared/risk.js';
import { increment, readStatsConfig } from '../server/stats/store.js';
import { CONTACT } from '../src/content/contact.js';
import { buildCompanyEmail, buildVisitorEmail } from './_lib/emails.js';
import { sendEmail } from './_lib/resend.js';

const MAX_BODY_LENGTH = 8_000;

function respond(body: AssessmentResponse, status = 200): Response {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function parseRequest(body: unknown): AssessmentRequest | null {
  if (!isRecord(body) || !isRecord(body.answers) || !isRecord(body.contact)) return null;
  const { locale, consent, website, answers: rawAnswers, contact: rawContact } = body;
  if ((locale !== 'tr' && locale !== 'en') || consent !== true || typeof website !== 'string') return null;
  if (!isProvince(rawAnswers.province)) return null;

  const answers = { province: rawAnswers.province } as Answers;
  for (const question of Object.keys(QUESTIONS) as QuestionId[]) {
    const value = rawAnswers[question];
    if (!isAnswered(question, value)) return null;
    answers[question] = value;
  }

  const contact = {} as ContactDetails;
  for (const field of CONTACT_FIELDS) {
    const value = rawContact[field];
    if (typeof value !== 'string') return null;
    contact[field] = value.trim();
  }
  if (invalidContactFields(contact).length > 0) return null;

  return { locale, answers, contact, consent, website };
}

/** Her sayaç ayrı tutulur, aralarında bağ kurulmaz. Sayaç hatası talebi etkilemez. */
async function countRequest({ answers }: AssessmentRequest, level: string): Promise<void> {
  const config = readStatsConfig();
  if (!config) return;
  try {
    await increment(config, [
      'risk:total',
      `risk:level:${level}`,
      `risk:province:${answers.province}`,
      `risk:building:${answers.buildingType}`,
    ]);
  } catch (error) {
    console.error('İstatistik yazılamadı:', error);
  }
}

/** Başka sitelerden gelen tarayıcı isteklerini reddeder. */
function isForeignOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return false;
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  return URL.parse(origin)?.host !== host;
}

async function handlePost(request: Request): Promise<Response> {
  if (isForeignOrigin(request)) return respond({ ok: false, error: 'invalid' }, 403);

  const text = await request.text();
  if (text.length > MAX_BODY_LENGTH) return respond({ ok: false, error: 'invalid' }, 413);

  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return respond({ ok: false, error: 'invalid' }, 400);
  }

  const input = parseRequest(body);
  if (!input) return respond({ ok: false, error: 'invalid' }, 400);

  const result = assessRisk(input.answers);
  // Bot tuzağı doluysa e-posta gönderilmez, bota başarı görünür.
  if (input.website !== '') return respond({ ok: true, result, emailSent: true });

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM;
  if (!apiKey || !from) {
    console.error('RESEND_API_KEY veya RESEND_FROM tanımlı değil.');
    return respond({ ok: false, error: 'unavailable' }, 503);
  }
  const companyAddress = process.env.RISK_NOTIFY_TO || CONTACT.email.display;

  // Önce firma bildirimi gider: talep firmaya ulaşmadıysa ziyaretçiye başarı gösterilmez.
  try {
    await sendEmail(apiKey, {
      from,
      to: companyAddress,
      replyTo: input.contact.email,
      ...buildCompanyEmail(input, result),
    });
  } catch (error) {
    console.error('Firma bildirimi gönderilemedi:', error);
    return respond({ ok: false, error: 'failed' }, 502);
  }
  await countRequest(input, result.overall);

  let emailSent = true;
  try {
    await sendEmail(apiKey, {
      from,
      to: input.contact.email,
      replyTo: companyAddress,
      ...buildVisitorEmail(input, result),
    });
  } catch (error) {
    console.error('Ziyaretçi raporu gönderilemedi:', error);
    emailSent = false;
  }

  return respond({ ok: true, result, emailSent });
}

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method !== 'POST') {
      return new Response(null, { status: 405, headers: { Allow: 'POST' } });
    }
    return handlePost(request);
  },
};
