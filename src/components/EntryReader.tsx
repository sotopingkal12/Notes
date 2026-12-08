import React, { useState } from 'react';
import {
  ArrowLeft,
  Edit3,
  Heart,
  MapPin,
  PenLine,
  Trash2,
} from 'lucide-react';
import type { JournalEntry, Language, MediaAsset } from '../types';
import {
  countWords,
  estimateReadMinutes,
  formatFullDate,
  formatTime,
  getT,
} from '../lib/i18n';
import { MarkdownRenderer } from './MarkdownRenderer';
import { PhotoFrame } from './PhotoFrame';
import type { LightboxItem } from './Lightbox';

interface EntryReaderProps {
  entry: JournalEntry | null;
  mediaMap: Record<string, MediaAsset>;
  lang: Language;
  onEdit: (entry: JournalEntry) => void;
  onDelete: (entryId: string) => void;
  onToggleFavorite: (entryId: string) => void;
  onToggleTask: (entryId: string, lineIndex: number) => void;
  onSelectTag: (tag: string) => void;
  onOpenLightbox: (items: LightboxItem[], startIndex: number) => void;
  onBackMobile?: () => void;
  onNewEntry: () => void;
}

export const EntryReader: React.FC<EntryReaderProps> = ({
  entry,
  mediaMap,
  lang,
  onEdit,
  onDelete,
  onToggleFavorite,
  onToggleTask,
  onSelectTag,
  onOpenLightbox,
  onBackMobile,
  onNewEntry,
}) => {
  const t = getT(lang);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  if (!entry) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-8 py-16 text-center bg-paper-elevated dark:bg-night-elevated">
        <div className="max-w-sm space-y-3">
          <h2 className="font-serif text-2xl font-medium text-ink dark:text-parchment">
            {t.reader.selectEntryTitle}
          </h2>
          <p className="text-sm leading-relaxed text-ink-muted dark:text-parchment-muted">
            {t.reader.selectEntryBody}
          </p>
          <div className="pt-3">
            <button
              type="button"
              onClick={onNewEntry}
              className="inline-flex items-center gap-2 rounded-xl bg-pine hover:bg-pine-hover dark:bg-sage dark:hover:bg-sage-hover text-white dark:text-night px-5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
            >
              <PenLine className="h-4 w-4" />
              <span>{t.nav.newEntry}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const photos = entry.photoIds
    .map((id) => mediaMap[id])
    .filter((m): m is MediaAsset => Boolean(m));

  const lightboxItems: LightboxItem[] = photos.map((p) => ({
    photoId: p.id,
    src: p.dataUrl,
    entryId: entry.id,
    entryTitle: entry.title || t.timeline.untitled,
    entryDate: entry.entryDate,
    caption: p.caption,
  }));

  const words = countWords(entry.content);
  const readMins = estimateReadMinutes(entry.content);

  const metaSegments: string[] = [formatTime(entry.entryDate, lang)];
  if (entry.mood) metaSegments.push(t.moods[entry.mood]);
  if (entry.weather) {
    const wLabel = t.weather[entry.weather.condition];
    metaSegments.push(
      entry.weather.tempC !== undefined ? `${wLabel} ${entry.weather.tempC}°C` : wLabel
    );
  }
  metaSegments.push(t.timeline.readTime(readMins));

  return (
    <article className="flex flex-1 flex-col min-w-0 bg-paper-elevated dark:bg-night-elevated">
      {/* Top Action Bar */}
      <div className="sticky top-0 z-20 flex items-center justify-between gap-3 px-4 sm:px-8 h-14 bg-paper-elevated/92 dark:bg-night-elevated/92 backdrop-blur-md border-b border-paper-border dark:border-night-border shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          {onBackMobile && (
            <button
              type="button"
              onClick={onBackMobile}
              className="lg:hidden inline-flex items-center gap-1.5 -ml-2 px-2.5 min-h-[44px] rounded-lg text-sm font-medium text-ink dark:text-parchment hover:bg-paper-soft dark:hover:bg-night-soft transition-colors whitespace-nowrap cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>{t.reader.back}</span>
            </button>
          )}
          <span className="hidden lg:inline font-mono text-xs tabular-nums text-ink-muted dark:text-parchment-muted truncate">
            {formatFullDate(entry.entryDate, lang)}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onToggleFavorite(entry.id)}
            aria-label={entry.isFavorite ? t.reader.unfavorite : t.reader.favorite}
            className={`flex h-10 w-10 items-center justify-center rounded-lg transition-colors cursor-pointer ${
              entry.isFavorite
                ? 'text-pine dark:text-sage bg-pine/10 dark:bg-sage/15'
                : 'text-ink-muted dark:text-parchment-muted hover:bg-paper-soft dark:hover:bg-night-soft hover:text-ink dark:hover:text-parchment'
            }`}
          >
            <Heart
              className="h-4 w-4"
              fill={entry.isFavorite ? 'currentColor' : 'none'}
            />
          </button>

          <button
            type="button"
            onClick={() => onEdit(entry)}
            className="inline-flex items-center gap-1.5 px-3.5 h-10 rounded-lg text-xs font-medium text-ink dark:text-parchment bg-paper-soft dark:bg-night-soft hover:bg-paper-border/70 dark:hover:bg-night-border transition-colors whitespace-nowrap cursor-pointer"
          >
            <Edit3 className="h-3.5 w-3.5" />
            <span>{t.reader.edit}</span>
          </button>

          <button
            type="button"
            onClick={() => setConfirmingDelete(true)}
            aria-label={t.reader.delete}
            className="flex h-10 w-10 items-center justify-center rounded-lg text-ink-muted dark:text-parchment-muted hover:text-red-600 dark:hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Inline Delete Confirmation Banner */}
      {confirmingDelete && (
        <div className="px-4 sm:px-8 py-3.5 bg-red-50/90 dark:bg-red-950/30 border-b border-red-200/80 dark:border-red-900/50 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-medium text-red-900 dark:text-red-200">
              {t.reader.confirmDeleteTitle}
            </p>
            <p className="text-xs text-red-800/80 dark:text-red-300/80 mt-0.5">
              {t.reader.confirmDeleteDesc}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setConfirmingDelete(false)}
              className="px-3.5 py-2 rounded-lg text-xs font-medium text-ink dark:text-parchment bg-paper-elevated dark:bg-night-soft border border-paper-border dark:border-night-border whitespace-nowrap cursor-pointer"
            >
              {t.reader.cancel}
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmingDelete(false);
                onDelete(entry.id);
              }}
              className="px-3.5 py-2 rounded-lg text-xs font-medium text-white bg-red-600 hover:bg-red-700 whitespace-nowrap cursor-pointer"
            >
              {t.reader.confirmDelete}
            </button>
          </div>
        </div>
      )}

      {/* Main Editorial Reading Sheet */}
      <div className="flex-1 overflow-y-auto px-5 sm:px-10 lg:px-14 py-8 sm:py-12 pb-28 lg:pb-16">
        <div className="mx-auto max-w-[70ch]">
          {/* Date + Unboxed Metadata Line */}
          <div className="space-y-2 mb-6">
            <p className="font-mono text-xs tabular-nums text-pine dark:text-sage">
              {formatFullDate(entry.entryDate, lang)}
            </p>

            <h1 className="font-serif text-3xl sm:text-[34px] font-semibold leading-[1.2] tracking-tight text-ink dark:text-parchment">
              {entry.title || t.timeline.untitled}
            </h1>

            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-1 text-[13px] text-ink-muted dark:text-parchment-muted">
              {metaSegments.map((seg, idx) => (
                <React.Fragment key={idx}>
                  {idx > 0 && <span aria-hidden="true">·</span>}
                  <span className={idx === 0 ? 'font-mono tabular-nums' : undefined}>
                    {seg}
                  </span>
                </React.Fragment>
              ))}
              {entry.location?.name && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 shrink-0 opacity-75" />
                    <span>{entry.location.name}</span>
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Photo Attachments */}
          {photos.length > 0 && (
            <div
              className={`my-7 grid gap-3 ${
                photos.length === 1
                  ? 'grid-cols-1'
                  : photos.length === 2
                    ? 'grid-cols-2'
                    : 'grid-cols-2 sm:grid-cols-3'
              }`}
            >
              {photos.map((photo, idx) => (
                <PhotoFrame
                  key={photo.id}
                  src={photo.dataUrl}
                  alt={photo.caption || `${entry.title} (${idx + 1})`}
                  onClick={() => onOpenLightbox(lightboxItems, idx)}
                  className={`rounded-xl border border-paper-border dark:border-night-border ${
                    photos.length === 1 ? 'aspect-[16/10]' : 'aspect-[4/3]'
                  }`}
                />
              ))}
            </div>
          )}

          {/* Markdown Body */}
          <div className="mt-6">
            <MarkdownRenderer
              content={entry.content}
              onToggleTask={(lineIdx) => onToggleTask(entry.id, lineIdx)}
            />
          </div>

          {/* Footer Tags & Word Count (Zero-Pill Typography) */}
          <footer className="mt-12 pt-6 border-t border-paper-border dark:border-night-border flex flex-wrap items-center justify-between gap-4 text-xs text-ink-muted dark:text-parchment-muted">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              {entry.tags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => onSelectTag(tag)}
                  className="hover:text-pine dark:hover:text-sage underline-offset-4 hover:underline transition-colors cursor-pointer"
                >
                  #{tag}
                </button>
              ))}
            </div>
            <div className="font-mono tabular-nums flex items-center gap-2">
              <span>{t.timeline.words(words)}</span>
              {photos.length > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{t.reader.photosCount(photos.length)}</span>
                </>
              )}
            </div>
          </footer>
        </div>
      </div>
    </article>
  );
};
