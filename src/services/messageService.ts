import { getSupabaseClient } from '../lib/supabase';
import {
  AvatarId,
  ChatMessage,
  MessageReaction,
  ReplyReference,
} from '../types/chat';
import { formatMessageTime } from '../utils/time';
import { isValidAvatarId } from './profileService';

export const MAX_MESSAGE_LENGTH = 2000;

interface MessageProfileJoin {
  id: string;
  username: string;
  avatar_id: string;
}

interface ReactionRow {
  user_id: string;
  emoji: string;
}

interface MessageQueryRow {
  id: string;
  room_id: string;
  user_id: string;
  content: string;
  reply_to_id: string | null;
  is_pinned: boolean;
  created_at: string;
  sender?: MessageProfileJoin | MessageProfileJoin[] | null;
  reactions?: ReactionRow[] | null;
}

function aggregateReactions(
  rows: ReactionRow[] | null | undefined,
  currentUserId: string
): MessageReaction[] {
  if (!rows || rows.length === 0) return [];
  const counts = new Map<string, { count: number; reactedByMe: boolean }>();

  for (const row of rows) {
    const existing = counts.get(row.emoji) ?? { count: 0, reactedByMe: false };
    counts.set(row.emoji, {
      count: existing.count + 1,
      reactedByMe: existing.reactedByMe || row.user_id === currentUserId,
    });
  }

  return Array.from(counts.entries()).map(([emoji, info]) => ({
    emoji,
    count: info.count,
    reactedByMe: info.reactedByMe,
  }));
}

export function mapMessageRow(
  row: MessageQueryRow,
  currentUserId: string,
  fallbackProfile?: { username: string; avatarId: AvatarId },
  replyLookup?: Map<string, { senderName: string; content: string }>
): ChatMessage {
  const senderObj = Array.isArray(row.sender) ? row.sender[0] : row.sender;
  const senderName =
    senderObj?.username ?? fallbackProfile?.username ?? 'Classmate';
  const senderAvatarId: AvatarId =
    senderObj && isValidAvatarId(senderObj.avatar_id)
      ? senderObj.avatar_id
      : fallbackProfile?.avatarId ?? 'fox';

  let replyTo: ReplyReference | undefined;
  if (row.reply_to_id && replyLookup) {
    const parent = replyLookup.get(row.reply_to_id);
    if (parent) {
      replyTo = {
        messageId: row.reply_to_id,
        senderName: parent.senderName,
        previewText: parent.content,
      };
    }
  }

  return {
    id: row.id,
    roomId: row.room_id,
    senderId: row.user_id,
    senderName,
    senderAvatarId,
    content: row.content,
    timestamp: formatMessageTime(row.created_at),
    createdAtIso: row.created_at,
    replyToId: row.reply_to_id,
    replyTo,
    reactions: aggregateReactions(row.reactions, currentUserId),
    isPinned: Boolean(row.is_pinned),
    deliveryStatus: 'sent',
  };
}

export async function fetchRoomMessages(
  roomId: string,
  currentUserId: string
): Promise<ChatMessage[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('messages')
    .select(
      'id, room_id, user_id, content, reply_to_id, is_pinned, created_at, sender:profiles(id, username, avatar_id), reactions:message_reactions(user_id, emoji)'
    )
    .eq('room_id', roomId)
    .order('created_at', { ascending: true })
    .returns<MessageQueryRow[]>();

  if (error) {
    throw new Error(error.message);
  }

  const rows = data ?? [];
  const replyLookup = new Map<string, { senderName: string; content: string }>();

  for (const row of rows) {
    const senderObj = Array.isArray(row.sender) ? row.sender[0] : row.sender;
    replyLookup.set(row.id, {
      senderName: senderObj?.username ?? 'Classmate',
      content: row.content,
    });
  }

  return rows.map((row) =>
    mapMessageRow(row, currentUserId, undefined, replyLookup)
  );
}

export async function fetchMessageById(
  messageId: string,
  currentUserId: string,
  replyLookup?: Map<string, { senderName: string; content: string }>
): Promise<ChatMessage | null> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('messages')
    .select(
      'id, room_id, user_id, content, reply_to_id, is_pinned, created_at, sender:profiles(id, username, avatar_id), reactions:message_reactions(user_id, emoji)'
    )
    .eq('id', messageId)
    .maybeSingle<MessageQueryRow>();

  if (error) {
    throw new Error(error.message);
  }

  if (!data) return null;
  return mapMessageRow(data, currentUserId, undefined, replyLookup);
}

export async function sendRoomMessage(input: {
  roomId: string;
  userId: string;
  secretToken: string;
  senderProfile: { username: string; avatarId: AvatarId };
  content: string;
  replyToId?: string | null;
}): Promise<ChatMessage> {
  const trimmed = input.content.trim();
  if (!trimmed) {
    throw new Error('Message cannot be empty.');
  }
  if (trimmed.length > MAX_MESSAGE_LENGTH) {
    throw new Error(`Message exceeds ${MAX_MESSAGE_LENGTH} characters.`);
  }

  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('send_room_message', {
    p_room_id: input.roomId,
    p_user_id: input.userId,
    p_secret: input.secretToken,
    p_content: trimmed,
    p_reply_to_id: input.replyToId ?? null,
  });

  if (error) {
    throw new Error(error.message);
  }

  const row = Array.isArray(data)
    ? (data[0] as MessageQueryRow | undefined)
    : (data as MessageQueryRow | null);

  if (!row) {
    throw new Error('Message insert returned no record.');
  }

  return mapMessageRow(row, input.userId, input.senderProfile);
}

export async function deleteOwnMessage(
  messageId: string,
  userId: string,
  secretToken: string
): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.rpc('delete_own_message', {
    p_message_id: messageId,
    p_user_id: userId,
    p_secret: secretToken,
  });

  if (error) {
    throw new Error(error.message);
  }
}

export async function toggleMessagePin(
  messageId: string,
  userId: string,
  secretToken: string
): Promise<boolean> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('toggle_message_pin_for_user', {
    p_message_id: messageId,
    p_user_id: userId,
    p_secret: secretToken,
  });

  if (error) {
    throw new Error(error.message);
  }

  return Boolean(data);
}

export async function toggleMessageReaction(input: {
  messageId: string;
  userId: string;
  secretToken: string;
  emoji: string;
}): Promise<boolean> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc(
    'toggle_message_reaction_for_user',
    {
      p_message_id: input.messageId,
      p_user_id: input.userId,
      p_secret: input.secretToken,
      p_emoji: input.emoji,
    }
  );

  if (error) {
    throw new Error(error.message);
  }

  return Boolean(data);
}
