// Rapor e-postaları. Metinler sitenin çeviri dosyalarından gelir.
import { AREA_IDS, type AssessmentRequest, type AssessmentResult, type QuestionId, QUESTIONS } from '../../shared/risk.js';
import { CONTACT } from '../../src/content/contact.js';
import { SITE } from '../../src/content/site.js';
import en from '../../src/locales/en/risk.json' with { type: 'json' };
import tr from '../../src/locales/tr/risk.json' with { type: 'json' };

// E-posta istemcileri CSS değişkeni desteklemez; `src/styles/tokens.css` paletinin kopyasıdır.
const COLOR = { night: '#01132F', blue: '#007BFF', mist: '#B8C5D6', white: '#F8FAFF' } as const;

type Copy = typeof tr;
const COPY: Record<AssessmentRequest['locale'], Copy> = { tr, en };

interface Section {
  title: string;
  rows: [label: string, value: string][];
}

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ESCAPES[char]);
}

function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (match, key: string) => values[key] ?? match);
}

function optionLabel(copy: Copy, question: QuestionId, option: string): string {
  const options: Record<string, { label: string }> = copy.questions[question].options;
  return options[option].label;
}

function reportSections(copy: Copy, input: AssessmentRequest, result: AssessmentResult): Section[] {
  const factors: Section['rows'] = result.factors.map(({ question, option }) => {
    const notes: Record<string, string> = copy.factors[question as keyof Copy['factors']];
    return [copy.questions[question].label, notes[option]];
  });

  return [
    {
      title: copy.result.areasTitle,
      rows: AREA_IDS.map((area) => [copy.areas[area], copy.levels[result.areas[area]]]),
    },
    {
      title: copy.result.factorsTitle,
      rows: factors.length > 0 ? factors : [['—', copy.result.noFactors]],
    },
    {
      title: copy.email.answersTitle,
      rows: [
        [copy.province.label, input.answers.province],
        ...(Object.keys(QUESTIONS) as QuestionId[]).map((question): Section['rows'][number] => [
          copy.questions[question].label,
          optionLabel(copy, question, input.answers[question]),
        ]),
      ],
    },
  ];
}

interface Document {
  title: string;
  intro: string;
  highlight: string;
  highlightText: string;
  sections: Section[];
  footer: string[];
}

function render({ title, intro, highlight, highlightText, sections, footer }: Document) {
  const paragraph = (text: string) => `<p style="margin:0 0 12px;line-height:1.6">${escapeHtml(text)}</p>`;
  const table = ({ title: heading, rows }: Section) =>
    `<h2 style="margin:28px 0 8px;font-size:17px">${escapeHtml(heading)}</h2>` +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse">` +
    rows
      .map(
        ([label, value]) =>
          `<tr><td style="padding:10px 0;border-bottom:1px solid ${COLOR.mist};line-height:1.5">` +
          `<strong>${escapeHtml(label)}</strong><br>${escapeHtml(value)}</td></tr>`,
      )
      .join('') +
    '</table>';

  const html =
    `<!doctype html><html><body style="margin:0;padding:16px;background:${COLOR.white};color:${COLOR.night};` +
    `font-family:Arial,Helvetica,sans-serif;font-size:15px"><div style="max-width:600px;margin:0 auto">` +
    `<p style="margin:0 0 4px;color:${COLOR.blue};font-size:20px;font-weight:bold">${escapeHtml(SITE.brand)}</p>` +
    `<h1 style="margin:0 0 16px;font-size:22px">${escapeHtml(title)}</h1>` +
    paragraph(intro) +
    `<div style="margin:20px 0;padding:16px;background:${COLOR.night};color:${COLOR.white}">` +
    `<p style="margin:0 0 8px;font-size:20px;font-weight:bold">${escapeHtml(highlight)}</p>` +
    `<p style="margin:0;line-height:1.6">${escapeHtml(highlightText)}</p></div>` +
    sections.map(table).join('') +
    `<div style="margin-top:28px">${footer.map(paragraph).join('')}</div>` +
    '</div></body></html>';

  const text = [
    title,
    intro,
    `${highlight}\n${highlightText}`,
    ...sections.map(({ title: heading, rows }) =>
      [heading, ...rows.map(([label, value]) => `- ${label}: ${value}`)].join('\n'),
    ),
    ...footer,
  ].join('\n\n');

  return { html, text };
}

function reportDocument(copy: Copy, input: AssessmentRequest, result: AssessmentResult) {
  return {
    highlight: `${copy.result.overallTitle}: ${copy.levels[result.overall]}`,
    highlightText: copy.result.summaries[result.overall],
    sections: reportSections(copy, input, result),
  };
}

export function buildVisitorEmail(input: AssessmentRequest, result: AssessmentResult) {
  const copy = COPY[input.locale];
  const subject = fill(copy.email.visitorSubject, { brand: SITE.brand });

  return {
    subject,
    ...render({
      title: copy.title,
      intro: copy.email.visitorIntro,
      ...reportDocument(copy, input, result),
      footer: [
        copy.disclaimer,
        fill(copy.email.contactLine, { email: CONTACT.email.display }),
        fill(copy.email.ignoreLine, { brand: SITE.brand }),
      ],
    }),
  };
}

/** Firma bildirimi her zaman Türkçedir ve iletişim bilgilerini içerir. */
export function buildCompanyEmail(input: AssessmentRequest, result: AssessmentResult) {
  const { contact } = input;
  const report = reportDocument(tr, input, result);

  return {
    subject: fill(tr.email.companySubject, { company: contact.company, level: tr.levels[result.overall] }),
    ...render({
      title: tr.email.companyTitle,
      intro: tr.email.companyIntro,
      ...report,
      sections: [
        {
          title: tr.email.contactTitle,
          rows: [
            [tr.contact.fields.name, contact.name],
            [tr.contact.fields.company, contact.company],
            [tr.contact.fields.email, contact.email],
            [tr.contact.fields.phone, contact.phone || '—'],
            [tr.email.languageLabel, tr.email.languages[input.locale]],
          ],
        },
        ...report.sections,
      ],
      footer: [tr.disclaimer],
    }),
  };
}
