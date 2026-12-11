import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Calendar,
  Clock,
  Hash,
  Images,
  Lock,
  Moon,
  PenLine,
  RefreshCw,
  SlidersHorizontal,
  Sun,
} from 'lucide-react';
import type {
  FilterState,
  GitHubSyncConfig,
  JournalEntry,
  Language,
  MediaAsset,
  NavView,
  PinConfig,
  ThemeMode,
  ToastMessage,
} from './types';
import {
  getAllEntries,
  getAllMedia,
  saveEntriesBulk,
  saveEntry,
  saveMediaBulk,
  seedStarterEntriesIfNeeded,
} from './lib/db';
import {
  buildBackupJson,
  buildMarkdownExport,
  syncWithGitHub,
  triggerFileDownload,
} from './lib/githubSync';
import { getT } from './lib/i18n';
import { TimelineList } from './components/TimelineList';
import { EntryReader } from './components/EntryReader';
import { EntryEditor } from './components/EntryEditor';
import { CalendarView } from './components/CalendarView';
import { GalleryView } from './components/GalleryView';
import { OnThisDayView } from './components/OnThisDayView';
import { SettingsView } from './components/SettingsView';
import { PinLockScreen } from './components/PinLockScreen';
import { Lightbox, type LightboxItem } from './components/Lightbox';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';

const LS_LANG = 'lembar_lang';
const LS_THEME = 'lembar_theme';
const LS_PIN = 'lembar_pin_v1';
const LS_GH = 'lembar_github_v1';

const DEFAULT_PIN: PinConfig = {
  enabled: false,
  hash: '',
  salt: '',
  autoLockMinutes: 5,
};

const DEFAULT_GH: GitHubSyncConfig = {
  owner: '',
  repo: '',
  branch: 'main',
  folder: 'journal-data',
  token: '',
};

const DEFAULT_FILTERS: FilterState = {
  search: '',
  mood: 'all',
  tag: null,
  favoritesOnly: false,
  withPhotosOnly: false,
};

function safeGetStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSetStorage(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota or private mode restrictions
  }
}

function readJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = safeGetStorage(key);
    if (!raw) return fallback;
    return { ...fallback, ...JSON.parse(raw) };
  } catch {
    return fallback;
  }
}

