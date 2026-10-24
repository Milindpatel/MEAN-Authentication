export interface RegisterForm {
  name: string;
  email: string;
  username: string;
  password: string;
}

/** True when every field has a non-blank value. */
export function allFieldsFilled(user: RegisterForm): boolean {
  return Object.values(user).every((v) => typeof v === 'string' && v.trim() !== '');
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
