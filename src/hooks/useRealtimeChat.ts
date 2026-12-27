import { RealtimeChannel } from '@supabase/supabase-js';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SAHS_CHANNEL_NAME } from '../constants/channel';
import { getSupabaseClient } from '../lib/supabase';
import { getStoredCredentials } from '../services/anonymousIdentityService';
import {
  buildMemberDirectoryList,
  ensureSahsRoomMembership,
  fetchRegisteredRoomMembers,
  RawRegisteredMember,
} from '../services/memberService';
import {
  deleteOwnMessage,
  fetchMessageById,
  fetchRoomMessages,
  sendRoomMessage,
  toggleMessagePin,
  toggleMessageReaction,
} from '../services/messageService';
import { notifyIncomingChatMessage } from '../services/notificationService';
import { isValidAvatarId, updateLastSeen } from '../services/profileService';
import {
  ChatMessage,
  Member,
  ReplyReference,
  RoomInfo,
  TypingUser,
  UserProfile,
} from '../types/chat';

export type RealtimeConnectionState =
  | 'connecting'
  | 'connected'
  | 'reconnecting';

interface UseRealtimeChatResult {
  room: RoomInfo | null;
  members: Member[];
  messages: ChatMessage[];
  typingUsers: TypingUser[];
  loading: boolean;
  error: string | null;
  connectionState: RealtimeConnectionState;
  sendMessage: (content: string, replyTo?: ReplyReference) => Promise<void>;
  retryFailedMessage: (failedMessageId: string) => Promise<void>;
  deleteMessage: (messageId: string) => Promise<void>;
  toggleReaction: (messageId: string, emoji: string) => Promise<void>;
  togglePin: (messageId: string) => Promise<void>;
  notifyTyping: () => void;
  stopTyping: () => void;
  reloadWorkspace: () => Promise<void>;
}

const TYPING_IDLE_TIMEOUT_MS = 2400;
const TYPING_THROTTLE_MS = 1800;
const TYPING_EXPIRY_MS = 3500;
const LAST_SEEN_HEARTBEAT_MS = 60_000;

