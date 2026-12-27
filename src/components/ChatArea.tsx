import React, { useEffect, useRef, useState } from 'react';
import {
  Menu,
  Users,
  Search,
  Pin,
  Smile,
  SendHorizontal,
  Reply,
  Trash2,
  X,
  ChevronRight,
  AlertCircle,
  RefreshCw,
  Copy,
  Check,
  Database,
} from 'lucide-react';
import {
  SAHS_CHANNEL_DESCRIPTION,
  SAHS_CHANNEL_NAME,
  SAHS_GROUP_AVATAR_URL,
} from '../constants/channel';
import { isSchemaMissingError, SAHS_SETUP_SQL } from '../data/setupSql';
import { RealtimeConnectionState } from '../hooks/useRealtimeChat';
import {
  ChatMessage,
  ReplyReference,
  TypingUser,
  UserProfile,
} from '../types/chat';
import { formatDayLabel } from '../utils/time';
import { AvatarIcon } from './AvatarIcon';
import { EmojiPicker } from './EmojiPicker';

interface ChatAreaProps {
  currentUser: UserProfile;
  messages: ChatMessage[];
  typingUsers: TypingUser[];
  loading: boolean;
  error: string | null;
  connectionState: RealtimeConnectionState;
  onlineCount: number;
  totalRegisteredCount: number;
  showMembersDesktop: boolean;
  searchOpen: boolean;
  pinsOpen: boolean;
  onToggleSearch: () => void;
  onCloseSearch: () => void;
  onTogglePins: () => void;
  onOpenMobileMenu: () => void;
  onToggleMembers: () => void;
  onOpenDirectory: () => void;
  onSendMessage: (content: string, replyTo?: ReplyReference) => Promise<void>;
  onRetryMessage: (failedMessageId: string) => Promise<void>;
  onDeleteMessage: (messageId: string) => Promise<void>;
  onToggleReaction: (messageId: string, emoji: string) => Promise<void>;
  onTogglePin: (messageId: string) => Promise<void>;
  onTyping: () => void;
  onStopTyping: () => void;
  onReload: () => Promise<void>;
}

const QUICK_REACTIONS = ['👍', '😂', '🔥'];

function formatTypingBanner(typingUsers: TypingUser[]): string | null {
  if (typingUsers.length === 0) return null;
  if (typingUsers.length === 1) {
    return `${typingUsers[0].username} is typing...`;
  }
  if (typingUsers.length === 2) {
    return `${typingUsers[0].username} and ${typingUsers[1].username} are typing...`;
  }
  return `${typingUsers.length} classmates are typing...`;
}

