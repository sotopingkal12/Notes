import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, PenLine } from 'lucide-react';
import type { JournalEntry, Language, MediaAsset } from '../types';
import { formatFullDate, formatTime, getLocale, getT } from '../lib/i18n';
import { PhotoFrame } from './PhotoFrame';

interface CalendarViewProps {
  entries: JournalEntry[];
  mediaMap: Record<string, MediaAsset>;
  lang: Language;
  onOpenEntry: (entryId: string) => void;
  onWriteForDate: (dateIso: string) => void;
}

function dateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

export const CalendarView: React.FC<CalendarViewProps> = ({
  entries,
  mediaMap,
  lang,
  onOpenEntry,
  onWriteForDate,
}) => {
  const t = getT(lang);
  const today = new Date();
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedKey, setSelectedKey] = useState(dateKey(today));

  const entriesByDay = useMemo(() => {
    const map = new Map<string, JournalEntry[]>();
    for (const e of entries) {
      const k = dateKey(new Date(e.entryDate));
      const arr = map.get(k) || [];
      arr.push(e);
      map.set(k, arr);
    }
    return map;
  }, [entries]);

  const monthLabel = useMemo(() => {
    return new Intl.DateTimeFormat(getLocale(lang), {
      month: 'long',
      year: 'numeric',
    }).format(new Date(viewYear, viewMonth, 1));
  }, [viewYear, viewMonth, lang]);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: { date: Date | null; key: string }[] = [];
    for (let i = 0; i < firstDay; i++) {
      cells.push({ date: null, key: `pad-${i}` });
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(viewYear, viewMonth, day);
      cells.push({ date: d, key: dateKey(d) });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const selectedEntries = entriesByDay.get(selectedKey) || [];
  const selectedDateObj = useMemo(() => {
    const [y, m, d] = selectedKey.split('-').map(Number);
    return new Date(y, m - 1, d, 9, 0);
  }, [selectedKey]);

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const goToday = () => {
    const now = new Date();
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
    setSelectedKey(dateKey(now));
  };

  const todayStr = dateKey(today);

  return (
    <div className="flex-1 overflow-y-auto px-5 sm:px-10 py-8 pb-28 lg:pb-12 bg-paper dark:bg-night">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-8 border-b border-paper-border dark:border-night-border">
          <div>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-ink dark:text-parchment">
              {t.calendar.title}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={goToday}
              className="px-3.5 h-10 rounded-lg text-xs font-medium bg-paper-soft dark:bg-night-soft border border-paper-border dark:border-night-border text-ink dark:text-parchment hover:bg-paper-border/50 dark:hover:bg-night-border transition-colors whitespace-nowrap cursor-pointer"
            >
              {t.calendar.today}
            </button>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={prevMonth}
                aria-label="Previous month"
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-paper-border dark:border-night-border bg-paper-elevated dark:bg-night-elevated text-ink dark:text-parchment hover:bg-paper-soft dark:hover:bg-night-soft transition-colors cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={nextMonth}
                aria-label="Next month"
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-paper-border dark:border-night-border bg-paper-elevated dark:bg-night-elevated text-ink dark:text-parchment hover:bg-paper-soft dark:hover:bg-night-soft transition-colors cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Monthly Grid */}
          <div className="lg:col-span-7 rounded-2xl bg-paper-elevated dark:bg-night-elevated border border-paper-border dark:border-night-border p-5 sm:p-6">
            <h2 className="font-serif text-xl font-semibold text-ink dark:text-parchment mb-5">
              {monthLabel}
            </h2>

            <div className="grid grid-cols-7 gap-1 mb-2">
              {t.calendar.weekdays.map((wd) => (
                <div
                  key={wd}
                  className="text-center text-xs font-medium text-ink-muted dark:text-parchment-muted py-2"
                >
                  {wd}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {calendarCells.map((cell) => {
                if (!cell.date) {
                  return <div key={cell.key} className="h-12 sm:h-14" />;
                }
                const dayItems = entriesByDay.get(cell.key) || [];
                const isSelected = cell.key === selectedKey;
                const isToday = cell.key === todayStr;

                return (
                  <button
                    key={cell.key}
                    type="button"
                    onClick={() => setSelectedKey(cell.key)}
                    className={`relative flex flex-col items-center justify-center h-12 sm:h-14 rounded-xl transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-pine dark:bg-sage text-white dark:text-night font-semibold'
                        : isToday
                          ? 'bg-paper-soft dark:bg-night-soft text-pine dark:text-sage font-semibold border border-pine/30 dark:border-sage/30'
                          : 'hover:bg-paper-soft dark:hover:bg-night-soft text-ink dark:text-parchment'
                    }`}
                  >
                    <span className="font-mono text-sm tabular-nums">
                      {cell.date.getDate()}
                    </span>
                    {dayItems.length > 0 && (
                      <span
                        className={`mt-1 h-1 w-4 rounded-full ${
                          isSelected
                            ? 'bg-white/85 dark:bg-night/80'
                            : 'bg-pine dark:bg-sage'
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Date Panel */}
          <div className="lg:col-span-5 space-y-5">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-paper-border dark:border-night-border">
              <div>
                <p className="font-serif text-xl font-semibold text-ink dark:text-parchment">
                  {formatFullDate(selectedDateObj.toISOString(), lang)}
                </p>
                <p className="mt-1 text-xs text-ink-muted dark:text-parchment-muted font-mono tabular-nums">
                  {selectedEntries.length > 0
                    ? t.calendar.entriesOnDay(selectedEntries.length)
                    : t.calendar.noEntriesForDay}
                </p>
              </div>
            </div>

            <div className="space-y-3">
              {selectedEntries.map((entry) => {
                const thumb = entry.photoIds[0] ? mediaMap[entry.photoIds[0]] : undefined;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => onOpenEntry(entry.id)}
                    className="w-full text-left rounded-xl bg-paper-elevated dark:bg-night-elevated border border-paper-border dark:border-night-border hover:border-pine/50 dark:hover:border-sage/50 p-4 flex items-start gap-3.5 transition-colors cursor-pointer"
                  >
                    <div className="flex-1 min-w-0">
                      <h3 className="font-serif text-base font-semibold text-ink dark:text-parchment truncate">
                        {entry.title || t.timeline.untitled}
                      </h3>
                      <p className="mt-1 text-xs text-ink-muted dark:text-parchment-muted line-clamp-2">
                        {entry.content.replace(/[#>*_`]/g, '').trim()}
                      </p>
                      <div className="mt-2 flex items-center gap-1.5 text-[11px] text-ink-muted dark:text-parchment-muted font-mono tabular-nums">
                        <span>{formatTime(entry.entryDate, lang)}</span>
                        {entry.mood && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-sans">{t.moods[entry.mood]}</span>
                          </>
                        )}
                      </div>
                    </div>
                    {thumb && (
                      <PhotoFrame
                        src={thumb.dataUrl}
                        alt={entry.title}
                        className="h-14 w-14 rounded-lg shrink-0"
                      />
                    )}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => onWriteForDate(selectedDateObj.toISOString())}
                className="w-full inline-flex items-center justify-center gap-2 h-11 rounded-xl bg-pine hover:bg-pine-hover dark:bg-sage dark:hover:bg-sage-hover text-white dark:text-night text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
              >
                <PenLine className="h-4 w-4" />
                <span>{t.calendar.writeForDate}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
