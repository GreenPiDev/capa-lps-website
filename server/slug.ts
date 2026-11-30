const SLUG_MAX = 80;
const TURKISH_LETTERS: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' };

/** Başlıktan adres parçası: Türkçe harfler sadeleşir, kalan her şey tire olur. Boş kalırsa `post`. */
export function toSlug(title: string): string {
  const slug = title
    .toLocaleLowerCase('tr')
    .replace(/[çğıöşü]/g, (letter) => TURKISH_LETTERS[letter])
    .normalize('NFKD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, SLUG_MAX)
    .replace(/^-+|-+$/g, '');
  return slug || 'post';
}
