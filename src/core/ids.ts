/** Small ID helper with a fallback for environments without crypto.randomUUID. */
export function makeId(prefix: string): string {
  const random =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}-${random}`;
}

/** Keep IDs safe for use inside HTML attributes and stable across imports. */
export function sanitizeId(value: unknown, fallbackPrefix = 'id'): string {
  if (typeof value === 'string') {
    const cleaned = value.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
    if (cleaned.length > 0) return cleaned;
  }
  return makeId(fallbackPrefix);
}
