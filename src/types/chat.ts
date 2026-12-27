export type AvatarId =
  | 'fox'
  | 'frog'
  | 'duck'
  | 'bunny'
  | 'bot'
  | 'cat'
  | 'shiba'
  | 'owl'
  | 'axolotl'
  | 'bear';

export interface AvatarOption {
  id: AvatarId;
  name: string;
  bgColor: string;
  accentColor: string;
  tagline: string;
}

export interface UserProfile {
  id: string;
  username: string;
  avatarId: AvatarId;
  lastSeen: string;
  createdAt: string;
  updatedAt: string;
}

export type MemberStatus = 'online' | 'offline';

export interface Member {
  id: string;
  username: string;
  avatarId: AvatarId;
  status: MemberStatus;
  lastSeen: string;
  lastActiveLabel: string;
  joinedAt?: string;
  isCurrentUser: boolean;
}

export interface ReplyReference {
  messageId: string;
  senderName: string;
  previewText: string;
}

export interface MessageReaction {
  emoji: string;
  count: number;
  reactedByMe: boolean;
}

export interface ChatMessage {
  id: string;
  roomId: string;
  senderId: string;
  senderName: string;
  senderAvatarId: AvatarId;
  content: string;
  timestamp: string;
  createdAtIso: string;
  replyToId?: string | null;
  replyTo?: ReplyReference;
  reactions: MessageReaction[];
  isPinned: boolean;
  deliveryStatus?: 'sending' | 'sent' | 'failed';
  errorMessage?: string;
}

export interface RoomInfo {
  id: string;
  roomName: string;
  description: string;
  createdAt: string;
}

export interface TypingUser {
  userId: string;
  username: string;
  expiresAt: number;
}

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: 'success' | 'info' | 'error';
}
