// Sahnede kullanılan marka renkleri tokens.css'ten okunur; koda HEX yazılmaz.
export function readToken(name: `--color-${string}`): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}
