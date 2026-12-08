import React, { useEffect } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, X } from 'lucide-react';
import type { Language } from '../types';
import { formatFullDate, getT } from '../lib/i18n';
import { PhotoFrame } from './PhotoFrame';

export interface LightboxItem {
  photoId: string;
  src: string;
  entryId: string;
  entryTitle: string;
  entryDate: string;
  caption?: string;
}

interface LightboxProps {
  items: LightboxItem[];
  index: number;
  lang: Language;
  onClose: () => void;
  onChangeIndex: (index: number) => void;
  onOpenEntry?: (entryId: string) => void;
}

export const Lightbox: React.FC<LightboxProps> = ({
  items,
  index,
  lang,
  onClose,
  onChangeIndex,
  onOpenEntry,
}) => {
  const t = getT(lang);
  const current = items[index];

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && index > 0) onChangeIndex(index - 1);
      if (e.key === 'ArrowRight' && index < items.length - 1) onChangeIndex(index + 1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [index, items.length, onClose, onChangeIndex]);

  if (!current) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex flex-col bg-night/95 backdrop-blur-sm text-parchment"
    >
      <div className="flex items-center justify-between gap-4 px-4 sm:px-6 h-14 border-b border-white/10 shrink-0">
        <div className="min-w-0 flex items-center gap-3 text-xs text-parchment/80">
          <span className="font-mono tabular-nums whitespace-nowrap shrink-0">
            {index + 1} / {items.length}
          </span>
          <span aria-hidden="true">·</span>
          <span className="truncate font-medium text-parchment">
            {current.entryTitle || t.timeline.untitled}
          </span>
          <span className="hidden sm:inline" aria-hidden="true">
            ·
          </span>
          <span className="hidden sm:inline whitespace-nowrap shrink-0 text-parchment/70">
            {formatFullDate(current.entryDate, lang)}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onOpenEntry && (
            <button
              type="button"
              onClick={() => {
                onOpenEntry(current.entryId);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[40px] rounded-lg text-xs font-medium text-parchment bg-white/10 hover:bg-white/15 transition-colors whitespace-nowrap cursor-pointer"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>{t.gallery.openEntry}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label={t.gallery.close}
            className="flex h-11 w-11 items-center justify-center rounded-lg text-parchment/85 hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div className="relative flex-1 flex items-center justify-center p-4 sm:p-10 min-h-0">
        {index > 0 && (
          <button
            type="button"
            onClick={() => onChangeIndex(index - 1)}
            aria-label="Previous photo"
            className="absolute left-3 sm:left-6 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-black/45 hover:bg-black/70 text-white transition-colors cursor-pointer"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        )}

        <div className="max-h-full max-w-5xl w-full h-full flex items-center justify-center">
          <PhotoFrame
            src={current.src}
            alt={current.caption || current.entryTitle}
            className="max-h-full max-w-full rounded-xl shadow-2xl [&_img]:object-contain [&_img]:max-h-[78dvh]"
          />
        </div>

        {index < items.length - 1 && (
          <button
            type="button"
            onClick={() => onChangeIndex(index + 1)}
            aria-label="Next photo"
            className="absolute right-3 sm:right-6 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-black/45 hover:bg-black/70 text-white transition-colors cursor-pointer"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        )}
      </div>

      {current.caption && (
        <div className="px-6 py-3 text-center text-sm text-parchment/80 border-t border-white/10 shrink-0">
          {current.caption}
        </div>
      )}
    </div>
  );
};
