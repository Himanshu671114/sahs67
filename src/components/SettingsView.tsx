import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  AlertCircle,
  Bell,
  RotateCcw,
  Save,
  UserCheck,
  X,
} from 'lucide-react';
import { SAHS_CHANNEL_NAME } from '../constants/channel';
import { getAvatarMeta } from '../data/avatars';
import {
  BrowserNotificationPermission,
  getNotificationPermission,
  requestNotificationPermission,
} from '../services/notificationService';
import {
  USERNAME_MAX_LENGTH,
  USERNAME_MIN_LENGTH,
  validateUsername,
} from '../services/profileService';
import { AvatarId, UserProfile } from '../types/chat';
import { AvatarIcon } from './AvatarIcon';
import { AvatarPicker } from './AvatarPicker';

interface SettingsViewProps {
  currentUser: UserProfile;
  onSaveProfile: (input: { username: string; avatarId: AvatarId }) => Promise<void>;
  onCancel: () => void;
  onResetProfile: () => Promise<void>;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  currentUser,
  onSaveProfile,
  onCancel,
  onResetProfile,
}) => {
  const [username, setUsername] = useState(currentUser.username);
  const [avatarId, setAvatarId] = useState<AvatarId>(currentUser.avatarId);
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [notificationPermission, setNotificationPermission] =
    useState<BrowserNotificationPermission>(() => getNotificationPermission());

  useEffect(() => {
    setUsername(currentUser.username);
    setAvatarId(currentUser.avatarId);
  }, [currentUser]);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onCancel]);

  const validation = validateUsername(username);
  const hasChanges =
    validation.sanitized !== currentUser.username ||
    avatarId !== currentUser.avatarId;
  const showValidationError = touched && !validation.valid;
  const errorMessage = showValidationError ? validation.error : serverError;
  const avatarMeta = getAvatarMeta(avatarId);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    setServerError(null);
    if (!validation.valid) return;

    setSaving(true);
    try {
      await onSaveProfile({
        username: validation.sanitized,
        avatarId,
      });
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : 'Unable to save profile changes.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setUsername(currentUser.username);
    setAvatarId(currentUser.avatarId);
    setTouched(false);
    setServerError(null);
    onCancel();
  };

  const handleEnableNotifications = async () => {
    const result = await requestNotificationPermission();
    setNotificationPermission(result);
  };

  const handleConfirmReset = async () => {
    setResetting(true);
    try {
      await onResetProfile();
    } finally {
      setResetting(false);
    }
  };

  return (
    <main className="flex-1 min-w-0 bg-[#313338] flex flex-col h-full overflow-y-auto chat-scroll">
      <header className="h-14 shrink-0 px-4 sm:px-6 flex items-center justify-between border-b border-black/25 bg-[#313338] sticky top-0 z-20">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleCancel}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#B5BAC1] hover:text-[#F2F3F5] hover:bg-[#383A40] transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to #{SAHS_CHANNEL_NAME}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={handleCancel}
          aria-label="Close settings"
          title="Esc to return to chat"
          className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs text-[#949BA4] hover:text-[#F2F3F5] hover:bg-[#383A40] transition-colors cursor-pointer"
        >
          <span className="hidden sm:inline font-mono">ESC</span>
          <X className="h-4 w-4" />
        </button>
      </header>

      <div className="max-w-4xl w-full mx-auto px-4 sm:px-8 py-6 sm:py-8 space-y-8 animate-fade-slide-up">
        <div>
          <h1 className="text-2xl font-bold text-[#F2F3F5]">
            Profile Settings
          </h1>
          <p className="text-sm text-[#949BA4] mt-1">
            Update your username and avatar. Changes are saved locally and
            synced in real time across #{SAHS_CHANNEL_NAME}.
          </p>
        </div>

        <form onSubmit={(e) => void handleSave(e)} noValidate className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 rounded-2xl bg-[#2B2D31] border border-white/[0.06] p-5 sm:p-6 space-y-6">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label
                    htmlFor="settings-username"
                    className="text-xs font-semibold tracking-wide text-[#B5BAC1]"
                  >
                    Username
                  </label>
                  <span
                    className={`text-xs font-mono tabular-nums ${
                      username.trim().length > USERNAME_MAX_LENGTH
                        ? 'text-[#F23F43]'
                        : 'text-[#949BA4]'
                    }`}
                  >
                    {username.replace(/\s+/g, ' ').trim().length}/
                    {USERNAME_MAX_LENGTH}
                  </span>
                </div>

                <input
                  id="settings-username"
                  type="text"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    if (!touched) setTouched(true);
                    if (serverError) setServerError(null);
                  }}
                  maxLength={32}
                  aria-invalid={Boolean(errorMessage)}
                  className={`w-full rounded-lg bg-[#1E1F22] px-3.5 py-2.5 text-sm text-[#F2F3F5] placeholder-[#72767D] border transition-colors focus:outline-none ${
                    errorMessage
                      ? 'border-[#F23F43] focus:border-[#F23F43]'
                      : 'border-white/[0.06] focus:border-[#5865F2]'
                  }`}
                />

                {errorMessage ? (
                  <p
                    role="alert"
                    className="mt-2 flex items-center gap-1.5 text-xs text-[#FA777C]"
                  >
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    <span>{errorMessage}</span>
                  </p>
                ) : (
                  <p className="mt-2 text-xs text-[#949BA4]">
                    {USERNAME_MIN_LENGTH}–{USERNAME_MAX_LENGTH} characters.
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-xs font-semibold tracking-wide text-[#B5BAC1]">
                    Profile Picture
                  </span>
                  <span className="text-xs text-[#949BA4]">
                    {avatarMeta.name}
                  </span>
                </div>

                <AvatarPicker
                  selectedAvatarId={avatarId}
                  onSelect={setAvatarId}
                />
              </div>

              <div className="pt-4 border-t border-white/[0.06] flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={handleCancel}
                  disabled={saving}
                  className="px-4 py-2 rounded-lg bg-[#383A40] hover:bg-[#404249] text-sm font-medium text-[#F2F3F5] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Cancel Changes
                </button>
                <button
                  type="submit"
                  disabled={!validation.valid || !hasChanges || saving}
                  className={`inline-flex items-center justify-center gap-2 px-5 py-2 rounded-lg text-sm font-semibold transition-all whitespace-nowrap ${
                    validation.valid && hasChanges && !saving
                      ? 'bg-[#5865F2] hover:bg-[#4752C4] text-white cursor-pointer active:scale-[0.98]'
                      : 'bg-[#5865F2]/40 text-white/50 cursor-not-allowed'
                  }`}
                >
                  <Save className="h-4 w-4" />
                  <span>{saving ? 'Saving...' : 'Save Changes'}</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-4">
              <div className="rounded-2xl bg-[#1E1F22] border border-white/[0.06] overflow-hidden">
                <div
                  className="h-20 w-full transition-colors duration-200"
                  style={{ backgroundColor: avatarMeta.bgColor, opacity: 0.85 }}
                />
                <div className="px-5 pb-5">
                  <div className="-mt-10 mb-3 flex items-end justify-between">
                    <AvatarIcon
                      avatarId={avatarId}
                      size="2xl"
                      status="online"
                      statusBorderColor="#1E1F22"
                    />
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-[#23A55A] pb-1">
                      <UserCheck className="h-3.5 w-3.5" />
                      <span>{hasChanges ? 'Previewing edits' : 'Saved'}</span>
                    </span>
                  </div>

                  <h2 className="text-lg font-bold text-[#F2F3F5] truncate">
                    {validation.sanitized || currentUser.username}
                  </h2>
                  <p className="text-xs text-[#949BA4] mt-0.5">
                    {avatarMeta.name} · Member of {SAHS_CHANNEL_NAME}
                  </p>

                  <div className="mt-4 pt-4 border-t border-white/[0.06]">
                    <p className="text-[11px] font-medium text-[#949BA4] mb-2.5">
                      Chat Message Preview
                    </p>
                    <div className="flex items-start gap-2.5 rounded-xl bg-[#2B2D31] p-3">
                      <AvatarIcon avatarId={avatarId} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline gap-2">
                          <span className="text-xs font-semibold text-[#818CF8] truncate">
                            {validation.sanitized || currentUser.username}
                          </span>
                          <span className="text-[10px] font-mono tabular-nums text-[#949BA4]">
                            Now
                          </span>
                        </div>
                        <p className="text-xs text-[#DBDEE1] mt-0.5">
                          Updated my profile in #{SAHS_CHANNEL_NAME}!
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </form>

        {/* Notifications & Device Profile Controls */}
        <section className="rounded-2xl bg-[#2B2D31] border border-white/[0.06] p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/[0.06]">
            <div>
              <h2 className="text-base font-bold text-[#F2F3F5] flex items-center gap-2">
                <Bell className="h-4 w-4 text-[#5865F2]" />
                <span>Message Notifications</span>
              </h2>
              <p className="text-xs text-[#949BA4] mt-1">
                {notificationPermission === 'granted'
                  ? 'Desktop alerts are enabled for new messages while this tab is in the background.'
                  : notificationPermission === 'denied'
                    ? 'Notifications are blocked in your browser site settings.'
                    : notificationPermission === 'unsupported'
                      ? 'Browser notifications are not supported in this environment.'
                      : 'Receive desktop alerts when classmates send messages.'}
              </p>
            </div>

            {notificationPermission === 'default' && (
              <button
                type="button"
                onClick={() => void handleEnableNotifications()}
                className="px-4 py-2 rounded-lg bg-[#5865F2] hover:bg-[#4752C4] text-xs font-semibold text-white transition-colors cursor-pointer shrink-0"
              >
                Enable Notifications
              </button>
            )}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-[#F2F3F5]">
                Device Profile
              </h2>
              <p className="text-xs text-[#949BA4] mt-1">
                Your profile is saved in this browser and linked to your
                anonymous session ID.
              </p>
            </div>

            {!confirmResetOpen ? (
              <button
                type="button"
                onClick={() => setConfirmResetOpen(true)}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#F23F43]/40 text-xs font-medium text-[#FA777C] hover:bg-[#F23F43]/15 transition-colors cursor-pointer shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset Profile on Device</span>
              </button>
            ) : (
              <div className="flex items-center gap-2 rounded-lg bg-[#1E1F22] px-3 py-1.5 border border-[#F23F43]/40">
                <span className="text-xs text-[#DBDEE1]">
                  Return to setup?
                </span>
                <button
                  type="button"
                  disabled={resetting}
                  onClick={() => void handleConfirmReset()}
                  className="px-2.5 py-1 rounded bg-[#F23F43] hover:bg-[#DA373C] text-xs font-semibold text-white cursor-pointer"
                >
                  {resetting ? 'Resetting...' : 'Confirm'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmResetOpen(false)}
                  className="px-2 py-1 rounded text-xs text-[#949BA4] hover:text-[#F2F3F5] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
};
