import React from 'react';
import { Download, Smartphone, X, Share, MoreVertical, Bell, CheckCircle2 } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { subscribeToPushNotifications } from '../../services/pushNotifications';

interface InstallNotificationBannerProps {
  visible: boolean;
  hasNativePrompt: boolean;
  onInstallClick: () => void;
  onDismiss: () => void;
}

export const InstallNotificationBanner: React.FC<InstallNotificationBannerProps> = ({
  visible,
  hasNativePrompt,
  onInstallClick,
  onDismiss,
}) => {
  const { t } = useLanguage();
  if (!visible) return null;

  return (
    <div className="max-w-7xl mx-auto mt-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-sky-950/90 via-slate-900/90 to-emerald-950/85 border border-sky-400/35 shadow-lg">
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center shrink-0">
          <Smartphone className="w-4 h-4 text-emerald-300" />
        </div>
        <div className="min-w-0">
          <div className="text-xs font-bold text-white truncate">
            {t('status.installBannerTitle')}
          </div>
          <div className="text-[11px] text-slate-300 truncate">
            {t('status.installBannerSub')}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
        <button
          type="button"
          onClick={onInstallClick}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold shadow transition cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>{hasNativePrompt ? t('status.installApp') : t('status.installApp')}</span>
        </button>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss install notification"
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

interface InstallGuideModalProps {
  open: boolean;
  isStandalone: boolean;
  hasNativePrompt: boolean;
  onClose: () => void;
  onTriggerNativeInstall: () => void;
}

export const InstallGuideModal: React.FC<InstallGuideModalProps> = ({
  open,
  isStandalone,
  hasNativePrompt,
  onClose,
  onTriggerNativeInstall,
}) => {
  const [pushDone, setPushDone] = React.useState(false);

  if (!open) return null;

  const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);

  const handleEnableNotifications = async () => {
    const ok = await subscribeToPushNotifications();
    if (ok) setPushDone(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center">
              <Smartphone className="w-5 h-5 text-emerald-300" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Install BhumiGuard on Mobile</h2>
              <p className="text-[11px] text-slate-400">Works offline • Home screen app</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {isStandalone ? (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-xs text-emerald-200">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>BhumiGuard is already installed and running as an app on this device!</span>
          </div>
        ) : hasNativePrompt ? (
          <button
            type="button"
            onClick={onTriggerNativeInstall}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm shadow-lg cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Install App Now</span>
          </button>
        ) : (
          <div className="space-y-2.5 text-xs text-slate-200">
            <div
              className={`rounded-xl p-3 border ${
                !isIos
                  ? 'bg-sky-950/50 border-sky-400/40'
                  : 'bg-black/25 border-white/10'
              }`}
            >
              <div className="font-bold text-white flex items-center gap-1.5">
                <MoreVertical className="w-4 h-4 text-sky-400" />
                <span>Android (Chrome / Edge / Brave)</span>
              </div>
              <ol className="mt-1.5 space-y-1 list-decimal list-inside text-slate-300">
                <li>Tap the <strong>⋮ Menu</strong> button at the top-right of Chrome.</li>
                <li>Tap <strong>Add to Home screen</strong> or <strong>Install app</strong>.</li>
                <li>Confirm <strong>Install</strong> to launch BhumiGuard offline anytime.</li>
              </ol>
            </div>

            <div
              className={`rounded-xl p-3 border ${
                isIos
                  ? 'bg-sky-950/50 border-sky-400/40'
                  : 'bg-black/25 border-white/10'
              }`}
            >
              <div className="font-bold text-white flex items-center gap-1.5">
                <Share className="w-4 h-4 text-sky-400" />
                <span>iPhone / iPad (Safari)</span>
              </div>
              <ol className="mt-1.5 space-y-1 list-decimal list-inside text-slate-300">
                <li>Tap the <strong>Share</strong> button at the bottom of Safari.</li>
                <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
                <li>Tap <strong>Add</strong> in the top-right corner.</li>
              </ol>
            </div>

            {window.location.protocol === 'http:' &&
              window.location.hostname !== 'localhost' &&
              window.location.hostname !== '127.0.0.1' && (
                <div className="rounded-xl p-2.5 bg-amber-950/50 border border-amber-400/35 text-[11px] text-amber-200">
                  <strong>Note:</strong> You are viewing via LAN HTTP (<code>{window.location.host}</code>).
                  One-tap native browser install activates automatically over <strong>HTTPS</strong> or <code>localhost</code>; use Chrome&apos;s <strong>Add to Home screen</strong> menu option here.
                </div>
              )}
          </div>
        )}

        <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleEnableNotifications}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/30 text-sky-200 text-xs font-semibold cursor-pointer"
          >
            <Bell className="w-3.5 h-3.5" />
            <span>{pushDone ? 'Alerts Enabled!' : 'Enable Alert Notifications'}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
