const DISMISSED_KEY = 'sahs67_notifications_prompt_dismissed_v1';

export type BrowserNotificationPermission =
  | NotificationPermission
  | 'unsupported';

export function getNotificationPermission(): BrowserNotificationPermission {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return window.Notification.permission;
}

export function isNotificationPromptDismissed(): boolean {
  try {
    return window.localStorage.getItem(DISMISSED_KEY) === 'true';
  } catch {
    return false;
  }
}

export function dismissNotificationPrompt(): void {
  try {
    window.localStorage.setItem(DISMISSED_KEY, 'true');
  } catch {
    // Ignore storage errors
  }
}

export async function requestNotificationPermission(): Promise<BrowserNotificationPermission> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  const result = await window.Notification.requestPermission();
  if (result !== 'default') {
    dismissNotificationPrompt();
  }
  return result;
}

export function notifyIncomingChatMessage(input: {
  senderName: string;
  content: string;
  channelName: string;
}): void {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (window.Notification.permission !== 'granted') return;
  if (document.visibilityState === 'visible' && document.hasFocus()) return;

  try {
    const notification = new window.Notification(
      `#${input.channelName} · ${input.senderName}`,
      {
        body: input.content,
        tag: `sahs-6-7-${input.senderName}`,
      }
    );
    notification.onclick = () => {
      window.focus();
      notification.close();
    };
  } catch {
    // Ignore restricted notification environments
  }
}
