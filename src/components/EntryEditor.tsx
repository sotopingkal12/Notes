import React, { useEffect, useRef, useState } from 'react';
import {
  Bold,
  CheckSquare,
  Code,
  Heading2,
  ImagePlus,
  Italic,
  List,
  Loader2,
  LocateFixed,
  Minus,
  Quote,
  X,
} from 'lucide-react';
import type {
  JournalEntry,
  Language,
  MediaAsset,
  MoodType,
  WeatherCondition,
} from '../types';
import { MOOD_LIST, WEATHER_LIST, countWords, getT } from '../lib/i18n';
import { compressImageFile, createId } from '../lib/db';
import { detectLocationAndWeather } from '../lib/weather';
import { MarkdownRenderer } from './MarkdownRenderer';
import { PhotoFrame } from './PhotoFrame';

interface EntryEditorProps {
  initialEntry: JournalEntry | null;
  defaultDateIso?: string;
  mediaMap: Record<string, MediaAsset>;
  lang: Language;
  onSave: (entry: JournalEntry, addedMedia: MediaAsset[]) => void;
  onCancel: () => void;
}

function toDatetimeLocalValue(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export const EntryEditor: React.FC<EntryEditorProps> = ({
  initialEntry,
  defaultDateIso,
  mediaMap,
  lang,
  onSave,
  onCancel,
}) => {
  const t = getT(lang);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState(initialEntry?.title || '');
  const [content, setContent] = useState(initialEntry?.content || '');
  const [entryDateLocal, setEntryDateLocal] = useState(() =>
    toDatetimeLocalValue(initialEntry?.entryDate || defaultDateIso || new Date().toISOString())
  );
  const [mood, setMood] = useState<MoodType | ''>(initialEntry?.mood || '');
  const [locationName, setLocationName] = useState(initialEntry?.location?.name || '');
  const [weatherCond, setWeatherCond] = useState<WeatherCondition | ''>(
    initialEntry?.weather?.condition || ''
  );
  const [tempC, setTempC] = useState<string>(
    initialEntry?.weather?.tempC !== undefined ? String(initialEntry.weather.tempC) : ''
  );
  const [tags, setTags] = useState<string[]>(initialEntry?.tags || []);
  const [tagInput, setTagInput] = useState('');
  const [photoIds, setPhotoIds] = useState<string[]>(initialEntry?.photoIds || []);
  const [pendingMedia, setPendingMedia] = useState<Record<string, MediaAsset>>({});
  const [mode, setMode] = useState<'write' | 'preview' | 'split'>('write');
  const [compressing, setCompressing] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const [detectError, setDetectError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [draftSavedAt, setDraftSavedAt] = useState<string | null>(null);

  const draftKey = `lembar_draft_${initialEntry?.id || 'new'}`;

  // Restore unsaved draft if opening a brand-new entry with leftover text
  useEffect(() => {
    if (!initialEntry) {
      try {
        const raw = sessionStorage.getItem(draftKey);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed.title || parsed.content) {
            setTitle(parsed.title || '');
            setContent(parsed.content || '');
          }
        }
      } catch {
        // ignore
      }
    }
  }, [draftKey, initialEntry]);

  // Auto-save draft to sessionStorage
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (title.trim() || content.trim()) {
        try {
          sessionStorage.setItem(draftKey, JSON.stringify({ title, content }));
          setDraftSavedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
        } catch {
          // ignore
        }
      }
    }, 800);
    return () => window.clearTimeout(timer);
  }, [title, content, draftKey]);

  const combinedMedia = { ...mediaMap, ...pendingMedia };

  const applyFormat = (
    prefix: string,
    suffix = '',
    placeholder = '',
    lineStart = false
  ) => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = content.slice(start, end) || placeholder;

    let nextContent: string;
    let nextCursorStart: number;
    let nextCursorEnd: number;

    if (lineStart) {
      const before = content.slice(0, start);
      const needsNewline = before.length > 0 && !before.endsWith('\n');
      const lead = needsNewline ? '\n' : '';
      nextContent =
        before + lead + prefix + selected + suffix + content.slice(end);
      nextCursorStart = start + lead.length + prefix.length;
      nextCursorEnd = nextCursorStart + selected.length;
    } else {
      nextContent =
        content.slice(0, start) + prefix + selected + suffix + content.slice(end);
      nextCursorStart = start + prefix.length;
      nextCursorEnd = nextCursorStart + selected.length;
    }

    setContent(nextContent);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(nextCursorStart, nextCursorEnd);
    });
  };

  const handleAddFiles = async (files: FileList | File[]) => {
    const imageFiles = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (imageFiles.length === 0) return;

    setCompressing(true);
    try {
      const added: MediaAsset[] = [];
      for (const file of imageFiles) {
        const asset = await compressImageFile(file);
        added.push(asset);
      }
      setPendingMedia((prev) => {
        const next = { ...prev };
        for (const a of added) next[a.id] = a;
        return next;
      });
      setPhotoIds((prev) => [...prev, ...added.map((a) => a.id)]);
    } finally {
      setCompressing(false);
    }
  };

  const handleAutoDetect = async () => {
    setDetecting(true);
    setDetectError(null);
    try {
      const res = await detectLocationAndWeather();
      if (res.location?.name) setLocationName(res.location.name);
      if (res.weather?.condition) setWeatherCond(res.weather.condition);
      if (res.weather?.tempC !== undefined) setTempC(String(res.weather.tempC));
    } catch {
      setDetectError(t.editor.detectFailed);
    } finally {
      setDetecting(false);
    }
  };

  const commitTag = (raw: string) => {
    const clean = raw
      .trim()
      .toLowerCase()
      .replace(/^#+/, '')
      .replace(/\s+/g, '-');
    if (clean && !tags.includes(clean)) {
      setTags((prev) => [...prev, clean]);
    }
    setTagInput('');
  };

  const handleSubmit = () => {
    const nowIso = new Date().toISOString();
    const parsedDate = new Date(entryDateLocal);
    const entryDateIso = Number.isNaN(parsedDate.getTime())
      ? nowIso
      : parsedDate.toISOString();

    const parsedTemp = tempC.trim() !== '' && !Number.isNaN(Number(tempC))
      ? Number(tempC)
      : undefined;

    const entry: JournalEntry = {
      id: initialEntry?.id || createId('entry'),
      title: title.trim() || t.timeline.untitled,
      content,
      entryDate: entryDateIso,
      createdAt: initialEntry?.createdAt || nowIso,
      updatedAt: nowIso,
      mood: mood || undefined,
      tags,
      location: locationName.trim() ? { name: locationName.trim() } : undefined,
      weather: weatherCond
        ? { condition: weatherCond, tempC: parsedTemp }
        : undefined,
      photoIds,
      isFavorite: initialEntry?.isFavorite || false,
    };

    try {
      sessionStorage.removeItem(draftKey);
    } catch {
      // ignore
    }

    const addedMedia = photoIds
      .map((id) => pendingMedia[id])
      .filter((m): m is MediaAsset => Boolean(m));

    onSave(entry, addedMedia);
  };

  const words = countWords(content);

  return (
    <div className="flex flex-1 flex-col min-w-0 bg-paper-elevated dark:bg-night-elevated">
      {/* Sticky Editor Top Bar */}
      <div className="sticky top-0 z-20 flex items-center justify-between gap-3 px-4 sm:px-8 h-14 bg-paper-elevated/95 dark:bg-night-elevated/95 backdrop-blur-md border-b border-paper-border dark:border-night-border shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onCancel}
            className="px-3 py-1.5 min-h-[40px] rounded-lg text-xs font-medium text-ink-muted dark:text-parchment-muted hover:text-ink dark:hover:text-parchment hover:bg-paper-soft dark:hover:bg-night-soft transition-colors whitespace-nowrap cursor-pointer"
          >
            {t.editor.cancel}
          </button>
          {draftSavedAt && (
            <span className="hidden sm:inline font-mono text-[11px] tabular-nums text-ink-muted dark:text-parchment-muted whitespace-nowrap">
              {t.editor.draftSaved} · {draftSavedAt}
            </span>
          )}
        </div>

        {/* Mode Switcher */}
        <div className="flex items-center gap-1 p-1 rounded-lg bg-paper-soft dark:bg-night-soft border border-paper-border dark:border-night-border">
          <button
            type="button"
            onClick={() => setMode('write')}
            className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'write'
                ? 'bg-paper-elevated dark:bg-night-elevated text-ink dark:text-parchment shadow-xs'
                : 'text-ink-muted dark:text-parchment-muted hover:text-ink dark:hover:text-parchment'
            }`}
          >
            {t.editor.writeMode}
          </button>
          <button
            type="button"
            onClick={() => setMode('preview')}
            className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'preview'
                ? 'bg-paper-elevated dark:bg-night-elevated text-ink dark:text-parchment shadow-xs'
                : 'text-ink-muted dark:text-parchment-muted hover:text-ink dark:hover:text-parchment'
            }`}
          >
            {t.editor.previewMode}
          </button>
          <button
            type="button"
            onClick={() => setMode('split')}
            className={`hidden xl:inline-flex px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'split'
                ? 'bg-paper-elevated dark:bg-night-elevated text-ink dark:text-parchment shadow-xs'
                : 'text-ink-muted dark:text-parchment-muted hover:text-ink dark:hover:text-parchment'
            }`}
          >
            {t.editor.splitMode}
          </button>
        </div>

        <button
          type="button"
          onClick={handleSubmit}
          className="px-4 py-2 min-h-[40px] rounded-lg bg-pine hover:bg-pine-hover dark:bg-sage dark:hover:bg-sage-hover text-white dark:text-night text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
        >
          {t.editor.save}
        </button>
      </div>

      {/* Scrollable Editor Canvas */}
      <div
        className="flex-1 overflow-y-auto px-5 sm:px-10 py-7 pb-28 lg:pb-16"
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          if (e.dataTransfer.files?.length) {
            handleAddFiles(e.dataTransfer.files);
          }
        }}
      >
        <div className={`mx-auto ${mode === 'split' ? 'max-w-6xl' : 'max-w-[74ch]'}`}>
          {/* Entry Title */}
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t.editor.titlePlaceholder}
            className="w-full bg-transparent font-serif text-3xl sm:text-[34px] font-semibold tracking-tight text-ink dark:text-parchment placeholder:text-ink-muted/50 dark:placeholder:text-parchment-muted/45 border-0 focus:outline-none mb-5"
          />

          {/* Compact Metadata Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-6 mb-5 border-b border-paper-border dark:border-night-border text-xs">
            {/* Date & Time */}
            <label className="flex flex-col gap-1.5">
              <span className="text-ink-muted dark:text-parchment-muted font-medium">
                {t.editor.dateLabel}
              </span>
              <input
                type="datetime-local"
                value={entryDateLocal}
                onChange={(e) => setEntryDateLocal(e.target.value)}
                className="h-10 rounded-lg bg-paper-soft dark:bg-night-soft border border-paper-border dark:border-night-border px-3 font-mono text-xs tabular-nums text-ink dark:text-parchment"
              />
            </label>

            {/* Mood */}
            <label className="flex flex-col gap-1.5">
              <span className="text-ink-muted dark:text-parchment-muted font-medium">
                {t.editor.moodLabel}
              </span>
              <select
                value={mood}
                onChange={(e) => setMood(e.target.value as MoodType | '')}
                className="h-10 rounded-lg bg-paper-soft dark:bg-night-soft border border-paper-border dark:border-night-border px-3 text-xs text-ink dark:text-parchment"
              >
                <option value="">{t.editor.none}</option>
                {MOOD_LIST.map((m) => (
                  <option key={m} value={m}>
                    {t.moods[m]}
                  </option>
                ))}
              </select>
            </label>

            {/* Location + Auto-Detect */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-ink-muted dark:text-parchment-muted font-medium">
                  {t.editor.locationLabel}
                </span>
                <button
                  type="button"
                  onClick={handleAutoDetect}
                  disabled={detecting}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-pine dark:text-sage hover:underline disabled:opacity-50 whitespace-nowrap cursor-pointer"
                >
                  {detecting ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <LocateFixed className="h-3 w-3" />
                  )}
                  <span>{detecting ? t.editor.detecting : t.editor.detectAuto}</span>
                </button>
              </div>
              <input
                type="text"
                value={locationName}
                onChange={(e) => setLocationName(e.target.value)}
                placeholder={t.editor.locationPlaceholder}
                className="h-10 rounded-lg bg-paper-soft dark:bg-night-soft border border-paper-border dark:border-night-border px-3 text-xs text-ink dark:text-parchment placeholder:text-ink-muted/60"
              />
            </div>

            {/* Weather & Temp */}
            <div className="flex flex-col gap-1.5">
              <span className="text-ink-muted dark:text-parchment-muted font-medium">
                {t.editor.weatherLabel}
              </span>
              <div className="flex gap-2">
                <select
                  value={weatherCond}
                  onChange={(e) =>
                    setWeatherCond(e.target.value as WeatherCondition | '')
                  }
                  className="flex-1 h-10 rounded-lg bg-paper-soft dark:bg-night-soft border border-paper-border dark:border-night-border px-3 text-xs text-ink dark:text-parchment"
                >
                  <option value="">{t.editor.none}</option>
                  {WEATHER_LIST.map((w) => (
                    <option key={w} value={w}>
                      {t.weather[w]}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  value={tempC}
                  onChange={(e) => setTempC(e.target.value)}
                  placeholder={t.editor.tempPlaceholder}
                  className="w-20 h-10 rounded-lg bg-paper-soft dark:bg-night-soft border border-paper-border dark:border-night-border px-3 font-mono text-xs tabular-nums text-ink dark:text-parchment placeholder:text-ink-muted/60"
                />
              </div>
            </div>

            {/* Tags Row */}
            <div className="sm:col-span-2 flex flex-col gap-1.5">
              <span className="text-ink-muted dark:text-parchment-muted font-medium">
                {t.editor.tagsLabel}
              </span>
              <div className="flex flex-wrap items-center gap-2 min-h-10 rounded-lg bg-paper-soft dark:bg-night-soft border border-paper-border dark:border-night-border px-3 py-1.5">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 text-xs text-pine dark:text-sage font-medium"
                  >
                    <span>#{tag}</span>
                    <button
                      type="button"
                      onClick={() => setTags((prev) => prev.filter((item) => item !== tag))}
                      aria-label={`Remove ${tag}`}
                      className="hover:text-ink dark:hover:text-parchment cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ',') {
                      e.preventDefault();
                      commitTag(tagInput);
                    } else if (e.key === 'Backspace' && !tagInput && tags.length > 0) {
                      setTags((prev) => prev.slice(0, -1));
                    }
                  }}
                  onBlur={() => {
                    if (tagInput.trim()) commitTag(tagInput);
                  }}
                  placeholder={t.editor.tagsPlaceholder}
                  className="flex-1 min-w-[140px] bg-transparent text-xs text-ink dark:text-parchment placeholder:text-ink-muted/60 focus:outline-none"
                />
              </div>
            </div>

            {detectError && (
              <p className="sm:col-span-2 text-xs text-amber-700 dark:text-amber-400">
                {detectError}
              </p>
            )}
          </div>

          {/* Formatting Toolbar */}
          {mode !== 'preview' && (
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-paper-border dark:border-night-border">
              <div className="flex flex-wrap items-center gap-0.5">
                <ToolbarBtn
                  label={t.editor.toolbar.h2}
                  onClick={() => applyFormat('## ', '', t.editor.toolbar.h2, true)}
                >
                  <Heading2 className="h-4 w-4" />
                </ToolbarBtn>
                <ToolbarBtn
                  label={t.editor.toolbar.bold}
                  onClick={() => applyFormat('**', '**', t.editor.toolbar.bold)}
                >
                  <Bold className="h-4 w-4" />
                </ToolbarBtn>
                <ToolbarBtn
                  label={t.editor.toolbar.italic}
                  onClick={() => applyFormat('*', '*', t.editor.toolbar.italic)}
                >
                  <Italic className="h-4 w-4" />
                </ToolbarBtn>
                <ToolbarBtn
                  label={t.editor.toolbar.quote}
                  onClick={() => applyFormat('> ', '', t.editor.toolbar.quote, true)}
                >
                  <Quote className="h-4 w-4" />
                </ToolbarBtn>
                <ToolbarBtn
                  label={t.editor.toolbar.bullet}
                  onClick={() => applyFormat('- ', '', t.editor.toolbar.bullet, true)}
                >
                  <List className="h-4 w-4" />
                </ToolbarBtn>
                <ToolbarBtn
                  label={t.editor.toolbar.checklist}
                  onClick={() => applyFormat('- [ ] ', '', t.editor.toolbar.checklist, true)}
                >
                  <CheckSquare className="h-4 w-4" />
                </ToolbarBtn>
                <ToolbarBtn
                  label={t.editor.toolbar.code}
                  onClick={() => applyFormat('`', '`', 'code')}
                >
                  <Code className="h-4 w-4" />
                </ToolbarBtn>
                <ToolbarBtn
                  label={t.editor.toolbar.divider}
                  onClick={() => applyFormat('\n---\n', '', '', true)}
                >
                  <Minus className="h-4 w-4" />
                </ToolbarBtn>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={compressing}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-pine dark:text-sage hover:bg-pine/10 dark:hover:bg-sage/15 transition-colors whitespace-nowrap cursor-pointer"
                >
                  {compressing ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <ImagePlus className="h-3.5 w-3.5" />
                  )}
                  <span>{compressing ? t.editor.compressing : t.editor.addPhotos}</span>
                </button>
                <span className="font-mono text-[11px] tabular-nums text-ink-muted dark:text-parchment-muted whitespace-nowrap">
                  {t.timeline.words(words)}
                </span>
              </div>
            </div>
          )}

          {/* Photo Attachments Preview Strip */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.length) {
                handleAddFiles(e.target.files);
                e.target.value = '';
              }
            }}
          />

          {(photoIds.length > 0 || isDragging) && (
            <div
              className={`mb-6 rounded-xl border p-3 transition-colors ${
                isDragging
                  ? 'border-pine dark:border-sage bg-pine/5 dark:bg-sage/10'
                  : 'border-paper-border dark:border-night-border bg-paper-soft/60 dark:bg-night-soft/60'
              }`}
            >
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {photoIds.map((pid) => {
                  const asset = combinedMedia[pid];
                  return (
                    <div key={pid} className="relative group aspect-[4/3]">
                      <PhotoFrame
                        src={asset?.dataUrl}
                        alt={asset?.caption || 'Photo attachment'}
                        className="h-full w-full rounded-lg border border-paper-border dark:border-night-border"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setPhotoIds((prev) => prev.filter((id) => id !== pid))
                        }
                        aria-label={t.editor.removePhoto}
                        className="absolute top-1.5 right-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-night/80 text-white hover:bg-red-600 transition-colors cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
              <p className="mt-2 text-[11px] text-ink-muted dark:text-parchment-muted">
                {t.editor.dropPhotosHint}
              </p>
            </div>
          )}

          {/* Writing & Preview Panes */}
          <div
            className={
              mode === 'split'
                ? 'grid grid-cols-1 xl:grid-cols-2 gap-8 items-start'
                : 'block'
            }
          >
            {mode !== 'preview' && (
              <textarea
                ref={textareaRef}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder={t.editor.contentPlaceholder}
                rows={16}
                className="w-full min-h-[380px] resize-y bg-transparent text-[15.5px] leading-[1.75] text-ink dark:text-parchment placeholder:text-ink-muted/50 dark:placeholder:text-parchment-muted/45 focus:outline-none"
              />
            )}

            {mode !== 'write' && (
              <div
                className={
                  mode === 'split'
                    ? 'xl:pl-8 xl:border-l border-paper-border dark:border-night-border min-h-[380px]'
                    : 'min-h-[380px]'
                }
              >
                <MarkdownRenderer
                  content={content}
                  emptyText={t.editor.previewEmpty}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const ToolbarBtn: React.FC<{
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}> = ({ label, onClick, children }) => (
  <button
    type="button"
    title={label}
    aria-label={label}
    onClick={onClick}
    className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted dark:text-parchment-muted hover:text-ink dark:hover:text-parchment hover:bg-paper-soft dark:hover:bg-night-soft transition-colors cursor-pointer"
  >
    {children}
  </button>
);
