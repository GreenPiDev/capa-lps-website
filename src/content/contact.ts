// İletişim bilgilerinin tek kaynağı. Başka hiçbir yere elle yazılmaz.
// DİKKAT: Telefon ve adres yer tutucudur, gerçek bilgiler gelince yalnızca bu dosya güncellenir.
export const CONTACT = {
  email: { display: 'info@capalps.com', href: 'mailto:info@capalps.com' },
  phone: { display: '+90 000 000 00 00', href: 'tel:+900000000000' },
  address: { lines: ['Örnek Mahallesi, Örnek Caddesi No: 0', '00000 İlçe / İl'] },
  website: { display: 'www.capalps.com', href: 'https://www.capalps.com' },
} as const;

/** Konu satırı hazır e-posta bağlantısı. */
export function mailtoWithSubject(subject: string): string {
  return `${CONTACT.email.href}?subject=${encodeURIComponent(subject)}`;
}