export default function App() {
  const [lang, setLang] = useState<Language>(() => {
    const saved = safeGetStorage(LS_LANG);
    return saved === 'en' ? 'en' : 'id';
  });

  const [theme, setTheme] = useState<ThemeMode>(() => {
    const saved = safeGetStorage(LS_THEME);
    if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
    return 'system';
  });

  const [pinConfig, setPinConfig] = useState<PinConfig>(() =>
    readJsonStorage(LS_PIN, DEFAULT_PIN)
  );
  const [isLocked, setIsLocked] = useState<boolean>(() => {
    const cfg = readJsonStorage(LS_PIN, DEFAULT_PIN);
    return Boolean(cfg.enabled && cfg.hash);
  });

  const [githubConfig, setGithubConfig] = useState<GitHubSyncConfig>(() =>
    readJsonStorage(LS_GH, DEFAULT_GH)
  );

  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [mediaMap, setMediaMap] = useState<Record<string, MediaAsset>>({});
  const [loading, setLoading] = useState(true);

  const [view, setView] = useState<NavView>('timeline');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mobileReaderOpen, setMobileReaderOpen] = useState(false);

  const [editorState, setEditorState] = useState<{
    open: boolean;
    entry: JournalEntry | null;
    defaultDateIso?: string;
  }>({ open: false, entry: null });

  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [lightbox, setLightbox] = useState<{
    items: LightboxItem[];
    index: number;
  } | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimer = useRef<number | null>(null);

  const t = getT(lang);

  const showToast = useCallback(
    (text: string, tone: ToastMessage['tone'] = 'default') => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
      setToast({ id: String(Date.now()), text, tone });
      toastTimer.current = window.setTimeout(() => setToast(null), 3200);
    },
    []
  );

  // Sync theme class with documentElement
  useEffect(() => {
    safeSetStorage(LS_THEME, theme);
    const mq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-color-scheme: dark)')
        : null;
    const apply = () => {
      const prefersDark = Boolean(mq?.matches);
      const shouldDark = theme === 'dark' || (theme === 'system' && prefersDark);
      document.documentElement.classList.toggle('dark', shouldDark);
    };
    apply();
    if (mq?.addEventListener) {
      mq.addEventListener('change', apply);
      return () => mq.removeEventListener('change', apply);
    }
    if (mq?.addListener) {
      mq.addListener(apply);
      return () => mq.removeListener(apply);
    }
    return undefined;
  }, [theme]);

  // Persist language
  useEffect(() => {
    safeSetStorage(LS_LANG, lang);
    document.documentElement.lang = lang;
  }, [lang]);

  // Auto-lock idle timer
  useEffect(() => {
    if (!pinConfig.enabled || pinConfig.autoLockMinutes <= 0 || isLocked) return;
    let timer = window.setTimeout(
      () => setIsLocked(true),
      pinConfig.autoLockMinutes * 60_000
    );
    const reset = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(
        () => setIsLocked(true),
        pinConfig.autoLockMinutes * 60_000
      );
    };
    window.addEventListener('pointerdown', reset, { passive: true });
    window.addEventListener('keydown', reset, { passive: true });
    window.addEventListener('touchstart', reset, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('pointerdown', reset);
      window.removeEventListener('keydown', reset);
      window.removeEventListener('touchstart', reset);
    };
  }, [pinConfig.enabled, pinConfig.autoLockMinutes, isLocked]);

  // Initial load from IndexedDB (+ starter entries on very first open)
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await seedStarterEntriesIfNeeded();
        const [loadedEntries, loadedMedia] = await Promise.all([
          getAllEntries(),
          getAllMedia(),
        ]);
        if (!active) return;
        const map: Record<string, MediaAsset> = {};
        for (const m of loadedMedia) map[m.id] = m;
        setEntries(loadedEntries);
        setMediaMap(map);
        const firstActive = loadedEntries.find((e) => !e.deletedAt);
        if (firstActive) setSelectedId(firstActive.id);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const activeEntries = useMemo(
    () =>
      entries
        .filter((e) => !e.deletedAt)
        .sort(
          (a, b) =>
            new Date(b.entryDate).getTime() - new Date(a.entryDate).getTime()
        ),
    [entries]
  );

  const filteredEntries = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return activeEntries.filter((e) => {
      if (filters.favoritesOnly && !e.isFavorite) return false;
      if (filters.withPhotosOnly && e.photoIds.length === 0) return false;
      if (filters.mood !== 'all' && e.mood !== filters.mood) return false;
      if (filters.tag && !e.tags.includes(filters.tag)) return false;
      if (q) {
        const hay = [
          e.title,
          e.content,
          e.location?.name || '',
          ...e.tags,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [activeEntries, filters]);

  const allTagsWithCount = useMemo(() => {
    const counts = new Map<string, number>();
    for (const e of activeEntries) {
      for (const tag of e.tags) {
        counts.set(tag, (counts.get(tag) || 0) + 1);
      }
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [activeEntries]);

  const totalPhotosCount = useMemo(() => {
    let count = 0;
    for (const e of activeEntries) {
      for (const pid of e.photoIds) {
        if (mediaMap[pid]) count++;
      }
    }
    return count;
  }, [activeEntries, mediaMap]);

  const selectedEntry = useMemo(
    () => activeEntries.find((e) => e.id === selectedId) || null,
    [activeEntries, selectedId]
  );

  // Handlers
  const handleSaveEntry = async (entry: JournalEntry, addedMedia: MediaAsset[]) => {
    if (addedMedia.length > 0) {
      await saveMediaBulk(addedMedia);
      setMediaMap((prev) => {
        const next = { ...prev };
        for (const a of addedMedia) next[a.id] = a;
        return next;
      });
    }
    await saveEntry(entry);
    setEntries((prev) => {
      const exists = prev.some((e) => e.id === entry.id);
      const next = exists
        ? prev.map((e) => (e.id === entry.id ? entry : e))
        : [entry, ...prev];
      return next.sort(
        (a, b) => new Date(b.entryDate).getTime() - new Date(a.entryDate).getTime()
      );
    });
    setSelectedId(entry.id);
    setEditorState({ open: false, entry: null });
    setView('timeline');
    setMobileReaderOpen(true);
    showToast(t.toast.entrySaved, 'success');
  };

  const handleDeleteEntry = async (entryId: string) => {
    const target = entries.find((e) => e.id === entryId);
    if (!target) return;
    const nowIso = new Date().toISOString();
    const softDeleted: JournalEntry = {
      ...target,
      deletedAt: nowIso,
      updatedAt: nowIso,
    };
    await saveEntry(softDeleted);
    setEntries((prev) => prev.map((e) => (e.id === entryId ? softDeleted : e)));
    const remaining = activeEntries.filter((e) => e.id !== entryId);
    setSelectedId(remaining[0]?.id || null);
    setMobileReaderOpen(false);
    showToast(t.toast.entryDeleted);
  };

  const handleToggleFavorite = async (entryId: string) => {
    const target = entries.find((e) => e.id === entryId);
    if (!target) return;
    const updated: JournalEntry = {
      ...target,
      isFavorite: !target.isFavorite,
      updatedAt: new Date().toISOString(),
    };
    await saveEntry(updated);
    setEntries((prev) => prev.map((e) => (e.id === entryId ? updated : e)));
  };

  const handleToggleTask = async (entryId: string, lineIndex: number) => {
    const target = entries.find((e) => e.id === entryId);
    if (!target) return;
    const lines = target.content.replace(/\r\n/g, '\n').split('\n');
    const line = lines[lineIndex];
    if (!line) return;
    if (/^\s*[-*]\s+\[ \]/.test(line)) {
      lines[lineIndex] = line.replace(/\[ \]/, '[x]');
    } else if (/^\s*[-*]\s+\[[xX]\]/.test(line)) {
      lines[lineIndex] = line.replace(/\[[xX]\]/, '[ ]');
    } else {
      return;
    }
    const updated: JournalEntry = {
      ...target,
      content: lines.join('\n'),
      updatedAt: new Date().toISOString(),
    };
    await saveEntry(updated);
    setEntries((prev) => prev.map((e) => (e.id === entryId ? updated : e)));
  };

  const handleUpdatePinConfig = (next: PinConfig) => {
    setPinConfig(next);
    localStorage.setItem(LS_PIN, JSON.stringify(next));
    if (!next.enabled) {
      setIsLocked(false);
      showToast(t.toast.pinDisabled);
    } else {
      showToast(t.toast.pinEnabled, 'success');
    }
  };

  const handleSaveGithubConfig = (next: GitHubSyncConfig) => {
    setGithubConfig(next);
    localStorage.setItem(LS_GH, JSON.stringify(next));
    showToast(t.toast.configSaved, 'success');
  };

  const handleSyncNow = async (cfg: GitHubSyncConfig) => {
    setSyncing(true);
    try {
      const result = await syncWithGitHub(cfg, entries, mediaMap);
      if (result.downloadedMedia.length > 0) {
        await saveMediaBulk(result.downloadedMedia);
        setMediaMap((prev) => {
          const next = { ...prev };
          for (const m of result.downloadedMedia) next[m.id] = m;
          return next;
        });
      }
      await saveEntriesBulk(result.mergedEntries);
      setEntries(result.mergedEntries);
      const updatedCfg: GitHubSyncConfig = {
        ...cfg,
        lastSyncedAt: result.summary.syncedAt,
      };
      setGithubConfig(updatedCfg);
      localStorage.setItem(LS_GH, JSON.stringify(updatedCfg));
      showToast(
        t.toast.syncDone(
          result.summary.pushedEntries,
          result.summary.pulledEntries
        ),
        'success'
      );
    } finally {
      setSyncing(false);
    }
  };

  const handleExportJson = async () => {
    const json = await buildBackupJson(entries, mediaMap);
    const stamp = new Date().toISOString().slice(0, 10);
    triggerFileDownload(json, `lembar-backup-${stamp}.json`, 'application/json');
    showToast(t.toast.exportDone, 'success');
  };

  const handleExportMarkdown = () => {
    const md = buildMarkdownExport(entries);
    const stamp = new Date().toISOString().slice(0, 10);
    triggerFileDownload(md, `lembar-journal-${stamp}.md`, 'text/markdown');
    showToast(t.toast.exportDone, 'success');
  };

  const handleImportJson = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const importedEntries: JournalEntry[] = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed.entries)
          ? parsed.entries
          : [];
      const importedMedia: MediaAsset[] = Array.isArray(parsed.media)
        ? parsed.media
        : [];
      if (importedEntries.length === 0) {
        showToast(t.toast.importError, 'error');
        return;
      }

      if (importedMedia.length > 0) {
        await saveMediaBulk(importedMedia);
        setMediaMap((prev) => {
          const next = { ...prev };
          for (const m of importedMedia) next[m.id] = m;
          return next;
        });
      }
      await saveEntriesBulk(importedEntries);
      const refreshed = await getAllEntries();
      setEntries(refreshed);
      showToast(t.toast.importDone(importedEntries.length), 'success');
    } catch {
      showToast(t.toast.importError, 'error');
    }
  };

  const openEntryFromAnywhere = (entryId: string) => {
    setSelectedId(entryId);
    setEditorState({ open: false, entry: null });
    setView('timeline');
    setMobileReaderOpen(true);
  };

  const openNewEntry = (defaultDateIso?: string) => {
    setEditorState({ open: true, entry: null, defaultDateIso });
  };

  const toggleQuickTheme = () => {
    const isDarkNow = document.documentElement.classList.contains('dark');
    setTheme(isDarkNow ? 'light' : 'dark');
  };

  const isGhConfigured = Boolean(
    githubConfig.owner && githubConfig.repo && githubConfig.token
  );

  const hideMobileChrome = editorState.open || (view === 'timeline' && mobileReaderOpen);

  if (isLocked && pinConfig.enabled) {
    return (
      <PinLockScreen
        lang={lang}
        pinConfig={pinConfig}
        onUnlock={() => setIsLocked(false)}
        onResetPin={() =>
          handleUpdatePinConfig({
            enabled: false,
            hash: '',
            salt: '',
            autoLockMinutes: 0,
          })
        }
      />
    );
  }

  return (
    <div className="h-dvh w-full flex flex-col lg:flex-row overflow-hidden bg-paper dark:bg-night text-ink dark:text-parchment">
      {/* DESKTOP LEFT NAVIGATION RAIL */}
      <aside className="hidden lg:flex w-[248px] shrink-0 flex-col bg-paper-soft/75 dark:bg-night-soft border-r border-paper-border dark:border-night-border">
        <div className="px-5 pt-6 pb-4 flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              setEditorState({ open: false, entry: null });
              setView('timeline');
            }}
            className="font-serif text-[22px] font-semibold tracking-tight text-ink dark:text-parchment whitespace-nowrap cursor-pointer"
          >
            {t.appName}
          </button>
        </div>

        <div className="px-4 pb-5">
          <button
            type="button"
            onClick={() => openNewEntry()}
            className="w-full inline-flex items-center justify-center gap-2 h-11 rounded-xl bg-pine hover:bg-pine-hover dark:bg-sage dark:hover:bg-sage-hover text-white dark:text-night text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
          >
            <PenLine className="h-4 w-4" />
            <span>{t.nav.newEntry}</span>
          </button>
        </div>

        {/* Primary Nav Links */}
        <nav className="px-3 space-y-1">
          <DesktopNavItem
            active={!editorState.open && view === 'timeline'}
            icon={<BookOpen className="h-4 w-4" />}
            label={t.nav.timeline}
            count={activeEntries.length}
            onClick={() => {
              setEditorState({ open: false, entry: null });
              setView('timeline');
            }}
          />
          <DesktopNavItem
            active={!editorState.open && view === 'calendar'}
            icon={<Calendar className="h-4 w-4" />}
            label={t.nav.calendar}
            onClick={() => {
              setEditorState({ open: false, entry: null });
              setView('calendar');
            }}
          />
          <DesktopNavItem
            active={!editorState.open && view === 'gallery'}
            icon={<Images className="h-4 w-4" />}
            label={t.nav.gallery}
            count={totalPhotosCount > 0 ? totalPhotosCount : undefined}
            onClick={() => {
              setEditorState({ open: false, entry: null });
              setView('gallery');
            }}
          />
          <DesktopNavItem
            active={!editorState.open && view === 'on-this-day'}
            icon={<Clock className="h-4 w-4" />}
            label={t.nav.onThisDay}
            onClick={() => {
              setEditorState({ open: false, entry: null });
              setView('on-this-day');
            }}
          />
          <DesktopNavItem
            active={!editorState.open && view === 'settings'}
            icon={<SlidersHorizontal className="h-4 w-4" />}
            label={t.nav.settings}
            onClick={() => {
              setEditorState({ open: false, entry: null });
              setView('settings');
            }}
          />
        </nav>

        {/* Scrollable Tag Directory */}
        <div className="mt-6 flex-1 min-h-0 overflow-y-auto px-4">
          {allTagsWithCount.length > 0 && (
            <>
              <div className="px-2 pb-2 text-xs font-medium text-ink-muted dark:text-parchment-muted">
                {t.nav.tags}
              </div>
              <div className="space-y-0.5 pb-4">
                {allTagsWithCount.map(([tag, count]) => {
                  const isActive = filters.tag === tag && view === 'timeline';
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => {
                        setEditorState({ open: false, entry: null });
                        setView('timeline');
                        setFilters((prev) => ({
                          ...prev,
                          tag: prev.tag === tag ? null : tag,
                        }));
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-paper-elevated dark:bg-night-elevated text-pine dark:text-sage font-medium'
                          : 'text-ink-muted dark:text-parchment-muted hover:text-ink dark:hover:text-parchment hover:bg-paper-border/35 dark:hover:bg-night-border/45'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5 truncate">
                        <Hash className="h-3 w-3 shrink-0 opacity-70" />
                        <span className="truncate">{tag}</span>
                      </span>
                      <span className="font-mono text-[11px] tabular-nums opacity-75">
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* Compact PWA Install CTA when browser signals installability */}
        <div className="px-3 pb-2 empty:hidden">
          <PWAInstallButton lang={lang} variant="compact" />
        </div>

        {/* Bottom Utility Bar */}
        <div className="p-3 border-t border-paper-border dark:border-night-border flex items-center justify-between gap-1">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={toggleQuickTheme}
              aria-label="Toggle theme"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted dark:text-parchment-muted hover:text-ink dark:hover:text-parchment hover:bg-paper-border/45 dark:hover:bg-night-border/60 transition-colors cursor-pointer"
            >
              <Sun className="h-4 w-4 hidden dark:block" />
              <Moon className="h-4 w-4 block dark:hidden" />
            </button>
            <button
              type="button"
              onClick={() => setLang((l) => (l === 'id' ? 'en' : 'id'))}
              className="h-9 px-2.5 rounded-lg font-mono text-xs font-medium text-ink-muted dark:text-parchment-muted hover:text-ink dark:hover:text-parchment hover:bg-paper-border/45 dark:hover:bg-night-border/60 transition-colors cursor-pointer"
            >
              {lang.toUpperCase()}
            </button>
          </div>

          <div className="flex items-center gap-1">
            {isGhConfigured && (
              <button
                type="button"
                disabled={syncing}
                onClick={() =>
                  handleSyncNow(githubConfig).catch(() =>
                    showToast(t.settings.syncErrors.network, 'error')
                  )
                }
                title={t.settings.syncNow}
                aria-label={t.settings.syncNow}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-pine dark:text-sage hover:bg-pine/10 dark:hover:bg-sage/15 transition-colors cursor-pointer"
              >
                <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
              </button>
            )}
            {pinConfig.enabled && (
              <button
                type="button"
                onClick={() => setIsLocked(true)}
                title={t.nav.lockNow}
                aria-label={t.nav.lockNow}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted dark:text-parchment-muted hover:text-ink dark:hover:text-parchment hover:bg-paper-border/45 dark:hover:bg-night-border/60 transition-colors cursor-pointer"
              >
                <Lock className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* MOBILE COMPACT TOP BAR (48px, stays well within 15% aggregate sticky cap) */}
      {!hideMobileChrome && (
        <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between gap-3 px-4 h-12 bg-paper/92 dark:bg-night/92 backdrop-blur-md border-b border-paper-border dark:border-night-border shrink-0">
          <span className="font-serif text-lg font-semibold tracking-tight text-ink dark:text-parchment whitespace-nowrap">
            {t.appName}
          </span>

          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={() => setView('on-this-day')}
              aria-label={t.nav.onThisDay}
              className={`flex h-11 w-11 items-center justify-center rounded-lg transition-colors cursor-pointer ${
                view === 'on-this-day'
                  ? 'text-pine dark:text-sage'
                  : 'text-ink-muted dark:text-parchment-muted'
              }`}
            >
              <Clock className="h-[18px] w-[18px]" />
            </button>
            <button
              type="button"
              onClick={() => setLang((l) => (l === 'id' ? 'en' : 'id'))}
              aria-label="Switch language"
              className="flex h-11 px-2 items-center justify-center rounded-lg font-mono text-xs font-medium text-ink-muted dark:text-parchment-muted cursor-pointer"
            >
              {lang.toUpperCase()}
            </button>
            <button
              type="button"
              onClick={toggleQuickTheme}
              aria-label="Toggle theme"
              className="flex h-11 w-11 items-center justify-center rounded-lg text-ink-muted dark:text-parchment-muted cursor-pointer"
            >
              <Sun className="h-[18px] w-[18px] hidden dark:block" />
              <Moon className="h-[18px] w-[18px] block dark:hidden" />
            </button>
            {pinConfig.enabled && (
              <button
                type="button"
                onClick={() => setIsLocked(true)}
                aria-label={t.nav.lockNow}
                className="flex h-11 w-11 items-center justify-center rounded-lg text-ink-muted dark:text-parchment-muted cursor-pointer"
              >
                <Lock className="h-[18px] w-[18px]" />
              </button>
            )}
          </div>
        </header>
      )}

      {/* MAIN CONTENT STAGE */}
      <main className="flex-1 flex min-w-0 min-h-0 overflow-hidden">
        {loading ? (
          <div className="flex-1 flex items-center justify-center text-sm text-ink-muted dark:text-parchment-muted">
            <span className="font-serif italic">Lembar...</span>
          </div>
        ) : editorState.open ? (
          <EntryEditor
            initialEntry={editorState.entry}
            defaultDateIso={editorState.defaultDateIso}
            mediaMap={mediaMap}
            lang={lang}
            onSave={handleSaveEntry}
            onCancel={() => setEditorState({ open: false, entry: null })}
          />
        ) : view === 'timeline' ? (
          <>
            <div
              className={`${
                mobileReaderOpen ? 'hidden lg:flex' : 'flex'
              } w-full lg:w-auto min-h-0 flex-col`}
            >
              <TimelineList
                entries={filteredEntries}
                totalActiveCount={activeEntries.length}
                selectedId={selectedId}
                mediaMap={mediaMap}
                lang={lang}
                filters={filters}
                onChangeFilters={setFilters}
                onResetFilters={() => setFilters(DEFAULT_FILTERS)}
                onSelectEntry={(id) => {
                  setSelectedId(id);
                  setMobileReaderOpen(true);
                }}
                onNewEntry={() => openNewEntry()}
              />
            </div>

            <div
              className={`${
                mobileReaderOpen ? 'flex' : 'hidden lg:flex'
              } flex-1 min-w-0 min-h-0`}
            >
              <EntryReader
                entry={selectedEntry}
                mediaMap={mediaMap}
                lang={lang}
                onEdit={(entry) => setEditorState({ open: true, entry })}
                onDelete={handleDeleteEntry}
                onToggleFavorite={handleToggleFavorite}
                onToggleTask={handleToggleTask}
                onSelectTag={(tag) => {
                  setFilters((prev) => ({ ...prev, tag }));
                  setMobileReaderOpen(false);
                }}
                onOpenLightbox={(items, index) => setLightbox({ items, index })}
                onBackMobile={() => setMobileReaderOpen(false)}
                onNewEntry={() => openNewEntry()}
              />
            </div>
          </>
        ) : view === 'calendar' ? (
          <CalendarView
            entries={activeEntries}
            mediaMap={mediaMap}
            lang={lang}
            onOpenEntry={openEntryFromAnywhere}
            onWriteForDate={(dateIso) => openNewEntry(dateIso)}
          />
        ) : view === 'gallery' ? (
          <GalleryView
            entries={activeEntries}
            mediaMap={mediaMap}
            lang={lang}
            onOpenLightbox={(items, index) => setLightbox({ items, index })}
          />
        ) : view === 'on-this-day' ? (
          <OnThisDayView
            entries={activeEntries}
            mediaMap={mediaMap}
            lang={lang}
            onOpenEntry={openEntryFromAnywhere}
          />
        ) : (
          <SettingsView
            lang={lang}
            theme={theme}
            pinConfig={pinConfig}
            githubConfig={githubConfig}
            activeEntryCount={activeEntries.length}
            mediaCount={totalPhotosCount}
            syncing={syncing}
            onChangeLang={setLang}
            onChangeTheme={setTheme}
            onUpdatePinConfig={handleUpdatePinConfig}
            onLockNow={() => setIsLocked(true)}
            onSaveGithubConfig={handleSaveGithubConfig}
            onSyncNow={handleSyncNow}
            onExportJson={handleExportJson}
            onExportMarkdown={handleExportMarkdown}
            onImportJson={handleImportJson}
          />
        )}
      </main>

      {/* MOBILE BOTTOM TAB BAR (56px, thumb-zone primary navigation) */}
      {!hideMobileChrome && (
        <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-paper-elevated/94 dark:bg-night-elevated/94 backdrop-blur-md border-t border-paper-border dark:border-night-border pb-safe">
          <div className="grid grid-cols-5 items-center h-14">
            <MobileTabItem
              active={view === 'timeline'}
              icon={<BookOpen className="h-5 w-5" />}
              label={t.nav.timeline}
              onClick={() => {
                setView('timeline');
                setMobileReaderOpen(false);
              }}
            />
            <MobileTabItem
              active={view === 'calendar'}
              icon={<Calendar className="h-5 w-5" />}
              label={t.nav.calendar}
              onClick={() => setView('calendar')}
            />
            <button
              type="button"
              onClick={() => openNewEntry()}
              aria-label={t.nav.newEntry}
              className="flex flex-col items-center justify-center h-full cursor-pointer"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-pine dark:bg-sage text-white dark:text-night shadow-xs active:scale-95 transition-transform">
                <PenLine className="h-4 w-4" />
              </span>
            </button>
            <MobileTabItem
              active={view === 'gallery'}
              icon={<Images className="h-5 w-5" />}
              label={t.nav.gallery}
              onClick={() => setView('gallery')}
            />
            <MobileTabItem
              active={view === 'settings'}
              icon={<SlidersHorizontal className="h-5 w-5" />}
              label={t.nav.settings}
              onClick={() => setView('settings')}
            />
          </div>
        </nav>
      )}

      {/* FULLSCREEN LIGHTBOX */}
      {lightbox && (
        <Lightbox
          items={lightbox.items}
          index={lightbox.index}
          lang={lang}
          onClose={() => setLightbox(null)}
          onChangeIndex={(index) =>
            setLightbox((prev) => (prev ? { ...prev, index } : null))
          }
          onOpenEntry={openEntryFromAnywhere}
        />
      )}

      {/* OFFLINE CONNECTIVITY NOTICE */}
      <OfflineIndicator lang={lang} />

      {/* QUIET EDITORIAL TOAST */}
      {toast && (
        <div
          role="status"
          className={`fixed z-50 left-1/2 -translate-x-1/2 lg:left-auto lg:translate-x-0 lg:right-6 bottom-20 lg:bottom-6 px-4 py-2.5 rounded-xl text-xs font-medium shadow-lg border transition-all whitespace-nowrap ${
            toast.tone === 'error'
              ? 'bg-red-700 text-white border-red-800'
              : toast.tone === 'success'
                ? 'bg-pine dark:bg-sage text-white dark:text-night border-pine dark:border-sage'
                : 'bg-ink dark:bg-parchment text-paper dark:text-night border-ink dark:border-parchment'
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}

const DesktopNavItem: React.FC<{
  active: boolean;
  icon: React.ReactNode;
  label: string;
  count?: number;
  onClick: () => void;
}> = ({ active, icon, label, count, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className={`w-full flex items-center justify-between gap-2 px-3 h-10 rounded-xl text-sm transition-colors whitespace-nowrap cursor-pointer ${
      active
        ? 'bg-paper-elevated dark:bg-night-elevated text-pine dark:text-sage font-semibold border border-paper-border/80 dark:border-night-border'
        : 'text-ink-muted dark:text-parchment-muted hover:text-ink dark:hover:text-parchment hover:bg-paper-border/35 dark:hover:bg-night-border/45 font-medium'
    }`}
  >
    <span className="flex items-center gap-2.5 min-w-0">
      {icon}
      <span className="truncate">{label}</span>
    </span>
    {count !== undefined && (
      <span className="font-mono text-[11px] tabular-nums opacity-70">
        {count}
      </span>
    )}
  </button>
);

const MobileTabItem: React.FC<{
  active: boolean;
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}> = ({ active, icon, label, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className={`flex flex-col items-center justify-center h-full min-w-[44px] gap-0.5 transition-colors cursor-pointer ${
      active
        ? 'text-pine dark:text-sage'
        : 'text-ink-muted dark:text-parchment-muted'
    }`}
  >
    {icon}
    <span className="text-[10px] font-medium tracking-tight truncate max-w-[68px]">
      {label}
    </span>
  </button>
);
