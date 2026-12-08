import React, { useMemo } from 'react';
import { Heart, Image as ImageIcon, Search, X } from 'lucide-react';
import type { FilterState, JournalEntry, Language, MediaAsset, MoodType } from '../types';
import {
  MOOD_LIST,
  formatDayNumber,
  formatMonthYear,
  formatTime,
  formatWeekdayShort,
  getT,
} from '../lib/i18n';
import { PhotoFrame } from './PhotoFrame';

interface TimelineListProps {
  entries: JournalEntry[];
  totalActiveCount: number;
  selectedId: string | null;
  mediaMap: Record<string, MediaAsset>;
  lang: Language;
  filters: FilterState;
  onChangeFilters: (next: FilterState) => void;
  onResetFilters: () => void;
  onSelectEntry: (id: string) => void;
  onNewEntry: () => void;
}

function stripMarkdown(md: string): string {
  return md
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^>\s?/gm, '')
    .replace(/^\s*[-*•]\s+(\[[ xX]\]\s+)?/gm, '')
    .replace(/^\s*\d+\.\s+/gm, '')
    .replace(/(\*\*|__|\*|_|~~|`)/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

export const TimelineList: React.FC<TimelineListProps> = ({
  entries,
  totalActiveCount,
  selectedId,
  mediaMap,
  lang,
  filters,
  onChangeFilters,
  onResetFilters,
  onSelectEntry,
  onNewEntry,
}) => {
  const t = getT(lang);

  const hasActiveFilters =
    Boolean(filters.search.trim()) ||
    filters.mood !== 'all' ||
    Boolean(filters.tag) ||
    filters.favoritesOnly ||
    filters.withPhotosOnly;

  const grouped = useMemo(() => {
    const groups: { key: string; label: string; items: JournalEntry[] }[] = [];
    const map = new Map<string, { key: string; label: string; items: JournalEntry[] }>();
    for (const entry of entries) {
      const d = new Date(entry.entryDate);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      let group = map.get(key);
      if (!group) {
        group = { key, label: formatMonthYear(entry.entryDate, lang), items: [] };
        map.set(key, group);
        groups.push(group);
      }
      group.items.push(entry);
    }
    return groups;
  }, [entries, lang]);

  return (
    <section className="flex flex-col h-full min-h-0 bg-paper dark:bg-night lg:w-[350px] xl:w-[380px] lg:border-r border-paper-border dark:border-night-border shrink-0">
      {/* Search & Filter Controls */}
      <div className="p-4 space-y-3 border-b border-paper-border dark:border-night-border shrink-0">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-muted dark:text-parchment-muted" />
          <input
            type="search"
            value={filters.search}
            onChange={(e) =>
              onChangeFilters({ ...filters, search: e.target.value })
            }
            placeholder={t.timeline.searchPlaceholder}
            className="w-full h-10 pl-9 pr-8 rounded-xl bg-paper-soft dark:bg-night-soft border border-paper-border dark:border-night-border text-sm text-ink dark:text-parchment placeholder:text-ink-muted/70 dark:placeholder:text-parchment-muted/65 focus:outline-none focus:border-pine dark:focus:border-sage transition-colors"
          />
          {filters.search && (
            <button
              type="button"
              onClick={() => onChangeFilters({ ...filters, search: '' })}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-md text-ink-muted hover:text-ink dark:hover:text-parchment cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Interactive Filter Segmented Bar */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() =>
              onChangeFilters({
                ...filters,
                favoritesOnly: !filters.favoritesOnly,
              })
            }
            className={`inline-flex items-center gap-1.5 px-2.5 h-8 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              filters.favoritesOnly
                ? 'bg-pine dark:bg-sage text-white dark:text-night'
                : 'bg-paper-soft dark:bg-night-soft text-ink-muted dark:text-parchment-muted hover:text-ink dark:hover:text-parchment'
            }`}
          >
            <Heart className="h-3.5 w-3.5" />
            <span>{t.timeline.filterFavorites}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              onChangeFilters({
                ...filters,
                withPhotosOnly: !filters.withPhotosOnly,
              })
            }
            className={`inline-flex items-center gap-1.5 px-2.5 h-8 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              filters.withPhotosOnly
                ? 'bg-pine dark:bg-sage text-white dark:text-night'
                : 'bg-paper-soft dark:bg-night-soft text-ink-muted dark:text-parchment-muted hover:text-ink dark:hover:text-parchment'
            }`}
          >
            <ImageIcon className="h-3.5 w-3.5" />
            <span>{t.timeline.filterPhotos}</span>
          </button>

          <select
            aria-label={t.timeline.filterMood}
            value={filters.mood}
            onChange={(e) =>
              onChangeFilters({
                ...filters,
                mood: e.target.value as MoodType | 'all',
              })
            }
            className={`h-8 px-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              filters.mood !== 'all'
                ? 'bg-pine dark:bg-sage text-white dark:text-night'
                : 'bg-paper-soft dark:bg-night-soft text-ink-muted dark:text-parchment-muted'
            }`}
          >
            <option value="all">{t.timeline.filterMood}: {t.timeline.filterAll}</option>
            {MOOD_LIST.map((m) => (
              <option key={m} value={m} className="bg-paper dark:bg-night text-ink dark:text-parchment">
                {t.moods[m]}
              </option>
            ))}
          </select>
        </div>

        {/* Active Tag + Entry Count Summary */}
        <div className="flex items-center justify-between gap-2 text-xs text-ink-muted dark:text-parchment-muted">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-mono tabular-nums whitespace-nowrap">
              {t.timeline.entriesCount(entries.length)}
            </span>
            {filters.tag && (
              <>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => onChangeFilters({ ...filters, tag: null })}
                  className="inline-flex items-center gap-1 text-pine dark:text-sage font-medium truncate cursor-pointer"
                >
                  <span>#{filters.tag}</span>
                  <X className="h-3 w-3 shrink-0" />
                </button>
              </>
            )}
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="text-pine dark:text-sage hover:underline font-medium whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.timeline.resetFilters}
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Chronological Feed */}
      <div className="flex-1 overflow-y-auto pb-24 lg:pb-8">
        {entries.length === 0 ? (
          <div className="px-6 py-16 text-center space-y-2.5">
            <p className="font-serif text-lg font-medium text-ink dark:text-parchment">
              {totalActiveCount === 0
                ? t.timeline.emptyTitle
                : t.timeline.emptyFilterTitle}
            </p>
            <p className="text-xs leading-relaxed text-ink-muted dark:text-parchment-muted max-w-[28ch] mx-auto">
              {totalActiveCount === 0
                ? t.timeline.emptyBody
                : t.timeline.emptyFilterBody}
            </p>
            <div className="pt-2">
              {totalActiveCount === 0 ? (
                <button
                  type="button"
                  onClick={onNewEntry}
                  className="px-4 py-2 rounded-lg bg-pine dark:bg-sage text-white dark:text-night text-xs font-medium cursor-pointer"
                >
                  {t.nav.newEntry}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="px-4 py-2 rounded-lg bg-paper-soft dark:bg-night-soft text-ink dark:text-parchment text-xs font-medium cursor-pointer"
                >
                  {t.timeline.resetFilters}
                </button>
              )}
            </div>
          </div>
        ) : (
          grouped.map((group) => (
            <div key={group.key}>
              <div className="sticky top-0 z-10 px-4 py-2 bg-paper/92 dark:bg-night/92 backdrop-blur-sm border-b border-paper-border/80 dark:border-night-border/80">
                <h2 className="font-serif text-xs font-semibold text-ink-muted dark:text-parchment-muted tracking-wide">
                  {group.label}
                </h2>
              </div>

              <div className="divide-y divide-paper-border/75 dark:divide-night-border/75">
                {group.items.map((entry) => {
                  const isSelected = entry.id === selectedId;
                  const firstPhoto = entry.photoIds[0]
                    ? mediaMap[entry.photoIds[0]]
                    : undefined;
                  const snippet = stripMarkdown(entry.content);

                  const meta: string[] = [formatTime(entry.entryDate, lang)];
                  if (entry.mood) meta.push(t.moods[entry.mood]);
                  if (entry.location?.name) meta.push(entry.location.name);

                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => onSelectEntry(entry.id)}
                      className={`w-full text-left px-4 py-4 flex items-start gap-3.5 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-paper-elevated dark:bg-night-elevated'
                          : 'hover:bg-paper-soft/75 dark:hover:bg-night-soft/70'
                      }`}
                    >
                      {/* Editorial Date Column */}
                      <div className="w-10 shrink-0 pt-0.5 text-center">
                        <div
                          className={`font-mono text-lg font-medium leading-none tabular-nums ${
                            isSelected
                              ? 'text-pine dark:text-sage'
                              : 'text-ink dark:text-parchment'
                          }`}
                        >
                          {formatDayNumber(entry.entryDate)}
                        </div>
                        <div className="mt-1 text-[11px] text-ink-muted dark:text-parchment-muted">
                          {formatWeekdayShort(entry.entryDate, lang)}
                        </div>
                      </div>

                      {/* Entry Preview */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h3 className="font-serif text-[15px] font-semibold leading-snug text-ink dark:text-parchment truncate">
                            {entry.title || t.timeline.untitled}
                          </h3>
                          {entry.isFavorite && (
                            <Heart
                              className="h-3.5 w-3.5 shrink-0 text-pine dark:text-sage"
                              fill="currentColor"
                            />
                          )}
                        </div>

                        {snippet && (
                          <p className="mt-1 text-[13px] leading-relaxed text-ink-muted dark:text-parchment-muted line-clamp-2">
                            {snippet}
                          </p>
                        )}

                        <div className="mt-2 flex items-center gap-1.5 text-[11.5px] text-ink-muted/90 dark:text-parchment-muted/85 truncate">
                          {meta.map((m, idx) => (
                            <React.Fragment key={idx}>
                              {idx > 0 && <span aria-hidden="true">·</span>}
                              <span
                                className={
                                  idx === 0
                                    ? 'font-mono tabular-nums shrink-0'
                                    : 'truncate'
                                }
                              >
                                {m}
                              </span>
                            </React.Fragment>
                          ))}
                        </div>
                      </div>

                      {/* Optional Square Thumbnail */}
                      {firstPhoto && (
                        <PhotoFrame
                          src={firstPhoto.dataUrl}
                          alt={entry.title || t.timeline.untitled}
                          className="h-14 w-14 rounded-lg border border-paper-border dark:border-night-border shrink-0 mt-0.5"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
};
