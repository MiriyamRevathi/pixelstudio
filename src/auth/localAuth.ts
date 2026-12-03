export interface StudioUser {
  id: string;
  name: string;
  email: string;
  handle: string;
  role: string;
  avatarColor: string;
  createdAt: number;
}

interface StoredAccount {
  user: StudioUser;
  passwordHash: string;
  salt: string;
}

const ACCOUNTS_KEY = 'pixelstudio_accounts_v1';
const SESSION_KEY = 'pixelstudio_session_v1';

const VIBRANT_AVATAR_COLORS = [
  '#7C3AED',
  '#E11D74',
  '#FF5E3A',
  '#D97706',
  '#9333EA',
  '#059669',
];

async function hashPassword(password: string, salt: string): Promise<string> {
  const text = `${salt}:${password}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(text);
    const digest = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback deterministic hash for non-crypto test runtimes
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16);
}

function readAccounts(): StoredAccount[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as StoredAccount[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeAccounts(accounts: StoredAccount[]): void {
  try {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {
    // Ignore storage quota issues quietly
  }
}

export function getCurrentSessionUser(): StudioUser | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StudioUser;
    return parsed && parsed.id && parsed.email ? parsed : null;
  } catch {
    return null;
  }
}

function persistSession(user: StudioUser | null): void {
  try {
    if (!user) {
      localStorage.removeItem(SESSION_KEY);
    } else {
      localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    }
  } catch {
    // Ignore storage quota issues quietly
  }
}

