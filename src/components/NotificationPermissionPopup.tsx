import React from 'react';
import { Bell, X } from 'lucide-react';
import { SAHS_CHANNEL_NAME } from '../constants/channel';

interface NotificationPermissionPopupProps {
  visible: boolean;
  onEnable: () => Promise<void>;
  onDismiss: () => void;
}

export const NotificationPermissionPopup: React.FC<
  NotificationPermissionPopupProps
> = ({ visible, onEnable, onDismiss }) => {
  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label="Enable chat notifications"
      className="fixed bottom-24 right-4 sm:right-6 z-40 w-[calc(100vw-2rem)] max-w-sm rounded-2xl bg-[#1E1F22] border border-white/[0.08] shadow-2xl p-4 animate-toast-in"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#5865F2]/20 text-[#818CF8]">
          <Bell className="h-4.5 w-4.5" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-sm font-bold text-[#F2F3F5]">
              Stay notified in #{SAHS_CHANNEL_NAME}
            </h3>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss notification prompt"
              className="p-1 -mr-1 -mt-1 rounded text-[#949BA4] hover:text-[#F2F3F5] hover:bg-white/[0.06] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <p className="text-xs text-[#949BA4] mt-1 leading-relaxed">
            Get browser alerts when classmates send messages while you are on
            another tab.
          </p>

          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => void onEnable()}
              className="px-3 py-1.5 rounded-lg bg-[#5865F2] hover:bg-[#4752C4] text-xs font-semibold text-white transition-colors cursor-pointer"
            >
              Enable Notifications
            </button>
            <button
              type="button"
              onClick={onDismiss}
              className="px-3 py-1.5 rounded-lg bg-[#2B2D31] hover:bg-[#383A40] text-xs font-medium text-[#B5BAC1] transition-colors cursor-pointer"
            >
              Not Now
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
