export function normalizePhone(p: string): string {
  let cleaned = (p || '').replace(/\D/g, '');
  if (cleaned.startsWith('00')) {
    cleaned = cleaned.slice(2);
  }
  return cleaned;
}