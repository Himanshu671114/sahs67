import React from 'react';
import {
  Hash,
  Settings,
  Users,
  Pin,
  X,
} from 'lucide-react';
import { SAHS_CHANNEL_NAME, SAHS_GROUP_AVATAR_URL } from '../constants/channel';
import { UserProfile } from '../types/chat';
import { AvatarIcon } from './AvatarIcon';

interface LeftSidebarProps {
  currentUser: UserProfile;
  activeView: 'chat' | 'settings';
  totalRegisteredCount: number;
  pinnedCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onSelectChat: () => void;
  onOpenSettings: () => void;
  onOpenDirectory: () => void;
  onOpenPins: () => void;
}

export const LeftSidebar: React.FC<LeftSidebarProps> = ({
  currentUser,
  activeView,
  totalRegisteredCount,
  pinnedCount,
  mobileOpen,
  onCloseMobile,
  onSelectChat,
  onOpenSettings,
  onOpenDirectory,
  onOpenPins,
}) => {
  const sidebarContent = (
    <div className="flex h-full select-none">
      {/* Far-left Server Rail */}
      <div className="w-[68px] shrink-0 bg-[#1E1F22] flex flex-col items-center py-3 gap-3 border-r border-black/20">
        <button
          type="button"
          onClick={() => {
            onSelectChat();
            onCloseMobile();
          }}
          title={SAHS_CHANNEL_NAME}
          aria-label={`${SAHS_CHANNEL_NAME} home`}
          className="relative group flex h-12 w-12 items-center justify-center rounded-2xl bg-[#2B2D31] overflow-hidden ring-1 ring-white/10 shadow-md transition-all duration-150 hover:rounded-xl cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <span
            aria-hidden="true"
            className="absolute -left-3.5 h-8 w-1 rounded-r-full bg-white"
          />
          <img
            src={SAHS_GROUP_AVATAR_URL}
            alt={SAHS_CHANNEL_NAME}
            className="h-full w-full object-cover"
          />
        </button>

        <div className="w-8 h-[2px] rounded-full bg-white/[0.08]" />

        <button
          type="button"
          onClick={() => {
            onOpenDirectory();
            onCloseMobile();
          }}
          title="Member Directory"
          aria-label="Open member directory"
          className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#2B2D31] text-[#B5BAC1] hover:bg-[#5865F2] hover:text-white hover:rounded-xl transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5865F2]"
        >
          <Users className="h-5 w-5" />
        </button>

        <div className="mt-auto">
          <button
            type="button"
            onClick={() => {
              onOpenSettings();
              onCloseMobile();
            }}
            title="Profile Settings"
            aria-label="Open profile settings"
            className={`flex h-11 w-11 items-center justify-center rounded-2xl transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5865F2] ${
              activeView === 'settings'
                ? 'bg-[#5865F2] text-white rounded-xl'
                : 'bg-[#2B2D31] text-[#B5BAC1] hover:bg-[#383A40] hover:text-white hover:rounded-xl'
            }`}
          >
            <Settings className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Main Channel Navigation Column */}
      <div className="w-60 bg-[#2B2D31] flex flex-col justify-between h-full">
        <div>
          {/* Workspace Header */}
          <div className="h-14 px-4 flex items-center justify-between border-b border-black/25">
            <button
              type="button"
              onClick={() => {
                onOpenDirectory();
                onCloseMobile();
              }}
              className="flex items-center gap-2.5 text-left min-w-0 group cursor-pointer focus-visible:outline-none"
            >
              <img
                src={SAHS_GROUP_AVATAR_URL}
                alt={`${SAHS_CHANNEL_NAME} group picture`}
                className="h-7 w-7 rounded-lg object-cover shrink-0 ring-1 ring-white/10"
              />
              <span className="font-display font-bold text-[15px] text-[#F2F3F5] truncate group-hover:text-white">
                {SAHS_CHANNEL_NAME}
              </span>
              <span className="text-[11px] font-mono tabular-nums text-[#949BA4] shrink-0">
                · {totalRegisteredCount}
              </span>
            </button>

            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="lg:hidden p-1.5 rounded-md text-[#949BA4] hover:text-[#F2F3F5] hover:bg-white/[0.06] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Channel List */}
          <div className="px-2.5 py-4 space-y-5">
            <div>
              <p className="px-2 mb-1.5 text-[11px] font-semibold tracking-wider text-[#949BA4] uppercase">
                Class Channels
              </p>
              <button
                type="button"
                onClick={() => {
                  onSelectChat();
                  onCloseMobile();
                }}
                className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  activeView === 'chat'
                    ? 'bg-[#404249] text-[#F2F3F5]'
                    : 'text-[#949BA4] hover:bg-[#35373C] hover:text-[#DBDEE1]'
                }`}
              >
                <Hash
                  className={`h-4 w-4 shrink-0 ${
                    activeView === 'chat' ? 'text-[#F2F3F5]' : 'text-[#80848E]'
                  }`}
                />
                <span className="truncate">{SAHS_CHANNEL_NAME}</span>
              </button>
            </div>

            <div>
              <p className="px-2 mb-1.5 text-[11px] font-semibold tracking-wider text-[#949BA4] uppercase">
                Workspace
              </p>
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    onOpenDirectory();
                    onCloseMobile();
                  }}
                  className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-sm font-medium text-[#949BA4] hover:bg-[#35373C] hover:text-[#DBDEE1] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Users className="h-4 w-4 shrink-0 text-[#80848E]" />
                    <span className="truncate">Member Directory</span>
                  </span>
                  <span className="text-xs font-mono tabular-nums text-[#949BA4]">
                    {totalRegisteredCount}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onSelectChat();
                    onOpenPins();
                    onCloseMobile();
                  }}
                  className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-sm font-medium text-[#949BA4] hover:bg-[#35373C] hover:text-[#DBDEE1] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Pin className="h-4 w-4 shrink-0 text-[#80848E]" />
                    <span className="truncate">Pinned Notes</span>
                  </span>
                  <span className="text-xs font-mono tabular-nums text-[#949BA4]">
                    {pinnedCount}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onOpenSettings();
                    onCloseMobile();
                  }}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    activeView === 'settings'
                      ? 'bg-[#404249] text-[#F2F3F5]'
                      : 'text-[#949BA4] hover:bg-[#35373C] hover:text-[#DBDEE1]'
                  }`}
                >
                  <Settings
                    className={`h-4 w-4 shrink-0 ${
                      activeView === 'settings'
                        ? 'text-[#F2F3F5]'
                        : 'text-[#80848E]'
                    }`}
                  />
                  <span className="truncate">Profile Settings</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom User Profile Dock */}
        <div className="bg-[#232428] px-2.5 py-2.5 border-t border-black/25 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              onOpenSettings();
              onCloseMobile();
            }}
            className="flex items-center gap-2.5 min-w-0 flex-1 rounded-lg px-1.5 py-1 hover:bg-[#35373C] transition-colors text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5865F2]"
          >
            <AvatarIcon
              avatarId={currentUser.avatarId}
              size="sm"
              status="online"
              statusBorderColor="#232428"
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#F2F3F5] truncate leading-tight">
                {currentUser.username}
              </p>
              <p className="text-[11px] text-[#23A55A] leading-tight mt-0.5">
                Online
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              onOpenSettings();
              onCloseMobile();
            }}
            title="Edit Profile & Settings"
            aria-label="Edit Profile & Settings"
            className={`p-2 rounded-lg transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5865F2] ${
              activeView === 'settings'
                ? 'bg-[#5865F2] text-white'
                : 'text-[#B5BAC1] hover:bg-[#35373C] hover:text-[#F2F3F5]'
            }`}
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside
        aria-label="Channel Navigation"
        className="hidden lg:flex h-full shrink-0"
      >
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            onClick={onCloseMobile}
            className="fixed inset-0 bg-black/60 backdrop-blur-[1px] transition-opacity"
            aria-hidden="true"
          />
          <aside
            aria-label="Mobile Channel Navigation"
            className="relative z-10 flex h-full shadow-2xl animate-fade-slide-up"
          >
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
};
