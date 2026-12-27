import React, { useEffect, useState } from 'react';
import { Search, X, Users } from 'lucide-react';
import { SAHS_CHANNEL_NAME, SAHS_GROUP_AVATAR_URL } from '../constants/channel';
import { Member } from '../types/chat';
import { AvatarIcon } from './AvatarIcon';

interface MemberDirectoryModalProps {
  isOpen: boolean;
  members: Member[];
  onClose: () => void;
}

type FilterMode = 'all' | 'online' | 'offline';

export const MemberDirectoryModal: React.FC<MemberDirectoryModalProps> = ({
  isOpen,
  members,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const [filterMode, setFilterMode] = useState<FilterMode>('all');

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const totalRegisteredCount = members.length;
  const totalOnlineCount = members.filter((m) => m.status === 'online').length;
  const totalOfflineCount = totalRegisteredCount - totalOnlineCount;

  const normalizedQuery = query.trim().toLowerCase();
  const filteredMembers = members.filter((member) => {
    const matchesQuery =
      !normalizedQuery ||
      member.username.toLowerCase().includes(normalizedQuery);
    const matchesStatus =
      filterMode === 'all' || member.status === filterMode;
    return matchesQuery && matchesStatus;
  });

  const visibleOnline = filteredMembers.filter((m) => m.status === 'online');
  const visibleOffline = filteredMembers.filter((m) => m.status === 'offline');

  const renderMemberItem = (member: Member) => {
    const isOffline = member.status === 'offline';
    return (
      <div
        key={member.id}
        className="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 bg-[#232428]/70 hover:bg-[#35373C] border border-white/[0.04] transition-colors"
      >
        <div className="flex items-center gap-3 min-w-0">
          <AvatarIcon
            avatarId={member.avatarId}
            size="md"
            status={member.status}
            statusBorderColor="#232428"
            dimmed={isOffline}
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span
                className={`text-sm font-semibold truncate ${
                  isOffline ? 'text-[#949BA4]' : 'text-[#F2F3F5]'
                }`}
              >
                {member.username}
              </span>
              {member.isCurrentUser && (
                <span className="text-xs font-medium text-[#818CF8] shrink-0">
                  · You
                </span>
              )}
            </div>
            <p className="text-xs text-[#949BA4] truncate mt-0.5">
              {isOffline
                ? `Last seen ${member.lastActiveLabel}`
                : 'Active now'}
            </p>
          </div>
        </div>

        <div className="text-right shrink-0">
          <span
            className={`text-xs font-medium ${
              isOffline ? 'text-[#80848E]' : 'text-[#23A55A]'
            }`}
          >
            {isOffline ? 'Offline' : 'Online'}
          </span>
          <p className="text-[11px] font-mono tabular-nums text-[#72767D] mt-0.5 hidden sm:block">
            {member.lastActiveLabel}
          </p>
        </div>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/70 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="member-directory-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-2xl bg-[#2B2D31] border border-white/[0.08] shadow-2xl overflow-hidden flex flex-col max-h-[88vh] animate-modal-in"
      >
        <div className="px-5 py-4 bg-[#1E1F22] border-b border-white/[0.06] flex items-start justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <div className="h-10 w-10 shrink-0 rounded-xl overflow-hidden bg-[#2B2D31] ring-1 ring-white/10">
              <img
                src={SAHS_GROUP_AVATAR_URL}
                alt={SAHS_CHANNEL_NAME}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <h2
                id="member-directory-title"
                className="text-lg font-bold text-[#F2F3F5] truncate"
              >
                {SAHS_CHANNEL_NAME} Member Directory
              </h2>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#949BA4] mt-0.5 font-mono tabular-nums">
                <span className="text-[#F2F3F5] font-medium">
                  {totalRegisteredCount} Registered{' '}
                  {totalRegisteredCount === 1 ? 'Member' : 'Members'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="text-[#23A55A] font-medium">
                  {totalOnlineCount} Online Now
                </span>
                <span aria-hidden="true">·</span>
                <span>{totalOfflineCount} Offline</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close member directory"
            className="p-2 rounded-lg text-[#949BA4] hover:text-[#F2F3F5] hover:bg-[#35373C] transition-colors cursor-pointer shrink-0"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-5 py-3 bg-[#2B2D31] border-b border-white/[0.06] flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-[#949BA4] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Find a classmate by username..."
              aria-label="Filter registered members"
              className="w-full rounded-lg bg-[#1E1F22] pl-9 pr-3 py-2 text-sm text-[#F2F3F5] placeholder-[#72767D] border border-white/[0.06] focus:border-[#5865F2] focus:outline-none"
            />
          </div>

          <div
            className="flex items-center gap-1 p-1 rounded-lg bg-[#1E1F22] border border-white/[0.05] shrink-0"
            role="tablist"
            aria-label="Filter members by status"
          >
            {(
              [
                { key: 'all', label: `All (${totalRegisteredCount})` },
                { key: 'online', label: `Online (${totalOnlineCount})` },
                { key: 'offline', label: `Offline (${totalOfflineCount})` },
              ] as { key: FilterMode; label: string }[]
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={filterMode === tab.key}
                onClick={() => setFilterMode(tab.key)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap font-mono tabular-nums ${
                  filterMode === tab.key
                    ? 'bg-[#383A40] text-[#F2F3F5]'
                    : 'text-[#949BA4] hover:text-[#DBDEE1]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto chat-scroll px-5 py-4 space-y-6">
          {filteredMembers.length === 0 ? (
            <div className="py-12 text-center">
              <Users className="h-8 w-8 text-[#72767D] mx-auto mb-2" />
              <p className="text-sm font-medium text-[#F2F3F5]">
                {normalizedQuery
                  ? `No members match "${query}"`
                  : 'No members in this view'}
              </p>
              {(normalizedQuery || filterMode !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setFilterMode('all');
                  }}
                  className="mt-3 text-xs font-medium text-[#818CF8] hover:underline cursor-pointer"
                >
                  Reset filters
                </button>
              )}
            </div>
          ) : (
            <>
              {visibleOnline.length > 0 && (
                <section aria-label="Online members">
                  <h3 className="text-[11px] font-semibold tracking-wider text-[#949BA4] uppercase font-mono tabular-nums mb-2.5">
                    ONLINE — {visibleOnline.length}
                  </h3>
                  <div className="space-y-2">
                    {visibleOnline.map(renderMemberItem)}
                  </div>
                </section>
              )}

              {visibleOffline.length > 0 && (
                <section aria-label="Offline members">
                  <h3 className="text-[11px] font-semibold tracking-wider text-[#949BA4] uppercase font-mono tabular-nums mb-2.5">
                    OFFLINE — {visibleOffline.length}
                  </h3>
                  <div className="space-y-2">
                    {visibleOffline.map(renderMemberItem)}
                  </div>
                </section>
              )}
            </>
          )}
        </div>

        <div className="px-5 py-3 bg-[#1E1F22] border-t border-white/[0.06] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
          <p className="text-xs text-[#949BA4]">
            Live registered roster for #{SAHS_CHANNEL_NAME}
          </p>
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-4 py-2 rounded-lg bg-[#383A40] hover:bg-[#404249] text-xs font-semibold text-[#F2F3F5] transition-colors cursor-pointer whitespace-nowrap"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
