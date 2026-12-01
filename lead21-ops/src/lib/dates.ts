/** Türkçe kısa tarih: 12.01.2026 */
export function formatTrDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  if (!y || !m || !d) return iso;
  return `${d}.${m}.${y}`;
}

/** Kısa aralık: 12.01–25.01 */
export function formatTrRange(start: string, end: string): string {
  const a = formatTrDate(start).slice(0, 5);
  const b = formatTrDate(end).slice(0, 5);
  return `${a}–${b}`;
}
