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

export async function signUpLocalUser(input: {
  name: string;
  email: string;
  password: string;
  role?: string;
}): Promise<StudioUser> {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  const password = input.password;

  if (name.length < 2) {
    throw new Error('Please enter your name (at least 2 characters).');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Please enter a valid email address.');
  }
  if (password.length < 6) {
    throw new Error('Password must be at least 6 characters.');
  }

  const accounts = readAccounts();
  if (accounts.some((a) => a.user.email === email)) {
    throw new Error('An account with this email already exists. Try signing in.');
  }

  const salt = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  const passwordHash = await hashPassword(password, salt);
  const handleBase = name.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14) || 'creator';

  const user: StudioUser = {
    id: `usr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    name,
    email,
    handle: `@${handleBase}`,
    role: input.role?.trim() || 'Digital Designer',
    avatarColor: VIBRANT_AVATAR_COLORS[accounts.length % VIBRANT_AVATAR_COLORS.length],
    createdAt: Date.now(),
  };

  writeAccounts([...accounts, { user, passwordHash, salt }]);
  persistSession(user);
  return user;
}

export async function signInLocalUser(input: {
  email: string;
  password: string;
}): Promise<StudioUser> {
  const email = input.email.trim().toLowerCase();
  const password = input.password;

  if (!email || !password) {
    throw new Error('Please enter both your email and password.');
  }

  const accounts = readAccounts();
  const found = accounts.find((a) => a.user.email === email);
  if (!found) {
    throw new Error('No account found for that email. Create a free studio account first.');
  }

  const computed = await hashPassword(password, found.salt);
  if (computed !== found.passwordHash) {
    throw new Error('Incorrect password. Please try again.');
  }

  persistSession(found.user);
  return found.user;
}

export async function signInDemoCreator(): Promise<StudioUser> {
  const demoEmail = 'maya@pixelstudio.art';
  const accounts = readAccounts();
  const existing = accounts.find((a) => a.user.email === demoEmail);
  if (existing) {
    persistSession(existing.user);
    return existing.user;
  }
  return signUpLocalUser({
    name: 'Maya Lin',
    email: demoEmail,
    password: 'studio-demo-password',
    role: 'Visual Director',
  });
}

export function signOutLocalUser(): void {
  persistSession(null);
}
