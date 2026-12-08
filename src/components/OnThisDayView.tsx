import React, { useMemo } from 'react';
import { Clock, Heart } from 'lucide-react';
import type { JournalEntry, Language, MediaAsset } from '../types';
import { formatFullDate, getT } from '../lib/i18n';
import { PhotoFrame } from './PhotoFrame';

interface OnThisDayViewProps {
  entries: JournalEntry[];
  mediaMap: Record<string, MediaAsset>;
  lang: Language;
  onOpenEntry: (entryId: string) => void;
}

export const OnThisDayView: React.FC<OnThisDayViewProps> = ({
  entries,
  mediaMap,
  lang,
  onOpenEntry,
}) => {
  const t = getT(lang);
  const now = new Date();
  const todayMonth = now.getMonth();
  const todayDate = now.getDate();
  const currentYear = now.getFullYear();

  const anniversaryEntries = useMemo(() => {
    return entries
      .filter((e) => {
        const d = new Date(e.entryDate);
        return (
          d.getMonth() === todayMonth &&
          d.getDate() === todayDate &&
          d.getFullYear() < currentYear
        );
      })
      .sort((a, b) => new Date(b.entryDate).getTime() - new Date(a.entryDate).getTime());
  }, [entries, todayMonth, todayDate, currentYear]);

  const highlightEntries = useMemo(() => {
    const annIds = new Set(anniversaryEntries.map((e) => e.id));
    const favs = entries.filter((e) => !annIds.has(e.id) && e.isFavorite);
    const others = entries.filter((e) => !annIds.has(e.id) && !e.isFavorite);
    return [...favs, ...others].slice(0, 4);
  }, [entries, anniversaryEntries]);

  return (
    <div className="flex-1 overflow-y-auto px-5 sm:px-10 py-8 pb-28 lg:pb-12 bg-paper dark:bg-night">
      <div className="mx-auto max-w-4xl">
        <header className="pb-6 mb-8 border-b border-paper-border dark:border-night-border">
          <p className="font-mono text-xs tabular-nums text-pine dark:text-sage mb-1.5">
            {formatFullDate(now.toISOString(), lang)}
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-ink dark:text-parchment">
            {t.onThisDay.title}
          </h1>
          <p className="mt-1.5 text-sm text-ink-muted dark:text-parchment-muted">
            {t.onThisDay.subtitle}
          </p>
        </header>

        {anniversaryEntries.length === 0 ? (
          <div className="rounded-2xl bg-paper-elevated dark:bg-night-elevated border border-paper-border dark:border-night-border p-8 text-center space-y-2.5">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-paper-soft dark:bg-night-soft text-ink-muted dark:text-parchment-muted">
              <Clock className="h-5 w-5" />
            </div>
            <h2 className="font-serif text-lg font-medium text-ink dark:text-parchment">
              {t.onThisDay.emptyTitle}
            </h2>
            <p className="text-sm text-ink-muted dark:text-parchment-muted max-w-md mx-auto">
              {t.onThisDay.emptyBody}
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {anniversaryEntries.map((entry) => {
              const years = currentYear - new Date(entry.entryDate).getFullYear();
              const cover = entry.photoIds[0] ? mediaMap[entry.photoIds[0]] : undefined;
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => onOpenEntry(entry.id)}
                  className="group w-full text-left rounded-2xl bg-paper-elevated dark:bg-night-elevated border border-paper-border dark:border-night-border hover:border-pine/50 dark:hover:border-sage/50 overflow-hidden transition-colors cursor-pointer"
                >
                  <div className="grid grid-cols-1 md:grid-cols-12 items-stretch">
                    {cover && (
                      <div className="md:col-span-5 aspect-[4/3] md:aspect-auto">
                        <PhotoFrame
                          src={cover.dataUrl}
                          alt={entry.title}
                          className="h-full w-full"
                        />
                      </div>
                    )}
                    <div
                      className={`${
                        cover ? 'md:col-span-7' : 'md:col-span-12'
                      } p-6 sm:p-7 flex flex-col justify-between gap-4`}
                    >
                      <div>
                        <p className="font-mono text-xs tabular-nums text-pine dark:text-sage">
                          {t.onThisDay.yearsAgo(years)} · {formatFullDate(entry.entryDate, lang)}
                        </p>
                        <h2 className="mt-2 font-serif text-2xl font-semibold text-ink dark:text-parchment group-hover:text-pine dark:group-hover:text-sage transition-colors">
                          {entry.title || t.timeline.untitled}
                        </h2>
                        <p className="mt-3 text-sm leading-relaxed text-ink-muted dark:text-parchment-muted line-clamp-4">
                          {entry.content.replace(/[#>*_`]/g, '').trim()}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-ink-muted dark:text-parchment-muted">
                        {entry.mood && <span>{t.moods[entry.mood]}</span>}
                        {entry.mood && entry.location?.name && (
                          <span aria-hidden="true">·</span>
                        )}
                        {entry.location?.name && <span>{entry.location.name}</span>}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Recent Highlights Archive */}
        {highlightEntries.length > 0 && (
          <section className="mt-12 pt-8 border-t border-paper-border dark:border-night-border">
            <div className="mb-5">
              <h2 className="font-serif text-xl font-semibold text-ink dark:text-parchment">
                {t.onThisDay.recentSection}
              </h2>
              <p className="mt-1 text-xs text-ink-muted dark:text-parchment-muted">
                {t.onThisDay.recentSubtitle}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {highlightEntries.map((entry) => {
                const cover = entry.photoIds[0] ? mediaMap[entry.photoIds[0]] : undefined;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => onOpenEntry(entry.id)}
                    className="group text-left rounded-xl bg-paper-elevated dark:bg-night-elevated border border-paper-border dark:border-night-border hover:border-pine/50 dark:hover:border-sage/50 p-4 flex items-start gap-4 transition-colors cursor-pointer"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="font-mono text-[11px] tabular-nums text-ink-muted dark:text-parchment-muted">
                          {formatFullDate(entry.entryDate, lang)}
                        </p>
                        {entry.isFavorite && (
                          <Heart
                            className="h-3 w-3 text-pine dark:text-sage shrink-0"
                            fill="currentColor"
                          />
                        )}
                      </div>
                      <h3 className="mt-1.5 font-serif text-base font-semibold text-ink dark:text-parchment truncate group-hover:text-pine dark:group-hover:text-sage transition-colors">
                        {entry.title || t.timeline.untitled}
                      </h3>
                      <p className="mt-1 text-xs text-ink-muted dark:text-parchment-muted line-clamp-2">
                        {entry.content.replace(/[#>*_`]/g, '').trim()}
                      </p>
                    </div>
                    {cover && (
                      <PhotoFrame
                        src={cover.dataUrl}
                        alt={entry.title}
                        className="h-16 w-16 rounded-lg shrink-0"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
