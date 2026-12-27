import React, { useState } from 'react';
import {
  ArrowRight,
  AlertCircle,
  Copy,
  Check,
  Database,
} from 'lucide-react';
import { SAHS_CHANNEL_NAME, SAHS_GROUP_AVATAR_URL } from '../constants/channel';
import { getAvatarMeta, PREDEFINED_AVATARS } from '../data/avatars';
import { isSchemaMissingError, SAHS_SETUP_SQL } from '../data/setupSql';
import {
  USERNAME_MAX_LENGTH,
  USERNAME_MIN_LENGTH,
  validateUsername,
} from '../services/profileService';
import { AvatarId } from '../types/chat';
import { AvatarIcon } from './AvatarIcon';
import { AvatarPicker } from './AvatarPicker';

interface OnboardingScreenProps {
  onComplete: (input: { username: string; avatarId: AvatarId }) => Promise<void>;
}

export const OnboardingScreen: React.FC<OnboardingScreenProps> = ({
  onComplete,
}) => {
  const [username, setUsername] = useState('');
  const [selectedAvatarId, setSelectedAvatarId] = useState<AvatarId>(
    PREDEFINED_AVATARS[0].id
  );
  const [touched, setTouched] = useState(false);
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [copiedSql, setCopiedSql] = useState(false);

  const validation = validateUsername(username);
  const showValidationError = (touched || submitAttempted) && !validation.valid;
  const errorMessage = showValidationError ? validation.error : serverError;
  const showSqlHelper = Boolean(serverError && isSchemaMissingError(serverError));
  const displayUsername = validation.sanitized || 'Your Username';
  const avatarMeta = getAvatarMeta(selectedAvatarId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitAttempted(true);
    setServerError(null);
    if (!validation.valid) {
      return;
    }

    setSubmitting(true);
    try {
      await onComplete({
        username: validation.sanitized,
        avatarId: selectedAvatarId,
      });
    } catch (err) {
      setServerError(
        err instanceof Error
          ? err.message
          : 'Could not enter the room. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(SAHS_SETUP_SQL);
      setCopiedSql(true);
      window.setTimeout(() => setCopiedSql(false), 2500);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#232428] text-[#F2F3F5] flex items-center justify-center p-4 sm:p-6 lg:p-10">
      <div className="w-full max-w-5xl rounded-2xl bg-[#2B2D31] border border-white/[0.06] shadow-2xl overflow-hidden animate-fade-slide-up">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Left Form Column */}
          <form
            onSubmit={handleSubmit}
            noValidate
            className="lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6"
          >
            <div>
              <div className="flex items-center gap-3 mb-6">
                <div className="h-11 w-11 rounded-xl overflow-hidden bg-[#1E1F22] ring-1 ring-white/10 shadow-sm shrink-0">
                  <img
                    src={SAHS_GROUP_AVATAR_URL}
                    alt={SAHS_CHANNEL_NAME}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div>
                  <p className="text-xs font-medium text-[#949BA4]">
                    Private Class Group
                  </p>
                  <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#F2F3F5]">
                    Join {SAHS_CHANNEL_NAME}
                  </h1>
                </div>
              </div>

              <p className="text-sm text-[#B5BAC1] leading-relaxed mb-6">
                Pick a username and profile picture to jump straight into{' '}
                {SAHS_CHANNEL_NAME}. Your profile is saved on this device so you
                can return anytime without signing in.
              </p>

              {/* Username input */}
              <div className="mb-6">
                <div className="flex items-center justify-between mb-2">
                  <label
                    htmlFor="onboarding-username"
                    className="text-xs font-semibold tracking-wide text-[#B5BAC1]"
                  >
                    Username <span className="text-[#F23F43]">*</span>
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
                  id="onboarding-username"
                  type="text"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    if (serverError) setServerError(null);
                  }}
                  onBlur={() => setTouched(true)}
                  placeholder="e.g. Alex Rivera"
                  maxLength={32}
                  autoFocus
                  autoComplete="nickname"
                  aria-invalid={Boolean(errorMessage)}
                  aria-describedby={
                    errorMessage
                      ? 'onboarding-username-error'
                      : 'onboarding-username-hint'
                  }
                  className={`w-full rounded-lg bg-[#1E1F22] px-3.5 py-2.5 text-sm text-[#F2F3F5] placeholder-[#72767D] border transition-colors focus:outline-none ${
                    errorMessage
                      ? 'border-[#F23F43] focus:border-[#F23F43]'
                      : 'border-white/[0.06] focus:border-[#5865F2]'
                  }`}
                />

                {errorMessage ? (
                  <div id="onboarding-username-error" role="alert" className="mt-2 space-y-2.5">
                    <p className="flex items-center gap-1.5 text-xs text-[#FA777C]">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      <span>{errorMessage}</span>
                    </p>

                    {showSqlHelper && (
                      <div className="rounded-xl bg-[#1E1F22] border border-[#F0B232]/40 p-3.5 text-xs text-[#DBDEE1] space-y-2">
                        <div className="flex items-center gap-2 font-semibold text-[#F2F3F5]">
                          <Database className="h-4 w-4 text-[#F0B232] shrink-0" />
                          <span>Supabase database setup needed (1 step)</span>
                        </div>
                        <p className="text-[#949BA4] leading-relaxed">
                          Copy this SQL script, run it once inside your Supabase
                          Dashboard → SQL Editor, then click Continue again.
                        </p>
                        <button
                          type="button"
                          onClick={() => void handleCopySql()}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#5865F2] hover:bg-[#4752C4] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer transition-colors"
                        >
                          {copiedSql ? (
                            <>
                              <Check className="h-3.5 w-3.5" />
                              <span>SQL Copied to Clipboard</span>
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
                ) : (
                  <p
                    id="onboarding-username-hint"
                    className="mt-2 text-xs text-[#949BA4]"
                  >
                    Use {USERNAME_MIN_LENGTH}–{USERNAME_MAX_LENGTH} characters.
                    Visible to everyone in {SAHS_CHANNEL_NAME}.
                  </p>
                )}
              </div>

              {/* 10 Avatars Grid */}
              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-xs font-semibold tracking-wide text-[#B5BAC1]">
                    Choose Profile Picture
                  </span>
                  <span className="text-xs text-[#949BA4]">
                    {avatarMeta.name}
                  </span>
                </div>

                <AvatarPicker
                  selectedAvatarId={selectedAvatarId}
                  onSelect={setSelectedAvatarId}
                />
              </div>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 border-t border-white/[0.06]">
              <p className="text-xs text-[#949BA4]">
                You can update your username or avatar anytime in Settings.
              </p>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#5865F2] hover:bg-[#4752C4] disabled:opacity-60 disabled:cursor-not-allowed active:scale-[0.98] px-5 py-2.5 text-sm font-semibold text-white transition-all cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <span>{submitting ? 'Entering...' : 'Continue'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </form>

          {/* Right Live Preview Column */}
          <div className="lg:col-span-5 bg-[#1E1F22] p-6 sm:p-8 lg:p-10 flex flex-col justify-between border-t lg:border-t-0 lg:border-l border-white/[0.06]">
            <div>
              <p className="text-xs font-semibold tracking-wide text-[#949BA4] mb-4">
                Live Profile Preview
              </p>

              <div className="rounded-xl bg-[#2B2D31] border border-white/[0.06] overflow-hidden mb-5">
                <div
                  className="h-20 w-full transition-colors duration-200"
                  style={{
                    backgroundColor: avatarMeta.bgColor,
                    opacity: 0.85,
                  }}
                />
                <div className="px-5 pb-5">
                  <div className="-mt-10 mb-3 flex items-end justify-between">
                    <AvatarIcon
                      avatarId={selectedAvatarId}
                      size="2xl"
                      status="online"
                      statusBorderColor="#2B2D31"
                    />
                    <span className="text-xs font-medium text-[#23A55A] pb-1">
                      Online
                    </span>
                  </div>

                  <h2
                    className={`text-lg font-bold truncate transition-colors ${
                      validation.sanitized ? 'text-[#F2F3F5]' : 'text-[#72767D]'
                    }`}
                  >
                    {displayUsername}
                  </h2>
                  <p className="text-xs text-[#949BA4] mt-0.5">
                    {avatarMeta.name} · {avatarMeta.tagline}
                  </p>
                </div>
              </div>

              <div className="rounded-xl bg-[#313338] border border-white/[0.05] p-4">
                <p className="text-[11px] font-medium text-[#949BA4] mb-3">
                  In #{SAHS_CHANNEL_NAME}
                </p>
                <div className="flex items-start gap-3">
                  <AvatarIcon avatarId={selectedAvatarId} size="md" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-2">
                      <span
                        className={`text-sm font-semibold truncate ${
                          validation.sanitized
                            ? 'text-[#818CF8]'
                            : 'text-[#72767D]'
                        }`}
                      >
                        {displayUsername}
                      </span>
                      <span className="text-[11px] font-mono tabular-nums text-[#949BA4]">
                        Preview
                      </span>
                    </div>
                    <p className="text-sm text-[#DBDEE1] mt-0.5 leading-snug">
                      How your messages will appear to classmates.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-white/[0.06] flex items-center justify-between text-xs text-[#949BA4]">
              <span>Channel: #{SAHS_CHANNEL_NAME}</span>
              <span>Real-time Chat</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
