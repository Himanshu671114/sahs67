const IDENTITY_STORAGE_KEY = 'sahs67_anonymous_identity_v1';

export interface AnonymousIdentityCredentials {
  userId: string;
  secretToken: string;
}

export function getStoredCredentials(): AnonymousIdentityCredentials | null {
  try {
    const raw = window.localStorage.getItem(IDENTITY_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AnonymousIdentityCredentials>;
    if (
      !parsed ||
      typeof parsed.userId !== 'string' ||
      !parsed.userId ||
      typeof parsed.secretToken !== 'string' ||
      parsed.secretToken.length < 32
    ) {
      return null;
    }
    return {
      userId: parsed.userId,
      secretToken: parsed.secretToken,
    };
  } catch {
    return null;
  }
}

export function saveStoredCredentials(
  creds: AnonymousIdentityCredentials
): void {
  window.localStorage.setItem(IDENTITY_STORAGE_KEY, JSON.stringify(creds));
}

export function clearStoredCredentials(): void {
  window.localStorage.removeItem(IDENTITY_STORAGE_KEY);
}
