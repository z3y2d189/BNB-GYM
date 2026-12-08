export const PROFILE_FIELDS = ['name', 'phone', 'height', 'weight'];

export function getMissingProfileFields(user) {
  return PROFILE_FIELDS.filter((field) => {
    const value = user?.[field];
    return value === null || value === undefined || String(value).trim() === '';
  });
}

export function isProfileComplete(user) {
  return getMissingProfileFields(user).length === 0;
}

export function formatMissingProfile(fields, ar) {
  const labels = {
    name: ar ? 'الاسم' : 'name',
    phone: ar ? 'رقم الهاتف' : 'phone number',
    height: ar ? 'الطول' : 'height',
    weight: ar ? 'الوزن' : 'weight',
  };
  const names = fields.map((field) => labels[field]).filter(Boolean);

  if (names.length < 2) return names[0] || '';
  if (ar) return `${names.slice(0, -1).join(' و')} و${names.at(-1)}`;
  if (names.length === 2) return names.join(' and ');
  return `${names.slice(0, -1).join(', ')}, and ${names.at(-1)}`;
}