export function useRealtimeChat(
  currentUser: UserProfile | null,
  onToastError: (title: string, description?: string) => void,
  onSessionInvalidated?: () => void
): UseRealtimeChatResult {
  const [room, setRoom] = useState<RoomInfo | null>(null);
  const [rawMembers, setRawMembers] = useState<RawRegisteredMember[]>([]);
  const [onlineUserIds, setOnlineUserIds] = useState<Set<string>>(new Set());
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [typingMap, setTypingMap] = useState<Record<string, TypingUser>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [connectionState, setConnectionState] =
    useState<RealtimeConnectionState>('connecting');
  const [clockMs, setClockMs] = useState(() => Date.now());

  const channelRef = useRef<RealtimeChannel | null>(null);
  const currentUserRef = useRef<UserProfile | null>(currentUser);
  const rawMembersRef = useRef<RawRegisteredMember[]>([]);
  const messagesRef = useRef<ChatMessage[]>([]);
  const lastTypingSentAtRef = useRef<number>(0);
  const typingStopTimerRef = useRef<number | null>(null);
  const isCurrentlyTypingRef = useRef<boolean>(false);

  currentUserRef.current = currentUser;
  rawMembersRef.current = rawMembers;
  messagesRef.current = messages;

  // Periodic tick to keep relative "5 minutes ago" last_seen labels fresh
  useEffect(() => {
    const interval = window.setInterval(() => {
      setClockMs(Date.now());
      setTypingMap((prev) => {
        const now = Date.now();
        let changed = false;
        const next: Record<string, TypingUser> = {};
        for (const [uid, entry] of Object.entries(prev)) {
          if (entry.expiresAt > now) {
            next[uid] = entry;
          } else {
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    }, 15_000);

    return () => window.clearInterval(interval);
  }, []);

  const buildReplyLookup = useCallback(() => {
    const lookup = new Map<string, { senderName: string; content: string }>();
    for (const msg of messagesRef.current) {
      lookup.set(msg.id, {
        senderName: msg.senderName,
        content: msg.content,
      });
    }
    return lookup;
  }, []);

  const loadWorkspaceData = useCallback(async (user: UserProfile) => {
    setLoading(true);
    setError(null);
    try {
      const creds = getStoredCredentials();
      if (!creds || creds.userId !== user.id) {
        throw new Error('Missing local profile credentials.');
      }

      const resolvedRoom = await ensureSahsRoomMembership(
        user.id,
        creds.secretToken
      );
      const [memberRows, messageRows] = await Promise.all([
        fetchRegisteredRoomMembers(resolvedRoom.id),
        fetchRoomMessages(resolvedRoom.id, user.id),
      ]);

      setRoom(resolvedRoom);
      setRawMembers(memberRows);
      setMessages(messageRows);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Failed to load SAHS 6-7 workspace from Supabase.';
      if (
        message.includes('Invalid profile credentials') ||
        message.includes('Missing local profile credentials')
      ) {
        onSessionInvalidated?.();
        return;
      }
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [onSessionInvalidated]);

  useEffect(() => {
    if (!currentUser) {
      setRoom(null);
      setRawMembers([]);
      setMessages([]);
      setOnlineUserIds(new Set());
      setTypingMap({});
      setLoading(false);
      return;
    }

    void loadWorkspaceData(currentUser);
  }, [currentUser?.id, loadWorkspaceData]);

  // Reflect current user's profile updates immediately in local lists
  useEffect(() => {
    if (!currentUser) return;
    setRawMembers((prev) =>
      prev.map((m) =>
        m.id === currentUser.id
          ? {
              ...m,
              username: currentUser.username,
              avatarId: currentUser.avatarId,
            }
          : m
      )
    );
    setMessages((prev) =>
      prev.map((msg) =>
        msg.senderId === currentUser.id
          ? {
              ...msg,
              senderName: currentUser.username,
              senderAvatarId: currentUser.avatarId,
            }
          : msg
      )
    );
  }, [currentUser?.id, currentUser?.username, currentUser?.avatarId]);

  const broadcastTyping = useCallback((isTyping: boolean) => {
    const channel = channelRef.current;
    const user = currentUserRef.current;
    if (!channel || !user) return;

    void channel.send({
      type: 'broadcast',
      event: 'typing',
      payload: {
        userId: user.id,
        username: user.username,
        isTyping,
      },
    });
  }, []);

  const stopTyping = useCallback(() => {
    if (typingStopTimerRef.current !== null) {
      window.clearTimeout(typingStopTimerRef.current);
      typingStopTimerRef.current = null;
    }
    if (isCurrentlyTypingRef.current) {
      isCurrentlyTypingRef.current = false;
      broadcastTyping(false);
    }
  }, [broadcastTyping]);

  const notifyTyping = useCallback(() => {
    const now = Date.now();
    if (
      !isCurrentlyTypingRef.current ||
      now - lastTypingSentAtRef.current >= TYPING_THROTTLE_MS
    ) {
      isCurrentlyTypingRef.current = true;
      lastTypingSentAtRef.current = now;
      broadcastTyping(true);
    }

    if (typingStopTimerRef.current !== null) {
      window.clearTimeout(typingStopTimerRef.current);
    }

    typingStopTimerRef.current = window.setTimeout(() => {
      isCurrentlyTypingRef.current = false;
      broadcastTyping(false);
      typingStopTimerRef.current = null;
    }, TYPING_IDLE_TIMEOUT_MS);
  }, [broadcastTyping]);

  // Subscribe to Realtime Postgres changes, Presence, and Broadcast typing
  useEffect(() => {
    if (!room || !currentUser) return;

    const creds = getStoredCredentials();
    if (!creds || creds.userId !== currentUser.id) return;

    const supabase = getSupabaseClient();
    const roomId = room.id;
    const userId = currentUser.id;
    const secretToken = creds.secretToken;
    let isUnmounted = false;

    setConnectionState('connecting');

    const syncPresenceState = (channel: RealtimeChannel) => {
      const state = channel.presenceState<{ user_id?: string }>();
      const onlineSet = new Set<string>();
      for (const [presenceKey, presences] of Object.entries(state)) {
        if (presenceKey) {
          onlineSet.add(presenceKey);
        }
        for (const item of presences) {
          if (item.user_id) {
            onlineSet.add(item.user_id);
          }
        }
      }
      setOnlineUserIds(onlineSet);
    };

    const channel = supabase.channel(`room:${roomId}`, {
      config: {
        presence: { key: userId },
        broadcast: { self: false },
      },
    });

    channelRef.current = channel;

    channel
      .on('presence', { event: 'sync' }, () => {
        if (!isUnmounted) syncPresenceState(channel);
      })
      .on('presence', { event: 'join' }, () => {
        if (!isUnmounted) syncPresenceState(channel);
      })
      .on('presence', { event: 'leave' }, () => {
        if (!isUnmounted) syncPresenceState(channel);
      })
      .on('broadcast', { event: 'typing' }, ({ payload }) => {
        if (isUnmounted || !payload) return;
        const {
          userId: typingUserId,
          username,
          isTyping,
        } = payload as {
          userId?: string;
          username?: string;
          isTyping?: boolean;
        };

        if (!typingUserId || typingUserId === userId || !username) return;

        setTypingMap((prev) => {
          if (!isTyping) {
            if (!prev[typingUserId]) return prev;
            const next = { ...prev };
            delete next[typingUserId];
            return next;
          }
          return {
            ...prev,
            [typingUserId]: {
              userId: typingUserId,
              username,
              expiresAt: Date.now() + TYPING_EXPIRY_MS,
            },
          };
        });
      })
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `room_id=eq.${roomId}`,
        },
        async (payload) => {
          if (isUnmounted) return;
          const insertedId = (payload.new as { id?: string })?.id;
          if (!insertedId) return;

          if (messagesRef.current.some((m) => m.id === insertedId)) {
            return;
          }

          try {
            const hydrated = await fetchMessageById(
              insertedId,
              userId,
              buildReplyLookup()
            );
            if (!hydrated || isUnmounted) return;

            setTypingMap((prev) => {
              if (!prev[hydrated.senderId]) return prev;
              const next = { ...prev };
              delete next[hydrated.senderId];
              return next;
            });

            setMessages((prev) => {
              if (prev.some((m) => m.id === hydrated.id)) return prev;
              return [...prev, hydrated].sort((a, b) =>
                a.createdAtIso.localeCompare(b.createdAtIso)
              );
            });

            if (hydrated.senderId !== userId) {
              notifyIncomingChatMessage({
                senderName: hydrated.senderName,
                content: hydrated.content,
                channelName: SAHS_CHANNEL_NAME,
              });
            }
          } catch {
            // Non-fatal
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'messages',
          filter: `room_id=eq.${roomId}`,
        },
        (payload) => {
          if (isUnmounted) return;
          const updated = payload.new as {
            id?: string;
            is_pinned?: boolean;
            content?: string;
          };
          if (!updated.id) return;
          setMessages((prev) =>
            prev.map((m) =>
              m.id === updated.id
                ? {
                    ...m,
                    isPinned:
                      typeof updated.is_pinned === 'boolean'
                        ? updated.is_pinned
                        : m.isPinned,
                    content: updated.content ?? m.content,
                  }
                : m
            )
          );
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'messages',
          filter: `room_id=eq.${roomId}`,
        },
        (payload) => {
          if (isUnmounted) return;
          const deletedId = (payload.old as { id?: string })?.id;
          if (!deletedId) return;
          setMessages((prev) => prev.filter((m) => m.id !== deletedId));
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'profiles',
        },
        (payload) => {
          if (isUnmounted) return;
          if (payload.eventType === 'DELETE') {
            const deletedId = (payload.old as { id?: string })?.id;
            if (deletedId && deletedId === userId) {
              onSessionInvalidated?.();
            }
            return;
          }
          const updatedProfile = payload.new as {
            id?: string;
            username?: string;
            avatar_id?: string;
            last_seen?: string;
          };
          if (!updatedProfile?.id) return;

          const avatarId = isValidAvatarId(updatedProfile.avatar_id)
            ? updatedProfile.avatar_id
            : undefined;

          setRawMembers((prev) =>
            prev
              .map((m) =>
                m.id === updatedProfile.id
                  ? {
                      ...m,
                      username: updatedProfile.username ?? m.username,
                      avatarId: avatarId ?? m.avatarId,
                      lastSeen: updatedProfile.last_seen ?? m.lastSeen,
                    }
                  : m
              )
              .sort((a, b) => a.username.localeCompare(b.username))
          );

          if (updatedProfile.username || avatarId) {
            setMessages((prev) =>
              prev.map((msg) =>
                msg.senderId === updatedProfile.id
                  ? {
                      ...msg,
                      senderName: updatedProfile.username ?? msg.senderName,
                      senderAvatarId: avatarId ?? msg.senderAvatarId,
                    }
                  : msg
              )
            );
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'room_members',
          filter: `room_id=eq.${roomId}`,
        },
        async () => {
          if (isUnmounted) return;
          try {
            const refreshedMembers = await fetchRegisteredRoomMembers(roomId);
            if (!isUnmounted) {
              setRawMembers(refreshedMembers);
            }
          } catch {
            // Non-fatal
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'message_reactions',
        },
        async (payload) => {
          if (isUnmounted) return;
          const affectedMessageId =
            (payload.new as { message_id?: string })?.message_id ??
            (payload.old as { message_id?: string })?.message_id;
          if (!affectedMessageId) return;
          if (!messagesRef.current.some((m) => m.id === affectedMessageId)) {
            return;
          }
          try {
            const refreshed = await fetchMessageById(
              affectedMessageId,
              userId,
              buildReplyLookup()
            );
            if (!refreshed || isUnmounted) return;
            setMessages((prev) =>
              prev.map((m) => (m.id === refreshed.id ? refreshed : m))
            );
          } catch {
            // Non-fatal
          }
        }
      )
      .subscribe(async (status) => {
        if (isUnmounted) return;

        if (status === 'SUBSCRIBED') {
          setConnectionState('connected');
          await channel.track({
            user_id: userId,
            online_at: new Date().toISOString(),
          });
          void updateLastSeen(userId, secretToken);

          try {
            const [memberRows, messageRows] = await Promise.all([
              fetchRegisteredRoomMembers(roomId),
              fetchRoomMessages(roomId, userId),
            ]);
            if (!isUnmounted) {
              setRawMembers(memberRows);
              setMessages((prev) => {
                const failedLocal = prev.filter(
                  (m) => m.deliveryStatus === 'failed'
                );
                return [...messageRows, ...failedLocal];
              });
            }
          } catch {
            // Keep existing view
          }
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          setConnectionState('reconnecting');
        }
      });

    const heartbeat = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void updateLastSeen(userId, secretToken);
      }
    }, LAST_SEEN_HEARTBEAT_MS);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        stopTyping();
        void updateLastSeen(userId, secretToken);
      } else {
        void updateLastSeen(userId, secretToken);
      }
    };

    const handleBeforeUnload = () => {
      stopTyping();
      void updateLastSeen(userId, secretToken);
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      isUnmounted = true;
      stopTyping();
      window.clearInterval(heartbeat);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      void updateLastSeen(userId, secretToken);
      void channel.untrack();
      void supabase.removeChannel(channel);
      channelRef.current = null;
    };
  }, [room?.id, currentUser?.id, buildReplyLookup, stopTyping, onSessionInvalidated]);

  const members = useMemo(() => {
    if (!currentUser) return [];
    return buildMemberDirectoryList(
      rawMembers,
      currentUser.id,
      onlineUserIds,
      clockMs
    );
  }, [rawMembers, currentUser, onlineUserIds, clockMs]);

  const typingUsers = useMemo(
    () =>
      Object.values(typingMap).filter(
        (entry) => entry.expiresAt > Date.now()
      ),
    [typingMap]
  );

  const sendMessage = useCallback(
    async (content: string, replyTo?: ReplyReference) => {
      if (!room || !currentUser) return;
      const creds = getStoredCredentials();
      if (!creds || creds.userId !== currentUser.id) {
        onToastError('Session missing', 'Please refresh and try again.');
        return;
      }

      const trimmed = content.trim();
      if (!trimmed) return;

      stopTyping();

      const tempId = `temp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const nowIso = new Date().toISOString();
      const optimisticMessage: ChatMessage = {
        id: tempId,
        roomId: room.id,
        senderId: currentUser.id,
        senderName: currentUser.username,
        senderAvatarId: currentUser.avatarId,
        content: trimmed,
        timestamp: new Date(nowIso).toLocaleTimeString([], {
          hour: 'numeric',
          minute: '2-digit',
        }),
        createdAtIso: nowIso,
        replyToId: replyTo?.messageId ?? null,
        replyTo,
        reactions: [],
        isPinned: false,
        deliveryStatus: 'sending',
      };

      setMessages((prev) => [...prev, optimisticMessage]);

      try {
        const persisted = await sendRoomMessage({
          roomId: room.id,
          userId: currentUser.id,
          secretToken: creds.secretToken,
          senderProfile: {
            username: currentUser.username,
            avatarId: currentUser.avatarId,
          },
          content: trimmed,
          replyToId: replyTo?.messageId ?? null,
        });

        setMessages((prev) => {
          const alreadyExists = prev.some((m) => m.id === persisted.id);
          if (alreadyExists) {
            return prev.filter((m) => m.id !== tempId);
          }
          return prev
            .map((m) =>
              m.id === tempId
                ? {
                    ...persisted,
                    replyTo: replyTo ?? persisted.replyTo,
                    deliveryStatus: 'sent' as const,
                  }
                : m
            )
            .sort((a, b) => a.createdAtIso.localeCompare(b.createdAtIso));
        });
      } catch (err) {
        const reason =
          err instanceof Error ? err.message : 'Message delivery failed.';
        setMessages((prev) =>
          prev.map((m) =>
            m.id === tempId
              ? {
                  ...m,
                  deliveryStatus: 'failed' as const,
                  errorMessage: reason,
                }
              : m
          )
        );
        onToastError('Message failed to send', reason);
      }
    },
    [room, currentUser, stopTyping, onToastError]
  );

  const retryFailedMessage = useCallback(
    async (failedMessageId: string) => {
      const target = messagesRef.current.find((m) => m.id === failedMessageId);
      if (!target) return;
      setMessages((prev) => prev.filter((m) => m.id !== failedMessageId));
      await sendMessage(target.content, target.replyTo);
    },
    [sendMessage]
  );

  const deleteMessage = useCallback(
    async (messageId: string) => {
      if (!currentUser) return;
      const target = messagesRef.current.find((m) => m.id === messageId);
      if (!target) return;

      if (target.deliveryStatus === 'failed') {
        setMessages((prev) => prev.filter((m) => m.id !== messageId));
        return;
      }

      if (target.senderId !== currentUser.id) return;

      const creds = getStoredCredentials();
      if (!creds || creds.userId !== currentUser.id) return;

      try {
        await deleteOwnMessage(messageId, currentUser.id, creds.secretToken);
        setMessages((prev) => prev.filter((m) => m.id !== messageId));
      } catch (err) {
        onToastError(
          'Could not delete message',
          err instanceof Error ? err.message : 'Please try again.'
        );
      }
    },
    [currentUser, onToastError]
  );

  const toggleReaction = useCallback(
    async (messageId: string, emoji: string) => {
      if (!currentUser) return;
      const msg = messagesRef.current.find((m) => m.id === messageId);
      if (
        !msg ||
        msg.deliveryStatus === 'sending' ||
        msg.deliveryStatus === 'failed'
      ) {
        return;
      }

      const creds = getStoredCredentials();
      if (!creds || creds.userId !== currentUser.id) return;

      const existing = msg.reactions.find((r) => r.emoji === emoji);
      const reactedByMe = Boolean(existing?.reactedByMe);

      try {
        await toggleMessageReaction({
          messageId,
          userId: currentUser.id,
          secretToken: creds.secretToken,
          emoji,
        });

        setMessages((prev) =>
          prev.map((item) => {
            if (item.id !== messageId) return item;
            const currentReaction = item.reactions.find((r) => r.emoji === emoji);
            let nextReactions = item.reactions;
            if (!currentReaction && !reactedByMe) {
              nextReactions = [
                ...item.reactions,
                { emoji, count: 1, reactedByMe: true },
              ];
            } else if (currentReaction && reactedByMe) {
              nextReactions = item.reactions
                .map((r) =>
                  r.emoji === emoji
                    ? { ...r, count: r.count - 1, reactedByMe: false }
                    : r
                )
                .filter((r) => r.count > 0);
            } else if (currentReaction && !reactedByMe) {
              nextReactions = item.reactions.map((r) =>
                r.emoji === emoji
                  ? { ...r, count: r.count + 1, reactedByMe: true }
                  : r
              );
            }
            return { ...item, reactions: nextReactions };
          })
        );
      } catch (err) {
        onToastError(
          'Could not update reaction',
          err instanceof Error ? err.message : 'Please try again.'
        );
      }
    },
    [currentUser, onToastError]
  );

  const togglePin = useCallback(
    async (messageId: string) => {
      if (!currentUser) return;
      const target = messagesRef.current.find((m) => m.id === messageId);
      if (
        !target ||
        target.deliveryStatus === 'failed' ||
        target.deliveryStatus === 'sending'
      ) {
        return;
      }

      const creds = getStoredCredentials();
      if (!creds || creds.userId !== currentUser.id) return;

      try {
        const nextPinned = await toggleMessagePin(
          messageId,
          currentUser.id,
          creds.secretToken
        );
        setMessages((prev) =>
          prev.map((m) =>
            m.id === messageId ? { ...m, isPinned: nextPinned } : m
          )
        );
      } catch (err) {
        onToastError(
          'Could not update pin',
          err instanceof Error ? err.message : 'Please try again.'
        );
      }
    },
    [currentUser, onToastError]
  );

  const reloadWorkspace = useCallback(async () => {
    if (!currentUser) return;
    await loadWorkspaceData(currentUser);
  }, [currentUser, loadWorkspaceData]);

  return {
    room,
    members,
    messages,
    typingUsers,
    loading,
    error,
    connectionState,
    sendMessage,
    retryFailedMessage,
    deleteMessage,
    toggleReaction,
    togglePin,
    notifyTyping,
    stopTyping,
    reloadWorkspace,
  };
}
