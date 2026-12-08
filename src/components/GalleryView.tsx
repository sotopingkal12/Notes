import React, { useMemo } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import type { JournalEntry, Language, MediaAsset } from '../types';
import { formatMonthYear, formatShortDate, getT } from '../lib/i18n';
import { PhotoFrame } from './PhotoFrame';
import type { LightboxItem } from './Lightbox';

interface GalleryViewProps {
  entries: JournalEntry[];
  mediaMap: Record<string, MediaAsset>;
  lang: Language;
  onOpenLightbox: (items: LightboxItem[], startIndex: number) => void;
}

export const GalleryView: React.FC<GalleryViewProps> = ({
  entries,
  mediaMap,
  lang,
  onOpenLightbox,
}) => {
  const t = getT(lang);

  const { flatItems, groups } = useMemo(() => {
    const flat: LightboxItem[] = [];
    const groupMap = new Map<
      string,
      { key: string; label: string; items: { item: LightboxItem; flatIndex: number }[] }
    >();
    const orderedGroups: {
      key: string;
      label: string;
      items: { item: LightboxItem; flatIndex: number }[];
    }[] = [];

    for (const entry of entries) {
      for (const pid of entry.photoIds) {
        const asset = mediaMap[pid];
        if (!asset) continue;
        const item: LightboxItem = {
          photoId: pid,
          src: asset.dataUrl,
          entryId: entry.id,
          entryTitle: entry.title || t.timeline.untitled,
          entryDate: entry.entryDate,
          caption: asset.caption,
        };
        const flatIndex = flat.length;
        flat.push(item);

        const d = new Date(entry.entryDate);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        let grp = groupMap.get(key);
        if (!grp) {
          grp = { key, label: formatMonthYear(entry.entryDate, lang), items: [] };
          groupMap.set(key, grp);
          orderedGroups.push(grp);
        }
        grp.items.push({ item, flatIndex });
      }
    }

    return { flatItems: flat, groups: orderedGroups };
  }, [entries, mediaMap, lang, t.timeline.untitled]);

  return (
    <div className="flex-1 overflow-y-auto px-5 sm:px-10 py-8 pb-28 lg:pb-12 bg-paper dark:bg-night">
      <div className="mx-auto max-w-6xl">
        <header className="pb-6 mb-8 border-b border-paper-border dark:border-night-border">
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-ink dark:text-parchment">
            {t.gallery.title}
          </h1>
          <p className="mt-1.5 text-sm text-ink-muted dark:text-parchment-muted font-mono tabular-nums">
            {t.gallery.subtitle(flatItems.length)}
          </p>
        </header>

        {flatItems.length === 0 ? (
          <div className="py-20 text-center space-y-3 max-w-sm mx-auto">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-paper-soft dark:bg-night-soft text-ink-muted dark:text-parchment-muted">
              <ImageIcon className="h-5 w-5" />
            </div>
            <h2 className="font-serif text-xl font-medium text-ink dark:text-parchment">
              {t.gallery.emptyTitle}
            </h2>
            <p className="text-sm text-ink-muted dark:text-parchment-muted leading-relaxed">
              {t.gallery.emptyBody}
            </p>
          </div>
        ) : (
          <div className="space-y-10">
            {groups.map((group) => (
              <section key={group.key}>
                <h2 className="font-serif text-lg font-medium text-ink dark:text-parchment mb-4">
                  {group.label}
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3.5">
                  {group.items.map(({ item, flatIndex }) => (
                    <button
                      key={`${item.entryId}-${item.photoId}`}
                      type="button"
                      onClick={() => onOpenLightbox(flatItems, flatIndex)}
                      className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-paper-border dark:border-night-border bg-paper-soft dark:bg-night-soft text-left cursor-pointer"
                    >
                      <PhotoFrame
                        src={item.src}
                        alt={item.caption || item.entryTitle}
                        className="h-full w-full"
                      />
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-3 pt-8 opacity-95 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-visible:opacity-100 transition-opacity duration-200">
                        <p className="text-xs font-medium text-white truncate">
                          {item.entryTitle}
                        </p>
                        <p className="mt-0.5 font-mono text-[10.5px] tabular-nums text-white/80">
                          {formatShortDate(item.entryDate, lang)}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
