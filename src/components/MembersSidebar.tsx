import React from 'react';
import {
  Search,
  Pin,
  Users,
  Settings,
  X,
  ChevronRight,
} from 'lucide-react';
import { Member } from '../types/chat';
import { AvatarIcon } from './AvatarIcon';

interface MembersSidebarProps {
  members: Member[];
  visibleDesktop: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onOpenDirectory: () => void;
  onToggleSearch: () => void;
  onOpenPins: () => void;
  onOpenSettings: () => void;
}

export const MembersSidebar: React.FC<MembersSidebarProps> = ({
  members,
  visibleDesktop,
  mobileOpen,
  onCloseMobile,
  onOpenDirectory,
  onToggleSearch,
  onOpenPins,
  onOpenSettings,
}) => {
  const onlineMembers = members.filter((m) => m.status === 'online');
  const offlineMembers = members.filter((m) => m.status === 'offline');

  const renderMemberRow = (member: Member) => {
    const isOffline = member.status === 'offline';
    return (
      <button
        key={member.id}
        type="button"
        onClick={() => {
          onOpenDirectory();
          onCloseMobile();
        }}
        className="w-full flex items-center gap-3 px-2.5 py-1.5 rounded-lg hover:bg-[#35373C] transition-colors text-left group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5865F2]"
      >
        <AvatarIcon
          avatarId={member.avatarId}
          size="sm"
          status={member.status}
          statusBorderColor="#2B2D31"
          dimmed={isOffline}
        />

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span
              className={`text-sm font-medium truncate ${
                isOffline
                  ? 'text-[#72767D] group-hover:text-[#949BA4]'
                  : 'text-[#F2F3F5]'
              }`}
            >
              {member.username}
            </span>
            {member.isCurrentUser && (
              <span className="text-[10px] font-medium text-[#818CF8] shrink-0">
                · You
              </span>
            )}
          </div>

          <p
            className={`text-[11px] truncate leading-tight ${
              isOffline ? 'text-[#72767D]' : 'text-[#949BA4]'
            }`}
          >
            {isOffline ? member.lastActiveLabel : 'Online'}
          </p>
        </div>
      </button>
    );
  };

  const panelBody = (
    <div className="w-64 bg-[#2B2D31] border-l border-black/25 flex flex-col h-full select-none">
      <div className="h-14 px-3 flex items-center justify-between border-b border-black/25">
        <span className="text-xs font-semibold tracking-wide text-[#B5BAC1] uppercase">
          Members
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onOpenDirectory}
            className="text-xs font-medium text-[#949BA4] hover:text-[#F2F3F5] px-2 py-1 rounded hover:bg-[#35373C] transition-colors cursor-pointer"
          >
            Directory
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close members list"
            className="xl:hidden p-1.5 rounded-md text-[#949BA4] hover:text-[#F2F3F5] hover:bg-white/[0.06] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Quick Utility Actions */}
      <div className="grid grid-cols-4 border-b border-white/[0.05] px-2 py-2 gap-1">
        <button
          type="button"
          onClick={() => {
            onToggleSearch();
            onCloseMobile();
          }}
          className="flex flex-col items-center justify-center gap-1 py-1.5 rounded-lg text-[#B5BAC1] hover:text-[#F2F3F5] hover:bg-[#35373C] transition-colors cursor-pointer"
        >
          <Search className="h-4 w-4" />
          <span className="text-[10px] font-medium">Search</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onOpenPins();
            onCloseMobile();
          }}
          className="flex flex-col items-center justify-center gap-1 py-1.5 rounded-lg text-[#B5BAC1] hover:text-[#F2F3F5] hover:bg-[#35373C] transition-colors cursor-pointer"
        >
          <Pin className="h-4 w-4" />
          <span className="text-[10px] font-medium">Pins</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onOpenDirectory();
            onCloseMobile();
          }}
          className="flex flex-col items-center justify-center gap-1 py-1.5 rounded-lg text-[#B5BAC1] hover:text-[#F2F3F5] hover:bg-[#35373C] transition-colors cursor-pointer"
        >
          <Users className="h-4 w-4" />
          <span className="text-[10px] font-medium">All</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onOpenSettings();
            onCloseMobile();
          }}
          className="flex flex-col items-center justify-center gap-1 py-1.5 rounded-lg text-[#B5BAC1] hover:text-[#F2F3F5] hover:bg-[#35373C] transition-colors cursor-pointer"
        >
          <Settings className="h-4 w-4" />
          <span className="text-[10px] font-medium">Settings</span>
        </button>
      </div>

      {/* Directory Summary Banner */}
      <button
        type="button"
        onClick={() => {
          onOpenDirectory();
          onCloseMobile();
        }}
        className="mx-3 mt-3 mb-1 flex items-center justify-between rounded-lg bg-[#232428] hover:bg-[#1E1F22] px-3 py-2 text-left transition-colors border border-white/[0.04] cursor-pointer group"
      >
        <div>
          <p className="text-xs font-semibold text-[#F2F3F5]">All Registered</p>
          <p className="text-[11px] font-mono tabular-nums text-[#949BA4]">
            {onlineMembers.length} online · {members.length} registered
          </p>
        </div>
        <ChevronRight className="h-4 w-4 text-[#949BA4] group-hover:text-[#F2F3F5] transition-transform group-hover:translate-x-0.5" />
      </button>

      {/* Scrollable Member Groups */}
      <div className="flex-1 overflow-y-auto sidebar-scroll px-2 py-3 space-y-5">
        <div>
          <h3 className="px-2.5 mb-1.5 text-[11px] font-semibold tracking-wider text-[#949BA4] uppercase font-mono tabular-nums">
            ONLINE — {onlineMembers.length}
          </h3>
          {onlineMembers.length === 0 ? (
            <p className="px-2.5 text-xs text-[#72767D]">No members online</p>
          ) : (
            <div className="space-y-0.5">
              {onlineMembers.map(renderMemberRow)}
            </div>
          )}
        </div>

        <div>
          <h3 className="px-2.5 mb-1.5 text-[11px] font-semibold tracking-wider text-[#949BA4] uppercase font-mono tabular-nums">
            OFFLINE — {offlineMembers.length}
          </h3>
          {offlineMembers.length === 0 ? (
            <p className="px-2.5 text-xs text-[#72767D]">
              Everyone is online right now
            </p>
          ) : (
            <div className="space-y-0.5">
              {offlineMembers.map(renderMemberRow)}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {visibleDesktop && (
        <aside
          aria-label="Channel Members"
          className="hidden xl:flex h-full shrink-0"
        >
          {panelBody}
        </aside>
      )}

      {mobileOpen && (
        <div className="fixed inset-0 z-50 xl:hidden flex justify-end">
          <div
            onClick={onCloseMobile}
            className="fixed inset-0 bg-black/60 backdrop-blur-[1px]"
            aria-hidden="true"
          />
          <aside
            aria-label="Mobile Channel Members"
            className="relative z-10 flex h-full shadow-2xl animate-fade-slide-up"
          >
            {panelBody}
          </aside>
        </div>
      )}
    </>
  );
};
