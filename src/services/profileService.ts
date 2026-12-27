import { PREDEFINED_AVATARS } from '../data/avatars';
import { getSupabaseClient } from '../lib/supabase';
import { AvatarId, UserProfile } from '../types/chat';
import {
  clearStoredCredentials,
  saveStoredCredentials,
} from './anonymousIdentityService';

const PROFILE_STORAGE_KEY = 'sahs67_user_profile_v2';
const LEGACY_PROFILE_STORAGE_KEY = 'sahs67_user_profile_v1';

export const USERNAME_MIN_LENGTH = 2;
export const USERNAME_MAX_LENGTH = 24;

export interface UsernameValidationResult {
  valid: boolean;
  error: string | null;
  sanitized: string;
}

export interface LocalSavedProfile {
  id?: string;
  username: string;
  avatarId: AvatarId;
  updatedAt: string;
}

export function validateUsername(raw: string): UsernameValidationResult {
  const collapsed = raw.replace(/\s+/g, ' ').trim();

  if (!raw || collapsed.length === 0) {
    return {
      valid: false,
      error: 'Please enter a username to continue.',
      sanitized: '',
    };
  }

  if (collapsed.length < USERNAME_MIN_LENGTH) {
    return {
      valid: false,
      error: `Username must be at least ${USERNAME_MIN_LENGTH} characters.`,
      sanitized: collapsed,
    };
  }

  if (collapsed.length > USERNAME_MAX_LENGTH) {
    return {
      valid: false,
      error: `Username must be ${USERNAME_MAX_LENGTH} characters or fewer.`,
      sanitized: collapsed,
    };
  }

  return {
    valid: true,
    error: null,
    sanitized: collapsed,
  };
}

export function isValidAvatarId(value: unknown): value is AvatarId {
  return (
    typeof value === 'string' &&
    PREDEFINED_AVATARS.some((avatar) => avatar.id === value)
  );
}

export function getLocalProfile(): LocalSavedProfile | null {
  try {
    window.localStorage.removeItem(LEGACY_PROFILE_STORAGE_KEY);
    const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LocalSavedProfile>;
    if (!parsed || typeof parsed.username !== 'string') return null;

    const check = validateUsername(parsed.username);
    if (!check.valid || !isValidAvatarId(parsed.avatarId)) {
      return null;
    }

    return {
      id: typeof parsed.id === 'string' ? parsed.id : undefined,
      username: check.sanitized,
      avatarId: parsed.avatarId,
      updatedAt:
        typeof parsed.updatedAt === 'string'
          ? parsed.updatedAt
          : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function saveLocalProfile(profile: {
  id?: string;
  username: string;
  avatarId: AvatarId;
}): void {
  const payload: LocalSavedProfile = {
    id: profile.id,
    username: profile.username,
    avatarId: profile.avatarId,
    updatedAt: new Date().toISOString(),
  };
  window.localStorage.removeItem(LEGACY_PROFILE_STORAGE_KEY);
  window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(payload));
}

export function clearLocalProfile(): void {
  window.localStorage.removeItem(LEGACY_PROFILE_STORAGE_KEY);
  window.localStorage.removeItem(PROFILE_STORAGE_KEY);
  clearStoredCredentials();
}

interface ProfileRpcRow {
  id: string;
  username: string;
  avatar_id: string;
  last_seen: string;
  created_at: string;
  updated_at: string;
  secret_token?: string;
}

function mapProfileRow(row: ProfileRpcRow): UserProfile {
  return {
    id: row.id,
    username: row.username,
    avatarId: isValidAvatarId(row.avatar_id) ? row.avatar_id : 'fox',
    lastSeen: row.last_seen,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function registerAnonymousProfile(input: {
  username: string;
  avatarId: AvatarId;
}): Promise<UserProfile> {
  const check = validateUsername(input.username);
  if (!check.valid) {
    throw new Error(check.error ?? 'Invalid username');
  }
  if (!isValidAvatarId(input.avatarId)) {
    throw new Error('Please select one of the 10 profile avatars.');
  }

  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('register_anonymous_profile', {
    p_username: check.sanitized,
    p_avatar_id: input.avatarId,
  });

  if (error) {
    throw new Error(error.message || 'Unable to register profile.');
  }

  const row = Array.isArray(data)
    ? (data[0] as ProfileRpcRow | undefined)
    : (data as ProfileRpcRow | null);

  if (!row || !row.secret_token) {
    throw new Error('Failed to issue anonymous profile credentials.');
  }

  saveStoredCredentials({
    userId: row.id,
    secretToken: row.secret_token,
  });
  saveLocalProfile({
    id: row.id,
    username: row.username,
    avatarId: isValidAvatarId(row.avatar_id) ? row.avatar_id : 'fox',
  });

  return mapProfileRow(row);
}

export async function getVerifiedProfile(
  userId: string,
  secretToken: string
): Promise<UserProfile | null> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('get_verified_profile', {
    p_user_id: userId,
    p_secret: secretToken,
  });

  if (error) {
    throw new Error(error.message);
  }

  const row = Array.isArray(data)
    ? (data[0] as ProfileRpcRow | undefined)
    : (data as ProfileRpcRow | null);

  return row ? mapProfileRow(row) : null;
}

export async function updateProfile(
  userId: string,
  secretToken: string,
  input: { username: string; avatarId: AvatarId }
): Promise<UserProfile> {
  const check = validateUsername(input.username);
  if (!check.valid) {
    throw new Error(check.error ?? 'Invalid username');
  }
  if (!isValidAvatarId(input.avatarId)) {
    throw new Error('Please select a valid avatar.');
  }

  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('update_anonymous_profile', {
    p_user_id: userId,
    p_secret: secretToken,
    p_username: check.sanitized,
    p_avatar_id: input.avatarId,
  });

  if (error) {
    throw new Error(error.message || 'Unable to save profile changes.');
  }

  const row = Array.isArray(data)
    ? (data[0] as ProfileRpcRow | undefined)
    : (data as ProfileRpcRow | null);

  if (!row) {
    throw new Error('Profile update returned no record.');
  }

  const mapped = mapProfileRow(row);
  saveLocalProfile({
    id: mapped.id,
    username: mapped.username,
    avatarId: mapped.avatarId,
  });
  return mapped;
}

export async function updateLastSeen(
  userId: string,
  secretToken: string
): Promise<void> {
  const supabase = getSupabaseClient();
  await supabase.rpc('touch_last_seen', {
    p_user_id: userId,
    p_secret: secretToken,
  });
}
