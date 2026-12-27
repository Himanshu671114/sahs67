import { getSupabaseClient } from '../lib/supabase';
import { AvatarId, Member, RoomInfo } from '../types/chat';
import { formatRelativeLastSeen } from '../utils/time';
import { isValidAvatarId } from './profileService';

interface RoomRow {
  id: string;
  room_name: string;
  description: string;
  created_at: string;
}

interface JoinedProfile {
  id: string;
  username: string;
  avatar_id: string;
  last_seen: string;
}

interface RoomMemberQueryRow {
  joined_at: string;
  profile: JoinedProfile | JoinedProfile[] | null;
}

export async function ensureSahsRoomMembership(
  userId: string,
  secretToken: string
): Promise<RoomInfo> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc(
    'ensure_sahs_membership_for_user',
    {
      p_user_id: userId,
      p_secret: secretToken,
    }
  );

  if (error) {
    throw new Error(error.message);
  }

  const row = Array.isArray(data)
    ? (data[0] as RoomRow | undefined)
    : (data as RoomRow | null);

  if (!row) {
    throw new Error('Could not resolve the SAHS 6-7 room.');
  }

  return {
    id: row.id,
    roomName: row.room_name,
    description: row.description,
    createdAt: row.created_at,
  };
}

export interface RawRegisteredMember {
  id: string;
  username: string;
  avatarId: AvatarId;
  lastSeen: string;
  joinedAt: string;
}

export async function fetchRegisteredRoomMembers(
  roomId: string
): Promise<RawRegisteredMember[]> {
  const supabase = getSupabaseClient();

  const { data, error } = await supabase
    .from('room_members')
    .select(
      'joined_at, profile:profiles!inner(id, username, avatar_id, last_seen)'
    )
    .eq('room_id', roomId)
    .returns<RoomMemberQueryRow[]>();

  if (error) {
    throw new Error(error.message);
  }

  const members: RawRegisteredMember[] = [];
  for (const row of data ?? []) {
    const profileObj = Array.isArray(row.profile)
      ? row.profile[0]
      : row.profile;
    if (!profileObj) continue;

    members.push({
      id: profileObj.id,
      username: profileObj.username,
      avatarId: isValidAvatarId(profileObj.avatar_id)
        ? profileObj.avatar_id
        : 'fox',
      lastSeen: profileObj.last_seen,
      joinedAt: row.joined_at,
    });
  }

  return members.sort((a, b) => a.username.localeCompare(b.username));
}

export function buildMemberDirectoryList(
  rawMembers: RawRegisteredMember[],
  currentUserId: string,
  onlineUserIds: Set<string>,
  nowMs: number
): Member[] {
  return rawMembers
    .map((member) => {
      const isOnline = onlineUserIds.has(member.id);
      return {
        id: member.id,
        username: member.username,
        avatarId: member.avatarId,
        status: isOnline ? ('online' as const) : ('offline' as const),
        lastSeen: member.lastSeen,
        lastActiveLabel: isOnline
          ? 'Active now'
          : formatRelativeLastSeen(member.lastSeen, nowMs),
        joinedAt: member.joinedAt,
        isCurrentUser: member.id === currentUserId,
      };
    })
    .sort((a, b) => {
      if (a.isCurrentUser !== b.isCurrentUser) {
        return a.isCurrentUser ? -1 : 1;
      }
      if (a.status !== b.status) {
        return a.status === 'online' ? -1 : 1;
      }
      return a.username.localeCompare(b.username);
    });
}
