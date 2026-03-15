/**
 * Teacher password store backed by localStorage.
 * Keys are teacher IDs (strings), values are password strings.
 * Empty string = no password set yet.
 */

const STORE_KEY = "srl_teacher_passwords";

function loadStore(): Record<string, string> {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function saveStore(store: Record<string, string>): void {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(store));
  } catch {
    // ignore
  }
}

export function getTeacherPassword(teacherId: string): string {
  const store = loadStore();
  return store[teacherId] ?? "";
}

export function setTeacherPassword(teacherId: string, password: string): void {
  const store = loadStore();
  store[teacherId] = password;
  saveStore(store);
}
