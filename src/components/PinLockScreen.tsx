import React, { useCallback, useEffect, useState } from 'react';
import { Delete, Lock } from 'lucide-react';
import type { Language, PinConfig } from '../types';
import { getT } from '../lib/i18n';
import { verifyPin } from '../lib/crypto';

interface PinLockScreenProps {
  lang: Language;
  pinConfig: PinConfig;
  onUnlock: () => void;
  onResetPin: () => void;
}

export const PinLockScreen: React.FC<PinLockScreenProps> = ({
  lang,
  pinConfig,
  onUnlock,
  onResetPin,
}) => {
  const t = getT(lang);
  const [digits, setDigits] = useState('');
  const [error, setError] = useState(false);
  const [confirmingReset, setConfirmingReset] = useState(false);

  const attemptUnlock = useCallback(
    async (pinValue: string) => {
      if (pinValue.length < 4) return;
      const ok = await verifyPin(pinValue, pinConfig.salt, pinConfig.hash);
      if (ok) {
        setError(false);
        setDigits('');
        onUnlock();
      } else {
        setError(true);
        setDigits('');
      }
    },
    [pinConfig.hash, pinConfig.salt, onUnlock]
  );

  const pushDigit = useCallback((d: string) => {
    setError(false);
    setDigits((prev) => (prev.length < 6 ? prev + d : prev));
  }, []);

  const popDigit = useCallback(() => {
    setError(false);
    setDigits((prev) => prev.slice(0, -1));
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) {
        pushDigit(e.key);
      } else if (e.key === 'Backspace') {
        popDigit();
      } else if (e.key === 'Enter') {
        attemptUnlock(digits);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [digits, pushDigit, popDigit, attemptUnlock]);

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center px-6 py-10 bg-paper dark:bg-night text-ink dark:text-parchment">
      <div className="w-full max-w-xs flex flex-col items-center text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-paper-soft dark:bg-night-soft border border-paper-border dark:border-night-border text-pine dark:text-sage mb-5">
          <Lock className="h-5 w-5" />
        </div>

        <h1 className="font-serif text-2xl font-semibold tracking-tight">
          {t.lock.title}
        </h1>
        <p className="mt-1.5 text-xs text-ink-muted dark:text-parchment-muted">
          {t.lock.subtitle}
        </p>

        {/* PIN Indicators */}
        <div className="mt-7 mb-2 flex items-center justify-center gap-3 h-8">
          {Array.from({ length: 6 }).map((_, idx) => {
            const filled = idx < digits.length;
            return (
              <span
                key={idx}
                className={`h-3 w-3 rounded-full transition-all duration-150 ${
                  filled
                    ? 'bg-pine dark:bg-sage scale-110'
                    : 'border border-ink-muted/40 dark:border-parchment-muted/40'
                }`}
              />
            );
          })}
        </div>

        <div className="h-5 mb-4">
          {error && (
            <p className="text-xs font-medium text-red-600 dark:text-red-400">
              {t.lock.wrongPin}
            </p>
          )}
        </div>

        {/* Tactile Numeric Keypad */}
        <div className="grid grid-cols-3 gap-3 w-full max-w-[260px]">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => pushDigit(num)}
              className="h-14 rounded-2xl bg-paper-elevated dark:bg-night-elevated border border-paper-border dark:border-night-border hover:bg-paper-soft dark:hover:bg-night-soft active:scale-95 font-mono text-lg font-medium tabular-nums transition-transform cursor-pointer"
            >
              {num}
            </button>
          ))}
          <button
            type="button"
            onClick={popDigit}
            aria-label="Backspace"
            className="h-14 rounded-2xl bg-paper-soft dark:bg-night-soft hover:bg-paper-border/60 dark:hover:bg-night-border flex items-center justify-center text-ink-muted dark:text-parchment-muted transition-colors cursor-pointer"
          >
            <Delete className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => pushDigit('0')}
            className="h-14 rounded-2xl bg-paper-elevated dark:bg-night-elevated border border-paper-border dark:border-night-border hover:bg-paper-soft dark:hover:bg-night-soft active:scale-95 font-mono text-lg font-medium tabular-nums transition-transform cursor-pointer"
          >
            0
          </button>
          <button
            type="button"
            disabled={digits.length < 4}
            onClick={() => attemptUnlock(digits)}
            className="h-14 rounded-2xl bg-pine hover:bg-pine-hover dark:bg-sage dark:hover:bg-sage-hover text-white dark:text-night disabled:opacity-40 text-xs font-semibold transition-colors cursor-pointer"
          >
            {t.lock.unlock}
          </button>
        </div>

        {/* Recovery Reset */}
        <div className="mt-8 pt-5 border-t border-paper-border dark:border-night-border w-full">
          {!confirmingReset ? (
            <button
              type="button"
              onClick={() => setConfirmingReset(true)}
              className="text-xs text-ink-muted dark:text-parchment-muted hover:text-ink dark:hover:text-parchment underline underline-offset-4 cursor-pointer"
            >
              {t.lock.resetPinLink}
            </button>
          ) : (
            <div className="space-y-2.5">
              <p className="text-[11px] leading-relaxed text-ink-muted dark:text-parchment-muted">
                {t.lock.forgotHint}
              </p>
              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmingReset(false)}
                  className="px-3 py-1.5 rounded-lg text-xs text-ink-muted dark:text-parchment-muted bg-paper-soft dark:bg-night-soft cursor-pointer"
                >
                  {t.lock.cancelReset}
                </button>
                <button
                  type="button"
                  onClick={onResetPin}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium text-white bg-red-600 hover:bg-red-700 cursor-pointer"
                >
                  {t.lock.confirmReset}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
