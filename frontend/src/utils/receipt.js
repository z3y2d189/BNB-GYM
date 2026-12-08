// Checks a receipt file in the browser before it is used. The server checks it again.
export const MAX_RECEIPT_SIZE = 5 * 1024 * 1024; // 5 MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'application/pdf'];
const ALLOWED_EXTENSIONS = ['jpg', 'jpeg', 'png', 'pdf'];

// Returns the name of the problem ("invalidType", "tooLarge", "emptyFile") or null when the file is fine.
// The names match the error texts in content.js (checkout section).
export function validateReceipt(file) {
  const extension = file.name.split('.').pop()?.toLowerCase() || '';
  const typeAllowed = ALLOWED_TYPES.includes(file.type) || (!file.type && ALLOWED_EXTENSIONS.includes(extension));
  if (!typeAllowed || !ALLOWED_EXTENSIONS.includes(extension)) return 'invalidType';
  if (file.size > MAX_RECEIPT_SIZE) return 'tooLarge';
  if (file.size === 0) return 'emptyFile';
  return null;
}
