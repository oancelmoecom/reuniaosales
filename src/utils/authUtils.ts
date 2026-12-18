import type { AppDataState, UserProfile } from '../types';

const USERS_KEY = 'sales_control_users_v1';
const SESSION_KEY = 'sales_control_session_v1';
const dataKeyForUser = (userId: string) => `sales_control_data_${userId}_v1`;

export function createEmptyAppData(): AppDataState {
  return {
    clients: [],
    offerings: [],
    meetings: [],
    transactions: [],
    auditLog: [],
    settings: {
      timezone: 'America/Sao_Paulo',
      currency: 'BRL',
      defaultMeetingDurationMinutes: 60,
    },
  };
}

export async function hashPassword(password: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}::${password}`);
  const buffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function generateSalt(): string {
  const arr = new Uint8Array(16);
  crypto.getRandomValues(arr);
  return Array.from(arr)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function loadUsers(): UserProfile[] {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveUsers(users: UserProfile[]): void {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export function getActiveSessionUser(): UserProfile | null {
  try {
    const userId = localStorage.getItem(SESSION_KEY);
    if (!userId) return null;
    const users = loadUsers();
    return users.find((u) => u.id === userId) ?? null;
  } catch {
    return null;
  }
}

export function setActiveSessionUser(userId: string | null): void {
  if (userId) {
    localStorage.setItem(SESSION_KEY, userId);
  } else {
    localStorage.removeItem(SESSION_KEY);
  }
}

export async function registerLocalUser(params: {
  name: string;
  email: string;
  password: string;
  businessName?: string;
}): Promise<{ user?: UserProfile; error?: string }> {
  const email = params.email.trim().toLowerCase();
  const name = params.name.trim();
  if (!name) return { error: 'Informe seu nome completo.' };
  if (!email || !email.includes('@')) return { error: 'Informe um e-mail válido.' };
  if (params.password.length < 4) return { error: 'A senha precisa ter pelo menos 4 caracteres.' };

  const users = loadUsers();
  if (users.some((u) => u.email === email)) {
    return { error: 'Já existe uma conta cadastrada com este e-mail neste navegador.' };
  }

  const salt = generateSalt();
  const passwordHash = await hashPassword(params.password, salt);
  const id = `usr_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
  const user: UserProfile = {
    id,
    name,
    email,
    businessName: params.businessName?.trim() || undefined,
    passwordHash,
    salt,
    createdAt: new Date().toISOString(),
  };

  saveUsers([...users, user]);
  saveUserData(user.id, createEmptyAppData());
  setActiveSessionUser(user.id);
  return { user };
}

export async function authenticateLocalUser(
  emailRaw: string,
  password: string
): Promise<{ user?: UserProfile; error?: string }> {
  const email = emailRaw.trim().toLowerCase();
  const users = loadUsers();
  const found = users.find((u) => u.email === email);
  if (!found) {
    return { error: 'Conta não encontrada neste navegador. Crie sua conta primeiro.' };
  }
  const hash = await hashPassword(password, found.salt);
  if (hash !== found.passwordHash) {
    return { error: 'Senha incorreta. Tente novamente.' };
  }
  setActiveSessionUser(found.id);
  return { user: found };
}

export function updateLocalUserProfile(
  userId: string,
  updates: Partial<Pick<UserProfile, 'name' | 'businessName'>>
): UserProfile | null {
  const users = loadUsers();
  let updated: UserProfile | null = null;
  const next = users.map((u) => {
    if (u.id !== userId) return u;
    updated = {
      ...u,
      name: updates.name?.trim() || u.name,
      businessName: updates.businessName?.trim() || undefined,
    };
    return updated;
  });
  saveUsers(next);
  return updated;
}

export async function changeLocalUserPassword(
  userId: string,
  currentPassword: string,
  newPassword: string
): Promise<{ ok: boolean; error?: string }> {
  if (newPassword.length < 4) {
    return { ok: false, error: 'A nova senha precisa ter pelo menos 4 caracteres.' };
  }
  const users = loadUsers();
  const found = users.find((u) => u.id === userId);
  if (!found) return { ok: false, error: 'Usuário não encontrado.' };

  const currentHash = await hashPassword(currentPassword, found.salt);
  if (currentHash !== found.passwordHash) {
    return { ok: false, error: 'Senha atual incorreta.' };
  }

  const nextSalt = generateSalt();
  const nextHash = await hashPassword(newPassword, nextSalt);
  saveUsers(
    users.map((u) => (u.id === userId ? { ...u, salt: nextSalt, passwordHash: nextHash } : u))
  );
  return { ok: true };
}

export function loadUserData(userId: string): AppDataState {
  try {
    const raw = localStorage.getItem(dataKeyForUser(userId));
    if (!raw) return createEmptyAppData();
    const parsed = JSON.parse(raw) as Partial<AppDataState>;
    return {
      clients: Array.isArray(parsed.clients) ? parsed.clients : [],
      offerings: Array.isArray(parsed.offerings) ? parsed.offerings : [],
      meetings: Array.isArray(parsed.meetings) ? parsed.meetings : [],
      transactions: Array.isArray(parsed.transactions)
        ? parsed.transactions.map((t, idx) =>
            t && t.id ? t : { ...t, id: `tx_mig_${Date.now().toString(36)}_${idx}` }
          )
        : [],
      auditLog: Array.isArray(parsed.auditLog) ? parsed.auditLog : [],
      settings: {
        timezone: parsed.settings?.timezone || 'America/Sao_Paulo',
        currency: parsed.settings?.currency || 'BRL',
        defaultMeetingDurationMinutes: parsed.settings?.defaultMeetingDurationMinutes || 60,
      },
    };
  } catch {
    return createEmptyAppData();
  }
}

export function saveUserData(userId: string, data: AppDataState): void {
  try {
    localStorage.setItem(dataKeyForUser(userId), JSON.stringify(data));
  } catch {
    // Storage quota full fallback
  }
}
