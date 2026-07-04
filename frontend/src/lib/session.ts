export interface DineSession {
  tableNumber: string;
  nickname:    string;
  sessionId:   string; // unique per scan — used to detect stale order state
}

const KEY = "dine_session";

export function getSession(): DineSession | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    return JSON.parse(raw) as DineSession;
  } catch {
    return null;
  }
}

export function setSession(session: DineSession): void {
  localStorage.setItem(KEY, JSON.stringify(session));
}

export function clearSession(): void {
  localStorage.removeItem(KEY);
}
