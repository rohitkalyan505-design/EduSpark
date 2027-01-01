/**
 * Password strength evaluation shared by registration and reset forms.
 * Returns a numeric score (0-4) and a label.
 * @param {string} password
 * @returns {{ score: number, label: string, checks: Record<string, boolean> }}
 */
export function evaluatePasswordStrength(password) {
  const value = typeof password === "string" ? password : "";
  const checks = {
    length: value.length >= 8,
    uppercase: /[A-Z]/.test(value),
    lowercase: /[a-z]/.test(value),
    number: /[0-9]/.test(value),
    special: /[^A-Za-z0-9]/.test(value),
    longEnough: value.length >= 12,
  };

  const common = new Set([
    "password",
    "password1",
    "password123",
    "12345678",
    "qwerty123",
    "letmein",
    "admin123",
    "welcome1",
  ]);
  const isCommon = common.has(value.toLowerCase());

  let score = 0;
  if (checks.length) score += 1;
  if (checks.uppercase && checks.lowercase) score += 1;
  if (checks.number) score += 1;
  if (checks.special) score += 1;
  if (checks.longEnough) score += 1;
  if (isCommon) score = Math.min(score, 1);

  // Clamp 0-4
  if (score > 4) score = 4;

  const labels = ["Very weak", "Weak", "Fair", "Strong", "Very strong"];
  return { score, label: labels[score], checks, isCommon };
}

export const PASSWORD_STRENGTH_LABELS = [
  "Very weak",
  "Weak",
  "Fair",
  "Strong",
  "Very strong",
];
