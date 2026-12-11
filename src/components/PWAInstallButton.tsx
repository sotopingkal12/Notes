import React, { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import type { Language } from '../types';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  lang: Language;
  variant?: 'compact' | 'card';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  lang,
  variant = 'compact',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    if (variant === 'card') {
      return (
        <p className="text-xs text-pine dark:text-sage font-medium">
          {lang === 'id'
            ? 'Lembar sudah terpasang sebagai aplikasi di perangkat ini.'
            : 'Lembar is already installed as an app on this device.'}
        </p>
      );
    }
    return null;
  }

  const labelInstall = lang === 'id' ? 'Install Aplikasi' : 'Install App';
  const labelGuide =
    lang === 'id'
      ? isIOS
        ? 'Cara Install di iOS'
        : 'Cara Install di Android'
      : isIOS
        ? 'Install on iOS'
        : 'Install on Android';

  const guideModal = showGuide ? (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-5"
    >
      <div className="w-full max-w-sm rounded-2xl bg-paper-elevated dark:bg-night-elevated border border-paper-border dark:border-night-border p-6 text-ink dark:text-parchment shadow-2xl space-y-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-serif text-lg font-semibold">
            {isIOS
              ? lang === 'id'
                ? 'Pasang di iPhone / iPad'
                : 'Install on iPhone / iPad'
              : lang === 'id'
                ? 'Pasang di Android (Chrome)'
                : 'Install on Android (Chrome)'}
          </h3>
          <button
            type="button"
            onClick={() => setShowGuide(false)}
            aria-label="Close"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:text-ink dark:hover:text-parchment cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {isIOS ? (
          <ol className="list-decimal pl-5 space-y-2 text-xs leading-relaxed text-ink-muted dark:text-parchment-muted">
            <li>
              {lang === 'id'
                ? 'Buka halaman GitHub Pages Lembar lewat Safari.'
                : 'Open Lembar GitHub Pages in Safari.'}
            </li>
            <li>
              {lang === 'id'
                ? 'Ketuk tombol Share di bilah bawah Safari.'
                : 'Tap the Share button in the Safari toolbar.'}
            </li>
            <li>
              {lang === 'id'
                ? 'Gulir ke bawah lalu pilih Add to Home Screen.'
                : 'Scroll down and tap Add to Home Screen.'}
            </li>
          </ol>
        ) : (
          <ol className="list-decimal pl-5 space-y-2 text-xs leading-relaxed text-ink-muted dark:text-parchment-muted">
            <li>
              {lang === 'id'
                ? 'Buka URL GitHub Pages Lembar menggunakan Google Chrome di Android.'
                : 'Open your Lembar GitHub Pages URL in Chrome on Android.'}
            </li>
            <li>
              {lang === 'id'
                ? 'Ketuk ikon titik tiga (⋮) di pojok kanan atas Chrome.'
                : 'Tap the three-dot menu (⋮) in the top-right corner of Chrome.'}
            </li>
            <li>
              {lang === 'id'
                ? 'Pilih "Install app" atau "Add to Home screen" agar Lembar tampil layar penuh seperti aplikasi asli.'
                : 'Tap "Install app" or "Add to Home screen" to run Lembar fullscreen like a native app.'}
            </li>
          </ol>
        )}

        <button
          type="button"
          onClick={() => setShowGuide(false)}
          className="w-full h-10 rounded-xl bg-pine hover:bg-pine-hover dark:bg-sage dark:hover:bg-sage-hover text-white dark:text-night text-xs font-medium transition-colors cursor-pointer"
        >
          {lang === 'id' ? 'Mengerti' : 'Got it'}
        </button>
      </div>
    </div>
  ) : null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={
          variant === 'card'
            ? 'inline-flex items-center gap-2 px-4 h-10 rounded-lg text-xs font-semibold bg-pine hover:bg-pine-hover dark:bg-sage dark:hover:bg-sage-hover text-white dark:text-night transition-colors whitespace-nowrap cursor-pointer'
            : 'w-full inline-flex items-center justify-center gap-2 h-9 px-3 rounded-lg text-xs font-medium bg-paper-elevated dark:bg-night-elevated border border-paper-border dark:border-night-border text-pine dark:text-sage hover:border-pine/50 dark:hover:border-sage/50 transition-colors whitespace-nowrap cursor-pointer'
        }
      >
        <Download className="h-3.5 w-3.5 shrink-0" />
        <span>{labelInstall}</span>
      </button>
    );
  }

  if (variant === 'card' || isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowGuide(true)}
          className={
            variant === 'card'
              ? 'inline-flex items-center gap-2 px-4 h-10 rounded-lg text-xs font-medium bg-paper-soft dark:bg-night-soft border border-paper-border dark:border-night-border text-ink dark:text-parchment hover:bg-paper-border/60 dark:hover:bg-night-border transition-colors whitespace-nowrap cursor-pointer'
              : 'w-full inline-flex items-center justify-center gap-2 h-9 px-3 rounded-lg text-xs font-medium text-ink-muted dark:text-parchment-muted hover:text-ink dark:hover:text-parchment hover:bg-paper-border/35 dark:hover:bg-night-border/45 transition-colors whitespace-nowrap cursor-pointer'
          }
        >
          <Smartphone className="h-3.5 w-3.5 shrink-0" />
          <span>{labelGuide}</span>
        </button>
        {guideModal}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC<{ lang: Language }> = ({ lang }) => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-16 lg:bottom-5 left-4 z-50 inline-flex items-center gap-2 rounded-xl bg-ink dark:bg-parchment text-paper dark:text-night px-3.5 py-2 text-xs font-medium shadow-lg"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      <span>
        {lang === 'id'
          ? 'Mode Offline · Catatan tetap tersimpan lokal'
          : 'Offline Mode · Entries are saved locally'}
      </span>
    </div>
  );
};
