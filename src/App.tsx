import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChatArea } from './components/ChatArea';
import { LeftSidebar } from './components/LeftSidebar';
import { MemberDirectoryModal } from './components/MemberDirectoryModal';
import { MembersSidebar } from './components/MembersSidebar';
import { MissingEnvScreen } from './components/MissingEnvScreen';
import { NotificationPermissionPopup } from './components/NotificationPermissionPopup';
import { OnboardingScreen } from './components/OnboardingScreen';
import { SettingsView } from './components/SettingsView';
import { ToastContainer } from './components/ToastContainer';
import { isSchemaMissingError, SAHS_SETUP_SQL } from './data/setupSql';
import { useRealtimeChat } from './hooks/useRealtimeChat';
import {
  isSupabaseConfigured,
  missingSupabaseEnvVars,
} from './lib/supabase';
import { getStoredCredentials } from './services/anonymousIdentityService';
import {
  dismissNotificationPrompt,
  getNotificationPermission,
  isNotificationPromptDismissed,
  requestNotificationPermission,
} from './services/notificationService';
import {
  clearLocalProfile,
  getLocalProfile,
  getVerifiedProfile,
  registerAnonymousProfile,
  saveLocalProfile,
  updateLastSeen,
  updateProfile,
} from './services/profileService';
import { AvatarId, ToastItem, UserProfile } from './types/chat';

