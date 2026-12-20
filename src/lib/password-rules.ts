// src/lib/password-rules.ts
// The password rules the backend enforces (8-128 chars, upper, lower, digit),
// mirrored here so forms can show live feedback. The backend stays the authority.

export interface PasswordRule {
  id: "length" | "upper" | "lower" | "digit";
  label: string;
  test: (password: string) => boolean;
}

export const PASSWORD_RULES: PasswordRule[] = [
  { id: "length", label: "8 to 128 characters", test: (p) => p.length >= 8 && p.length <= 128 },
  { id: "upper", label: "An uppercase letter", test: (p) => /[A-Z]/.test(p) },
  { id: "lower", label: "A lowercase letter", test: (p) => /[a-z]/.test(p) },
  { id: "digit", label: "A number", test: (p) => /\d/.test(p) },
];

export const isStrongPassword = (password: string) => PASSWORD_RULES.every((rule) => rule.test(password));
