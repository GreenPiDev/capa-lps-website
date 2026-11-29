// İletişim bilgilerinin tek kaynağı. Başka hiçbir yere elle yazılmaz.
export const CONTACT = {
  email: { display: 'info@capalps.com', href: 'mailto:info@capalps.com' },
  phone: { display: '+90 532 389 7441', href: 'tel:+905323897441' },
  address: {
    lines: [
      'Soğanlık Yeni Mah. Baltacı Mehmetpaşa Sk.',
      'AC Moment Yapı B Blok No: 4 B, İç Kapı No: 286',
      'Kartal / İstanbul',
    ],
  },
  website: { display: 'www.capalps.com', href: 'https://www.capalps.com' },
} as const;

/** Konu satırı hazır e-posta bağlantısı. */
export function mailtoWithSubject(subject: string): string {
  return `${CONTACT.email.href}?subject=${encodeURIComponent(subject)}`;
}