export const ChatArea: React.FC<ChatAreaProps> = ({
  currentUser,
  messages,
  typingUsers,
  loading,
  error,
  connectionState,
  onlineCount,
  totalRegisteredCount,
  showMembersDesktop,
  searchOpen,
  pinsOpen,
  onToggleSearch,
  onCloseSearch,
  onTogglePins,
  onOpenMobileMenu,
  onToggleMembers,
  onOpenDirectory,
  onSendMessage,
  onRetryMessage,
  onDeleteMessage,
  onToggleReaction,
  onTogglePin,
  onTyping,
  onStopTyping,
  onReload,
}) => {
  const [draft, setDraft] = useState('');
  const [replyTarget, setReplyTarget] = useState<ReplyReference | null>(null);
  const [emojiPickerOpen, setEmojiPickerOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedSql, setCopiedSql] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const prevLengthRef = useRef(messages.length);

  useEffect(() => {
    if (messages.length > prevLengthRef.current) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
    prevLengthRef.current = messages.length;
  }, [messages.length]);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const visibleMessages = normalizedQuery
    ? messages.filter(
        (m) =>
          m.content.toLowerCase().includes(normalizedQuery) ||
          m.senderName.toLowerCase().includes(normalizedQuery)
      )
    : messages;

  const pinnedMessages = messages.filter((m) => m.isPinned);
  const typingBanner = formatTypingBanner(typingUsers);

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;

    const currentReply = replyTarget ?? undefined;
    setDraft('');
    setReplyTarget(null);
    setEmojiPickerOpen(false);
    onStopTyping();
    inputRef.current?.focus();

    await onSendMessage(trimmed, currentReply);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSubmit();
    }
  };

  const handleDraftChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const nextValue = e.target.value;
    setDraft(nextValue);
    if (nextValue.trim().length > 0) {
      onTyping();
    } else {
      onStopTyping();
    }
  };

  const handleInsertEmoji = (emoji: string) => {
    setDraft((prev) => `${prev}${emoji}`);
    onTyping();
    inputRef.current?.focus();
  };

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(SAHS_SETUP_SQL);
      setCopiedSql(true);
      window.setTimeout(() => setCopiedSql(false), 2500);
    } catch {
      // Clipboard blocked
    }
  };

  const showSqlHelper = Boolean(error && isSchemaMissingError(error));

  return (
    <main className="flex-1 min-w-0 bg-[#313338] flex flex-col h-full relative">
      {/* Main Chat Header */}
      <header className="h-14 shrink-0 px-3 sm:px-4 flex items-center justify-between gap-3 border-b border-black/25 bg-[#313338]">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="lg:hidden p-2 -ml-1 rounded-lg text-[#B5BAC1] hover:text-[#F2F3F5] hover:bg-[#383A40] transition-colors cursor-pointer"
          >
            <Menu className="h-5 w-5" />
          </button>

          {/* Clickable SAHS 6-7 Header */}
          <button
            type="button"
            onClick={onOpenDirectory}
            title="Click to view all SAHS 6-7 members"
            className="group flex items-center gap-2.5 rounded-lg px-2 py-1.5 -ml-1 hover:bg-[#383A40] active:bg-[#404249] transition-colors min-w-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5865F2]"
          >
            <img
              src={SAHS_GROUP_AVATAR_URL}
              alt={`${SAHS_CHANNEL_NAME} group picture`}
              className="h-7 w-7 rounded-lg object-cover shrink-0 ring-1 ring-white/10"
            />
            <span className="font-display font-bold text-base text-[#F2F3F5] whitespace-nowrap">
              {SAHS_CHANNEL_NAME}
            </span>
            <ChevronRight className="h-4 w-4 text-[#80848E] group-hover:text-[#F2F3F5] group-hover:translate-x-0.5 transition-all shrink-0" />
          </button>

          <span
            aria-hidden="true"
            className="hidden md:inline-block h-4 w-[1px] bg-white/[0.1] shrink-0"
          />

          <p className="hidden md:block text-xs text-[#949BA4] truncate">
            {SAHS_CHANNEL_DESCRIPTION}
          </p>
        </div>

        {/* Header Action Buttons */}
        <div className="flex items-center gap-1 shrink-0">
          {connectionState === 'reconnecting' && (
            <span className="hidden sm:inline text-xs text-[#F0B232] mr-2">
              Reconnecting...
            </span>
          )}

          <button
            type="button"
            onClick={onToggleSearch}
            title="Search messages"
            aria-label="Search messages"
            aria-expanded={searchOpen}
            className={`p-2 rounded-lg transition-colors cursor-pointer ${
              searchOpen
                ? 'bg-[#404249] text-[#F2F3F5]'
                : 'text-[#B5BAC1] hover:text-[#F2F3F5] hover:bg-[#383A40]'
            }`}
          >
            <Search className="h-4.5 w-4.5" />
          </button>

          <button
            type="button"
            onClick={onTogglePins}
            title="Pinned messages"
            aria-label="View pinned messages"
            aria-expanded={pinsOpen}
            className={`relative p-2 rounded-lg transition-colors cursor-pointer ${
              pinsOpen
                ? 'bg-[#404249] text-[#F2F3F5]'
                : 'text-[#B5BAC1] hover:text-[#F2F3F5] hover:bg-[#383A40]'
            }`}
          >
            <Pin className="h-4.5 w-4.5" />
            {pinnedMessages.length > 0 && (
              <span className="sr-only">
                {pinnedMessages.length} pinned messages
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleMembers}
            title="Toggle member list"
            aria-label="Toggle member list"
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              showMembersDesktop
                ? 'xl:bg-[#404249] xl:text-[#F2F3F5] text-[#B5BAC1] hover:text-[#F2F3F5] hover:bg-[#383A40]'
                : 'text-[#B5BAC1] hover:text-[#F2F3F5] hover:bg-[#383A40]'
            }`}
          >
            <Users className="h-4.5 w-4.5" />
            <span className="hidden sm:inline font-mono tabular-nums">
              {onlineCount}/{totalRegisteredCount}
            </span>
          </button>
        </div>
      </header>

      {/* Expandable Search Bar */}
      {searchOpen && (
        <div className="px-4 py-2.5 bg-[#2B2D31] border-b border-black/25 flex items-center gap-3 animate-fade-slide-up">
          <Search className="h-4 w-4 text-[#949BA4] shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`Search messages in #${SAHS_CHANNEL_NAME}...`}
            autoFocus
            className="flex-1 bg-transparent text-sm text-[#F2F3F5] placeholder-[#72767D] focus:outline-none"
          />
          {searchQuery && (
            <span className="text-xs font-mono tabular-nums text-[#949BA4]">
              {visibleMessages.length} found
            </span>
          )}
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              onCloseSearch();
            }}
            aria-label="Close message search"
            className="p-1 rounded text-[#949BA4] hover:text-[#F2F3F5] hover:bg-[#383A40] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Pinned Messages Drawer */}
      {pinsOpen && (
        <div className="px-4 py-3 bg-[#2B2D31] border-b border-black/25 animate-fade-slide-up">
          <div className="max-w-3xl mx-auto">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#B5BAC1]">
                Pinned Notes · {pinnedMessages.length}
              </h2>
              <button
                type="button"
                onClick={onTogglePins}
                className="text-xs text-[#949BA4] hover:text-[#F2F3F5] cursor-pointer"
              >
                Close
              </button>
            </div>
            {pinnedMessages.length === 0 ? (
              <p className="text-xs text-[#949BA4] py-2">
                No pinned messages yet. Hover any message and select Pin to save
                class reminders here.
              </p>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto chat-scroll pr-1">
                {pinnedMessages.map((pin) => (
                  <div
                    key={pin.id}
                    className="flex items-start justify-between gap-3 rounded-lg bg-[#232428] px-3 py-2 border border-white/[0.05]"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-[#F2F3F5]">
                          {pin.senderName}
                        </span>
                        <span className="text-[11px] font-mono tabular-nums text-[#949BA4]">
                          {pin.timestamp}
                        </span>
                      </div>
                      <p className="text-xs text-[#DBDEE1] mt-0.5 line-clamp-2">
                        {pin.content}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void onTogglePin(pin.id)}
                      className="text-[11px] text-[#949BA4] hover:text-[#F2F3F5] shrink-0 px-2 py-1 rounded hover:bg-[#35373C] cursor-pointer"
                    >
                      Unpin
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Scrollable Conversation Area */}
      <div className="flex-1 overflow-y-auto chat-scroll px-3 sm:px-5 py-4">
        <div className="max-w-4xl mx-auto">
          {/* Error Banner */}
          {error && (
            <div
              role="alert"
              className="mb-4 rounded-xl bg-[#F23F43]/15 border border-[#F23F43]/40 p-4 space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2.5 text-xs text-[#FA777C]">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-[#F2F3F5]">
                      Unable to load chat messages
                    </p>
                    <p className="mt-0.5">{error}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void onReload()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#383A40] hover:bg-[#404249] px-3 py-1.5 text-xs font-medium text-[#F2F3F5] cursor-pointer shrink-0 self-start sm:self-center"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Retry</span>
                </button>
              </div>

              {showSqlHelper && (
                <div className="rounded-lg bg-[#1E1F22] border border-[#F0B232]/40 p-3 text-xs text-[#DBDEE1] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-2">
                    <Database className="h-4 w-4 text-[#F0B232] shrink-0 mt-0.5" />
                    <p className="text-[#B5BAC1] leading-relaxed">
                      Run the updated setup script once in{' '}
                      <strong className="text-[#F2F3F5]">
                        Supabase Dashboard → SQL Editor
                      </strong>{' '}
                      to grant table permissions and reload the schema, then click Retry.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopySql()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#5865F2] hover:bg-[#4752C4] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer transition-colors shrink-0 self-start sm:self-center"
                  >
                    {copiedSql ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>SQL Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy Setup SQL Script</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Channel Opening Welcome */}
          {!normalizedQuery && !loading && (
            <div className="pt-4 pb-6 mb-4 border-b border-white/[0.06]">
              <div className="h-14 w-14 rounded-2xl overflow-hidden bg-[#383A40] ring-1 ring-white/10 mb-3 shadow-md">
                <img
                  src={SAHS_GROUP_AVATAR_URL}
                  alt={`${SAHS_CHANNEL_NAME} group picture`}
                  className="h-full w-full object-cover"
                />
              </div>
              <h1 className="text-2xl font-bold text-[#F2F3F5]">
                Welcome to #{SAHS_CHANNEL_NAME}
              </h1>
              <p className="text-sm text-[#949BA4] mt-1">
                {SAHS_CHANNEL_DESCRIPTION}. Click{' '}
                <button
                  type="button"
                  onClick={onOpenDirectory}
                  className="text-[#818CF8] hover:underline font-medium cursor-pointer"
                >
                  {SAHS_CHANNEL_NAME}
                </button>{' '}
                above anytime to view all {totalRegisteredCount} registered
                classmates.
              </p>
            </div>
          )}

          {/* Loading Skeleton */}
          {loading ? (
            <div className="space-y-4 py-4" aria-busy="true">
              {[1, 2, 3, 4].map((idx) => (
                <div key={idx} className="flex items-start gap-3.5 px-3 py-2">
                  <div className="h-10 w-10 rounded-full bg-[#383A40] animate-pulse shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3.5 w-32 rounded bg-[#383A40] animate-pulse" />
                    <div className="h-3.5 w-3/4 rounded bg-[#383A40]/70 animate-pulse" />
                  </div>
                </div>
              ))}
            </div>
          ) : visibleMessages.length === 0 ? (
            <div className="py-16 text-center">
              <p className="text-base font-semibold text-[#F2F3F5]">
                {normalizedQuery
                  ? `No messages matching "${searchQuery}"`
                  : 'No messages yet. Start the conversation!'}
              </p>
              <p className="text-xs text-[#949BA4] mt-1">
                {normalizedQuery
                  ? 'Try another keyword or clear your search filter.'
                  : `Send the first message below in #${SAHS_CHANNEL_NAME}.`}
              </p>
              {normalizedQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="mt-4 inline-flex items-center px-3.5 py-1.5 rounded-lg bg-[#5865F2] hover:bg-[#4752C4] text-xs font-medium text-white cursor-pointer transition-colors"
                >
                  Clear search
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-1">
              {visibleMessages.map((msg, index) => {
                const isMine = msg.senderId === currentUser.id;
                const displayName = isMine
                  ? currentUser.username
                  : msg.senderName;
                const displayAvatar = isMine
                  ? currentUser.avatarId
                  : msg.senderAvatarId;

                const currentDay = formatDayLabel(msg.createdAtIso);
                const prevDay =
                  index > 0
                    ? formatDayLabel(visibleMessages[index - 1].createdAtIso)
                    : null;
                const showDayDivider = index === 0 || currentDay !== prevDay;
                const isPendingOrFailed =
                  msg.deliveryStatus === 'sending' ||
                  msg.deliveryStatus === 'failed';

                return (
                  <React.Fragment key={msg.id}>
                    {showDayDivider && (
                      <div className="flex items-center gap-3 my-3">
                        <div className="h-[1px] flex-1 bg-white/[0.06]" />
                        <span className="text-[11px] font-medium text-[#949BA4]">
                          {currentDay}
                        </span>
                        <div className="h-[1px] flex-1 bg-white/[0.06]" />
                      </div>
                    )}

                    <article
                      className={`group relative rounded-xl px-2.5 sm:px-3 py-2 transition-colors ${
                        msg.deliveryStatus === 'failed'
                          ? 'bg-[#F23F43]/10 border border-[#F23F43]/30'
                          : 'hover:bg-[#2E3035]'
                      }`}
                    >
                      {/* Hover / Focus Action Toolbar */}
                      {!isPendingOrFailed && (
                        <div className="opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto group-focus-within:opacity-100 group-focus-within:pointer-events-auto transition-opacity duration-150 absolute -top-3 right-3 z-10 flex items-center gap-0.5 rounded-lg bg-[#2B2D31] border border-white/[0.08] p-1 shadow-lg">
                          {QUICK_REACTIONS.map((emoji) => (
                            <button
                              key={emoji}
                              type="button"
                              onClick={() => void onToggleReaction(msg.id, emoji)}
                              title={`React with ${emoji}`}
                              aria-label={`React with ${emoji}`}
                              className="h-7 w-7 flex items-center justify-center rounded hover:bg-[#383A40] text-sm cursor-pointer transition-transform active:scale-90"
                            >
                              {emoji}
                            </button>
                          ))}

                          <span
                            aria-hidden="true"
                            className="h-4 w-[1px] bg-white/[0.08] mx-0.5"
                          />

                          <button
                            type="button"
                            onClick={() => {
                              setReplyTarget({
                                messageId: msg.id,
                                senderName: displayName,
                                previewText: msg.content,
                              });
                              inputRef.current?.focus();
                            }}
                            title="Reply"
                            aria-label={`Reply to ${displayName}`}
                            className="h-7 px-2 flex items-center gap-1 rounded text-xs font-medium text-[#B5BAC1] hover:text-[#F2F3F5] hover:bg-[#383A40] cursor-pointer"
                          >
                            <Reply className="h-3.5 w-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => void onTogglePin(msg.id)}
                            title={
                              msg.isPinned ? 'Unpin message' : 'Pin message'
                            }
                            aria-label={
                              msg.isPinned ? 'Unpin message' : 'Pin message'
                            }
                            className={`h-7 px-2 flex items-center rounded text-xs cursor-pointer ${
                              msg.isPinned
                                ? 'text-[#F0B232] bg-[#383A40]'
                                : 'text-[#B5BAC1] hover:text-[#F2F3F5] hover:bg-[#383A40]'
                            }`}
                          >
                            <Pin className="h-3.5 w-3.5" />
                          </button>

                          {isMine && (
                            <button
                              type="button"
                              onClick={() => void onDeleteMessage(msg.id)}
                              title="Delete message"
                              aria-label="Delete your message"
                              className="h-7 px-2 flex items-center rounded text-xs text-[#FA777C] hover:bg-[#F23F43]/15 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      )}

                      {msg.replyTo && (
                        <div className="flex items-center gap-2 ml-12 mb-1 text-xs text-[#949BA4]">
                          <Reply className="h-3.5 w-3.5 text-[#80848E] shrink-0 rotate-180" />
                          <span className="font-semibold text-[#B5BAC1] shrink-0">
                            {msg.replyTo.senderName}
                          </span>
                          <span className="truncate opacity-80">
                            {msg.replyTo.previewText}
                          </span>
                        </div>
                      )}

                      <div className="flex items-start gap-3.5">
                        <AvatarIcon
                          avatarId={displayAvatar}
                          size="md"
                          className="mt-0.5"
                        />

                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline flex-wrap gap-x-2 gap-y-0.5">
                            <span
                              className={`text-[15px] font-semibold ${
                                isMine ? 'text-[#818CF8]' : 'text-[#F2F3F5]'
                              }`}
                            >
                              {displayName}
                            </span>
                            {isMine && (
                              <span className="text-[11px] font-medium text-[#949BA4]">
                                · You
                              </span>
                            )}
                            <time className="text-[11px] font-mono tabular-nums text-[#949BA4]">
                              {msg.timestamp}
                            </time>
                            {msg.isPinned && (
                              <span className="inline-flex items-center gap-1 text-[11px] text-[#F0B232]">
                                · Pinned
                              </span>
                            )}
                            {msg.deliveryStatus === 'sending' && (
                              <span className="text-[11px] text-[#949BA4]">
                                · Sending...
                              </span>
                            )}
                          </div>

                          <p
                            className={`text-[15px] leading-relaxed whitespace-pre-wrap break-words mt-0.5 ${
                              msg.deliveryStatus === 'sending'
                                ? 'text-[#949BA4]'
                                : 'text-[#DBDEE1]'
                            }`}
                          >
                            {msg.content}
                          </p>

                          {msg.deliveryStatus === 'failed' && (
                            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-[#FA777C]">
                              <span>
                                Failed to deliver
                                {msg.errorMessage ? `: ${msg.errorMessage}` : ''}
                              </span>
                              <button
                                type="button"
                                onClick={() => void onRetryMessage(msg.id)}
                                className="font-semibold text-[#F2F3F5] underline hover:text-white cursor-pointer"
                              >
                                Retry
                              </button>
                              <button
                                type="button"
                                onClick={() => void onDeleteMessage(msg.id)}
                                className="text-[#949BA4] hover:text-[#F2F3F5] cursor-pointer"
                              >
                                Dismiss
                              </button>
                            </div>
                          )}

                          {msg.reactions.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5 mt-2">
                              {msg.reactions.map((reaction) => (
                                <button
                                  key={reaction.emoji}
                                  type="button"
                                  onClick={() =>
                                    void onToggleReaction(msg.id, reaction.emoji)
                                  }
                                  className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-0.5 text-xs font-mono tabular-nums border transition-colors cursor-pointer ${
                                    reaction.reactedByMe
                                      ? 'bg-[#5865F2]/20 border-[#5865F2]/60 text-[#F2F3F5]'
                                      : 'bg-[#2B2D31] border-white/[0.06] text-[#B5BAC1] hover:border-white/[0.15]'
                                  }`}
                                >
                                  <span>{reaction.emoji}</span>
                                  <span>{reaction.count}</span>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </article>
                  </React.Fragment>
                );
              })}
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Bottom Typing Indicator + Message Composer */}
      <div className="shrink-0 px-3 sm:px-5 pb-4 pt-0.5 bg-[#313338]">
        <div className="max-w-4xl mx-auto relative">
          {/* Live Typing Indicator Bar */}
          <div className="h-5 px-1 flex items-center">
            {typingBanner && (
              <p
                aria-live="polite"
                className="text-xs font-medium text-[#B5BAC1] flex items-center gap-1.5 animate-fade-slide-up"
              >
                <span className="inline-flex items-center gap-0.5" aria-hidden="true">
                  <span className="h-1 w-1 rounded-full bg-[#B5BAC1] animate-bounce" />
                  <span
                    className="h-1 w-1 rounded-full bg-[#B5BAC1] animate-bounce"
                    style={{ animationDelay: '120ms' }}
                  />
                  <span
                    className="h-1 w-1 rounded-full bg-[#B5BAC1] animate-bounce"
                    style={{ animationDelay: '240ms' }}
                  />
                </span>
                <span>{typingBanner}</span>
              </p>
            )}
          </div>

          {replyTarget && (
            <div className="flex items-center justify-between gap-3 rounded-t-xl bg-[#2B2D31] px-4 py-2 border-x border-t border-white/[0.06] text-xs">
              <div className="flex items-center gap-2 min-w-0 text-[#B5BAC1]">
                <Reply className="h-3.5 w-3.5 text-[#5865F2] shrink-0" />
                <span className="truncate">
                  Replying to{' '}
                  <strong className="text-[#F2F3F5]">
                    {replyTarget.senderName}
                  </strong>
                </span>
              </div>
              <button
                type="button"
                onClick={() => setReplyTarget(null)}
                aria-label="Cancel reply"
                className="p-1 rounded text-[#949BA4] hover:text-[#F2F3F5] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <form
            onSubmit={(e) => void handleSubmit(e)}
            className={`relative flex items-end gap-2 bg-[#383A40] px-3.5 py-2.5 border border-white/[0.05] focus-within:border-[#5865F2]/60 transition-colors ${
              replyTarget ? 'rounded-b-xl' : 'rounded-xl'
            }`}
          >
            <textarea
              ref={inputRef}
              rows={1}
              value={draft}
              onChange={handleDraftChange}
              onKeyDown={handleKeyDown}
              onBlur={onStopTyping}
              disabled={loading || Boolean(error)}
              placeholder={`Message #${SAHS_CHANNEL_NAME}`}
              aria-label={`Message #${SAHS_CHANNEL_NAME}`}
              className="flex-1 bg-transparent text-sm sm:text-[15px] text-[#F2F3F5] placeholder-[#80848E] resize-none focus:outline-none max-h-32 py-1 leading-snug disabled:opacity-50"
            />

            <div className="relative flex items-center gap-1 shrink-0">
              {emojiPickerOpen && (
                <EmojiPicker
                  onSelect={handleInsertEmoji}
                  onClose={() => setEmojiPickerOpen(false)}
                />
              )}

              <button
                type="button"
                disabled={loading || Boolean(error)}
                onClick={() => setEmojiPickerOpen((prev) => !prev)}
                title="Insert emoji"
                aria-label="Open emoji picker"
                aria-expanded={emojiPickerOpen}
                className={`p-2 rounded-lg transition-colors cursor-pointer disabled:opacity-50 ${
                  emojiPickerOpen
                    ? 'bg-[#404249] text-[#F2F3F5]'
                    : 'text-[#B5BAC1] hover:text-[#F2F3F5] hover:bg-[#404249]'
                }`}
              >
                <Smile className="h-5 w-5" />
              </button>

              <button
                type="submit"
                disabled={!draft.trim() || loading || Boolean(error)}
                title="Send message"
                aria-label="Send message"
                className={`p-2 rounded-lg transition-all ${
                  draft.trim() && !loading && !error
                    ? 'bg-[#5865F2] hover:bg-[#4752C4] text-white cursor-pointer active:scale-95'
                    : 'bg-transparent text-[#6D6F78] cursor-not-allowed'
                }`}
              >
                <SendHorizontal className="h-5 w-5" />
              </button>
            </div>
          </form>
        </div>
      </div>
    </main>
  );
};