export default function App() {
  const [hydrated, setHydrated] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [bootstrapError, setBootstrapError] = useState<string | null>(null);

  const [activeView, setActiveView] = useState<'chat' | 'settings'>('chat');
  const [directoryOpen, setDirectoryOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileMembersOpen, setMobileMembersOpen] = useState(false);
  const [showMembersDesktop, setShowMembersDesktop] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [pinsOpen, setPinsOpen] = useState(false);
  const [showNotificationPrompt, setShowNotificationPrompt] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const pushToast = useCallback(
    (
      title: string,
      description?: string,
      variant: ToastItem['variant'] = 'success'
    ) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, title, description, variant }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 3800);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const handleChatErrorToast = useCallback(
    (title: string, description?: string) => {
      pushToast(title, description, 'error');
    },
    [pushToast]
  );

  // Restore saved localStorage profile automatically and verify against Supabase RPC
  const restoreSavedProfile = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setHydrated(true);
      return;
    }

    setBootstrapError(null);
    const localSaved = getLocalProfile();

    if (!localSaved) {
      clearLocalProfile();
      setProfile(null);
      setHydrated(true);
      return;
    }

    try {
      const creds = getStoredCredentials();

      if (!creds || (localSaved.id && creds.userId !== localSaved.id)) {
        clearLocalProfile();
        setProfile(null);
        return;
      }

      const verified = await getVerifiedProfile(
        creds.userId,
        creds.secretToken
      );

      if (!verified) {
        clearLocalProfile();
        setProfile(null);
        return;
      }

      saveLocalProfile({
        id: verified.id,
        username: verified.username,
        avatarId: verified.avatarId,
      });
      setProfile(verified);
    } catch (err) {
      setBootstrapError(
        err instanceof Error
          ? err.message
          : 'Could not restore your SAHS 6-7 profile.'
      );
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    void restoreSavedProfile();
  }, [restoreSavedProfile]);

  useEffect(() => {
    if (!profile) {
      setShowNotificationPrompt(false);
      return;
    }
    const perm = getNotificationPermission();
    if (perm === 'default' && !isNotificationPromptDismissed()) {
      setShowNotificationPrompt(true);
    }
  }, [profile?.id]);

  const handleSessionInvalidated = useCallback(() => {
    clearLocalProfile();
    setProfile(null);
    setActiveView('chat');
    setDirectoryOpen(false);
  }, []);

  const {
    members,
    messages,
    typingUsers,
    loading: chatLoading,
    error: chatError,
    connectionState,
    sendMessage,
    retryFailedMessage,
    deleteMessage,
    toggleReaction,
    togglePin,
    notifyTyping,
    stopTyping,
    reloadWorkspace,
  } = useRealtimeChat(profile, handleChatErrorToast, handleSessionInvalidated);

  const onlineCount = useMemo(
    () => members.filter((m) => m.status === 'online').length,
    [members]
  );

  const pinnedCount = useMemo(
    () => messages.filter((m) => m.isPinned).length,
    [messages]
  );

  const handleCompleteOnboarding = async (input: {
    username: string;
    avatarId: AvatarId;
  }) => {
    const saved = await registerAnonymousProfile(input);
    setProfile(saved);
    setActiveView('chat');
    pushToast(
      `Welcome to SAHS 6-7, ${saved.username}`,
      'Your profile has been saved.'
    );
  };

  const handleSaveSettings = async (input: {
    username: string;
    avatarId: AvatarId;
  }) => {
    if (!profile) return;
    const creds = getStoredCredentials();
    if (!creds || creds.userId !== profile.id) {
      throw new Error('Missing profile credentials. Please reload.');
    }

    const updated = await updateProfile(profile.id, creds.secretToken, input);
    setProfile(updated);
    setActiveView('chat');
    pushToast(
      'Profile updated',
      `Now displaying as ${updated.username} across SAHS 6-7.`
    );
  };

  const handleResetProfile = async () => {
    try {
      stopTyping();
      const creds = getStoredCredentials();
      if (profile && creds) {
        await updateLastSeen(profile.id, creds.secretToken);
      }
      clearLocalProfile();
      setProfile(null);
      setActiveView('chat');
      setDirectoryOpen(false);
    } catch (err) {
      pushToast(
        'Reset failed',
        err instanceof Error ? err.message : 'Please try again.',
        'error'
      );
    }
  };

  const handleEnableNotifications = async () => {
    const result = await requestNotificationPermission();
    setShowNotificationPrompt(false);
    if (result === 'granted') {
      pushToast(
        'Notifications enabled',
        'You will be notified of new messages in #SAHS 6-7.'
      );
    } else if (result === 'denied') {
      pushToast(
        'Notifications blocked',
        'You can re-enable alerts in your browser site settings.',
        'info'
      );
    }
  };

  const handleDismissNotifications = () => {
    dismissNotificationPrompt();
    setShowNotificationPrompt(false);
  };

  const handleToggleMembersResponsive = () => {
    if (window.innerWidth >= 1280) {
      setShowMembersDesktop((prev) => !prev);
    } else {
      setMobileMembersOpen((prev) => !prev);
    }
  };

  if (!isSupabaseConfigured) {
    return <MissingEnvScreen missingVars={missingSupabaseEnvVars} />;
  }

  if (!hydrated) {
    return (
      <div className="h-screen w-full bg-[#232428] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-[#5865F2]/30 animate-pulse" />
          <p className="text-xs text-[#949BA4]">Loading SAHS 6-7...</p>
        </div>
      </div>
    );
  }

  if (bootstrapError) {
    const needsSqlSetup = isSchemaMissingError(bootstrapError);
    return (
      <div className="min-h-screen w-full bg-[#232428] text-[#F2F3F5] flex items-center justify-center p-4">
        <div className="max-w-lg w-full rounded-2xl bg-[#2B2D31] border border-white/[0.08] p-6 space-y-4">
          <h1 className="text-lg font-bold text-[#F2F3F5]">
            Unable to connect to SAHS 6-7
          </h1>
          <p className="text-sm text-[#FA777C]">{bootstrapError}</p>
          {needsSqlSetup && (
            <div className="rounded-xl bg-[#1E1F22] border border-[#F0B232]/40 p-3.5 text-xs text-[#DBDEE1] space-y-2.5">
              <p className="font-semibold text-[#F2F3F5]">
                Database setup required (1 step)
              </p>
              <p className="text-[#949BA4] leading-relaxed">
                Copy this SQL script, run it once inside your Supabase Dashboard
                → SQL Editor, then click Retry.
              </p>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard.writeText(SAHS_SETUP_SQL).then(() => {
                    setCopiedSql(true);
                    window.setTimeout(() => setCopiedSql(false), 2500);
                  });
                }}
                className="px-3.5 py-2 rounded-lg bg-[#5865F2] hover:bg-[#4752C4] text-xs font-semibold text-white cursor-pointer"
              >
                {copiedSql ? 'SQL Copied to Clipboard' : 'Copy Setup SQL Script'}
              </button>
            </div>
          )}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => void restoreSavedProfile()}
              className="px-4 py-2 rounded-lg bg-[#5865F2] hover:bg-[#4752C4] text-xs font-semibold text-white cursor-pointer"
            >
              Retry
            </button>
            <button
              type="button"
              onClick={() => {
                clearLocalProfile();
                setBootstrapError(null);
                setProfile(null);
              }}
              className="px-4 py-2 rounded-lg bg-[#383A40] hover:bg-[#404249] text-xs font-semibold text-[#F2F3F5] cursor-pointer"
            >
              Start Setup Over
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <>
        <OnboardingScreen onComplete={handleCompleteOnboarding} />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  return (
    <div className="h-screen w-full overflow-hidden bg-[#232428] text-[#F2F3F5] flex">
      <LeftSidebar
        currentUser={profile}
        activeView={activeView}
        totalRegisteredCount={members.length}
        pinnedCount={pinnedCount}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onSelectChat={() => setActiveView('chat')}
        onOpenSettings={() => setActiveView('settings')}
        onOpenDirectory={() => setDirectoryOpen(true)}
        onOpenPins={() => {
          setActiveView('chat');
          setPinsOpen(true);
        }}
      />

      {activeView === 'settings' ? (
        <SettingsView
          currentUser={profile}
          onSaveProfile={handleSaveSettings}
          onCancel={() => setActiveView('chat')}
          onResetProfile={handleResetProfile}
        />
      ) : (
        <ChatArea
          currentUser={profile}
          messages={messages}
          typingUsers={typingUsers}
          loading={chatLoading}
          error={chatError}
          connectionState={connectionState}
          onlineCount={onlineCount}
          totalRegisteredCount={members.length}
          showMembersDesktop={showMembersDesktop}
          searchOpen={searchOpen}
          pinsOpen={pinsOpen}
          onToggleSearch={() => setSearchOpen((prev) => !prev)}
          onCloseSearch={() => setSearchOpen(false)}
          onTogglePins={() => setPinsOpen((prev) => !prev)}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onToggleMembers={handleToggleMembersResponsive}
          onOpenDirectory={() => setDirectoryOpen(true)}
          onSendMessage={sendMessage}
          onRetryMessage={retryFailedMessage}
          onDeleteMessage={deleteMessage}
          onToggleReaction={toggleReaction}
          onTogglePin={togglePin}
          onTyping={notifyTyping}
          onStopTyping={stopTyping}
          onReload={reloadWorkspace}
        />
      )}

      {activeView === 'chat' && (
        <MembersSidebar
          members={members}
          visibleDesktop={showMembersDesktop}
          mobileOpen={mobileMembersOpen}
          onCloseMobile={() => setMobileMembersOpen(false)}
          onOpenDirectory={() => setDirectoryOpen(true)}
          onToggleSearch={() => setSearchOpen(true)}
          onOpenPins={() => setPinsOpen((prev) => !prev)}
          onOpenSettings={() => setActiveView('settings')}
        />
      )}

      <MemberDirectoryModal
        isOpen={directoryOpen}
        members={members}
        onClose={() => setDirectoryOpen(false)}
      />

      <NotificationPermissionPopup
        visible={showNotificationPrompt && activeView === 'chat'}
        onEnable={handleEnableNotifications}
        onDismiss={handleDismissNotifications}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
