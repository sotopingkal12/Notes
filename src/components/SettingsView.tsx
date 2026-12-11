import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  EyeOff,
  FileText,
  FolderGit2,
  Loader2,
  Lock,
  RefreshCw,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import type {
  GitHubSyncConfig,
  Language,
  PinConfig,
  ThemeMode,
} from '../types';
import { formatShortDate, formatTime, getT } from '../lib/i18n';
import { generateSalt, hashPin } from '../lib/crypto';
import { GitHubSyncError, testGitHubConnection } from '../lib/githubSync';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  lang: Language;
  theme: ThemeMode;
  pinConfig: PinConfig;
  githubConfig: GitHubSyncConfig;
  activeEntryCount: number;
  mediaCount: number;
  syncing: boolean;
  onChangeLang: (lang: Language) => void;
  onChangeTheme: (theme: ThemeMode) => void;
  onUpdatePinConfig: (config: PinConfig) => void;
  onLockNow: () => void;
  onSaveGithubConfig: (config: GitHubSyncConfig) => void;
  onSyncNow: (config: GitHubSyncConfig) => Promise<void>;
  onExportJson: () => void;
  onExportMarkdown: () => void;
  onImportJson: (file: File) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  lang,
  theme,
  pinConfig,
  githubConfig,
  activeEntryCount,
  mediaCount,
  syncing,
  onChangeLang,
  onChangeTheme,
  onUpdatePinConfig,
  onLockNow,
  onSaveGithubConfig,
  onSyncNow,
  onExportJson,
  onExportMarkdown,
  onImportJson,
}) => {
  const t = getT(lang);
  const importRef = useRef<HTMLInputElement>(null);

  // PIN form state
  const [editingPin, setEditingPin] = useState(false);
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);

  // GitHub config form state
  const [ghForm, setGhForm] = useState<GitHubSyncConfig>(githubConfig);
  const [showToken, setShowToken] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [testing, setTesting] = useState(false);
  const [ghFeedback, setGhFeedback] = useState<{
    tone: 'success' | 'error';
    text: string;
  } | null>(null);

  const handleSavePin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError(null);
    if (!/^\d{4,6}$/.test(newPin)) {
      setPinError(t.settings.pinInvalid);
      return;
    }
    if (newPin !== confirmPin) {
      setPinError(t.settings.pinMismatch);
      return;
    }
    const salt = generateSalt();
    const hash = await hashPin(newPin, salt);
    onUpdatePinConfig({
      enabled: true,
      hash,
      salt,
      autoLockMinutes: pinConfig.autoLockMinutes || 5,
    });
    setNewPin('');
    setConfirmPin('');
    setEditingPin(false);
  };

  const resolveGhError = (err: unknown): string => {
    if (err instanceof GitHubSyncError) {
      if (err.status === 'missingFields') return t.settings.syncErrors.missingFields;
      if (err.status === 401) return t.settings.syncErrors[401];
      if (err.status === 403) return t.settings.syncErrors[403];
      if (err.status === 404) return t.settings.syncErrors[404];
      if (err.status === 409) return t.settings.syncErrors[409];
      return t.settings.syncErrors.network;
    }
    return t.settings.syncErrors.network;
  };

  const handleTestConnection = async () => {
    setTesting(true);
    setGhFeedback(null);
    try {
      const res = await testGitHubConnection(ghForm);
      onSaveGithubConfig(ghForm);
      setGhFeedback({
        tone: 'success',
        text: t.settings.connectionOk(res.isPrivate),
      });
    } catch (err) {
      setGhFeedback({
        tone: 'error',
        text: resolveGhError(err),
      });
    } finally {
      setTesting(false);
    }
  };

  const handleTriggerSync = async () => {
    setGhFeedback(null);
    onSaveGithubConfig(ghForm);
    try {
      await onSyncNow(ghForm);
    } catch (err) {
      setGhFeedback({
        tone: 'error',
        text: resolveGhError(err),
      });
    }
  };

  return (
    <div className="flex-1 overflow-y-auto px-5 sm:px-10 py-8 pb-28 lg:pb-14 bg-paper dark:bg-night">
      <div className="mx-auto max-w-3xl space-y-10">
        <header className="pb-6 border-b border-paper-border dark:border-night-border">
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-ink dark:text-parchment">
            {t.settings.title}
          </h1>
          <p className="mt-1.5 text-sm text-ink-muted dark:text-parchment-muted">
            {t.settings.subtitle}
          </p>
        </header>

        {/* 1. Appearance & Language */}
        <section className="space-y-5">
          <h2 className="font-serif text-xl font-semibold text-ink dark:text-parchment">
            {t.settings.appearanceTitle}
          </h2>

          <div className="rounded-2xl bg-paper-elevated dark:bg-night-elevated border border-paper-border dark:border-night-border p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <span className="text-sm font-medium text-ink dark:text-parchment">
                {t.settings.themeLabel}
              </span>
              <div className="inline-flex p-1 rounded-xl bg-paper-soft dark:bg-night-soft border border-paper-border dark:border-night-border">
                {(
                  [
                    ['light', t.settings.themeLight],
                    ['dark', t.settings.themeDark],
                    ['system', t.settings.themeSystem],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => onChangeTheme(val)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      theme === val
                        ? 'bg-paper-elevated dark:bg-night-elevated text-ink dark:text-parchment shadow-xs'
                        : 'text-ink-muted dark:text-parchment-muted hover:text-ink dark:hover:text-parchment'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="h-px bg-paper-border dark:bg-night-border" />

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <span className="text-sm font-medium text-ink dark:text-parchment">
                {t.settings.languageLabel}
              </span>
              <div className="inline-flex p-1 rounded-xl bg-paper-soft dark:bg-night-soft border border-paper-border dark:border-night-border">
                <button
                  type="button"
                  onClick={() => onChangeLang('id')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    lang === 'id'
                      ? 'bg-paper-elevated dark:bg-night-elevated text-ink dark:text-parchment shadow-xs'
                      : 'text-ink-muted dark:text-parchment-muted hover:text-ink dark:hover:text-parchment'
                  }`}
                >
                  Bahasa Indonesia
                </button>
                <button
                  type="button"
                  onClick={() => onChangeLang('en')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    lang === 'en'
                      ? 'bg-paper-elevated dark:bg-night-elevated text-ink dark:text-parchment shadow-xs'
                      : 'text-ink-muted dark:text-parchment-muted hover:text-ink dark:hover:text-parchment'
                  }`}
                >
                  English
                </button>
              </div>
            </div>

            <div className="h-px bg-paper-border dark:bg-night-border" />

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="block text-sm font-medium text-ink dark:text-parchment">
                  {lang === 'id' ? 'Pasang sebagai Aplikasi (PWA)' : 'Install as App (PWA)'}
                </span>
                <span className="block text-xs text-ink-muted dark:text-parchment-muted mt-0.5">
                  {lang === 'id'
                    ? 'Bisa dipasang di Android, iOS, dan Desktop untuk akses layar penuh dan mode offline.'
                    : 'Installable on Android, iOS, and Desktop for fullscreen access and offline use.'}
                </span>
              </div>
              <div className="shrink-0">
                <PWAInstallButton lang={lang} variant="card" />
              </div>
            </div>
          </div>
        </section>

        {/* 2. Privacy PIN Lock */}
        <section className="space-y-4">
          <div>
            <h2 className="font-serif text-xl font-semibold text-ink dark:text-parchment">
              {t.settings.privacyTitle}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-ink-muted dark:text-parchment-muted">
              {t.settings.privacyDesc}
            </p>
          </div>

          <div className="rounded-2xl bg-paper-elevated dark:bg-night-elevated border border-paper-border dark:border-night-border p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-sm font-medium text-ink dark:text-parchment">
                <ShieldCheck
                  className={`h-4 w-4 ${
                    pinConfig.enabled
                      ? 'text-pine dark:text-sage'
                      : 'text-ink-muted dark:text-parchment-muted'
                  }`}
                />
                <span>
                  {pinConfig.enabled ? t.settings.pinActive : t.settings.pinInactive}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {pinConfig.enabled && (
                  <>
                    <button
                      type="button"
                      onClick={onLockNow}
                      className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-lg text-xs font-medium bg-paper-soft dark:bg-night-soft border border-paper-border dark:border-night-border text-ink dark:text-parchment hover:bg-paper-border/50 dark:hover:bg-night-border transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Lock className="h-3.5 w-3.5" />
                      <span>{t.nav.lockNow}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdatePinConfig({
                          enabled: false,
                          hash: '',
                          salt: '',
                          autoLockMinutes: 0,
                        })
                      }
                      className="px-3.5 h-9 rounded-lg text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-500/10 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {t.settings.disablePin}
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setEditingPin((v) => !v);
                    setPinError(null);
                  }}
                  className="px-3.5 h-9 rounded-lg text-xs font-medium bg-pine hover:bg-pine-hover dark:bg-sage dark:hover:bg-sage-hover text-white dark:text-night transition-colors whitespace-nowrap cursor-pointer"
                >
                  {pinConfig.enabled ? t.settings.changePin : t.settings.setPin}
                </button>
              </div>
            </div>

            {editingPin && (
              <form
                onSubmit={handleSavePin}
                className="pt-4 border-t border-paper-border dark:border-night-border space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    value={newPin}
                    onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
                    placeholder={t.settings.newPinPlaceholder}
                    className="h-10 rounded-lg bg-paper-soft dark:bg-night-soft border border-paper-border dark:border-night-border px-3 font-mono text-sm tracking-widest text-ink dark:text-parchment"
                  />
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    value={confirmPin}
                    onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ''))}
                    placeholder={t.settings.confirmPinPlaceholder}
                    className="h-10 rounded-lg bg-paper-soft dark:bg-night-soft border border-paper-border dark:border-night-border px-3 font-mono text-sm tracking-widest text-ink dark:text-parchment"
                  />
                </div>
                {pinError && (
                  <p className="text-xs text-red-600 dark:text-red-400">{pinError}</p>
                )}
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    className="px-4 h-9 rounded-lg bg-pine hover:bg-pine-hover dark:bg-sage dark:hover:bg-sage-hover text-white dark:text-night text-xs font-medium whitespace-nowrap cursor-pointer"
                  >
                    {t.settings.savePin}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingPin(false);
                      setNewPin('');
                      setConfirmPin('');
                    }}
                    className="px-3.5 h-9 rounded-lg text-xs font-medium text-ink-muted dark:text-parchment-muted hover:text-ink dark:hover:text-parchment cursor-pointer"
                  >
                    {t.reader.cancel}
                  </button>
                </div>
              </form>
            )}

            {pinConfig.enabled && (
              <div className="pt-4 border-t border-paper-border dark:border-night-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <span className="text-xs font-medium text-ink-muted dark:text-parchment-muted">
                  {t.settings.autoLockLabel}
                </span>
                <div className="inline-flex p-1 rounded-xl bg-paper-soft dark:bg-night-soft border border-paper-border dark:border-night-border">
                  {[0, 1, 5, 15].map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() =>
                        onUpdatePinConfig({ ...pinConfig, autoLockMinutes: mins })
                      }
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        pinConfig.autoLockMinutes === mins
                          ? 'bg-paper-elevated dark:bg-night-elevated text-ink dark:text-parchment shadow-xs'
                          : 'text-ink-muted dark:text-parchment-muted hover:text-ink dark:hover:text-parchment'
                      }`}
                    >
                      {mins === 0 ? t.settings.autoLockOff : t.settings.autoLockMins(mins)}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* 3. Private GitHub Repo Sync */}
        <section className="space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-serif text-xl font-semibold text-ink dark:text-parchment flex items-center gap-2">
                <FolderGit2 className="h-5 w-5 text-pine dark:text-sage shrink-0" />
                <span>{t.settings.githubTitle}</span>
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted dark:text-parchment-muted">
                {t.settings.githubDesc}
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-paper-elevated dark:bg-night-elevated border border-paper-border dark:border-night-border p-5 sm:p-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <label className="flex flex-col gap-1.5">
                <span className="font-medium text-ink-muted dark:text-parchment-muted">
                  {t.settings.ownerLabel}
                </span>
                <input
                  type="text"
                  value={ghForm.owner}
                  onChange={(e) => setGhForm({ ...ghForm, owner: e.target.value })}
                  placeholder="username"
                  className="h-10 rounded-lg bg-paper-soft dark:bg-night-soft border border-paper-border dark:border-night-border px-3 text-sm text-ink dark:text-parchment"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-medium text-ink-muted dark:text-parchment-muted">
                  {t.settings.repoLabel}
                </span>
                <input
                  type="text"
                  value={ghForm.repo}
                  onChange={(e) => setGhForm({ ...ghForm, repo: e.target.value })}
                  placeholder="my-private-journal"
                  className="h-10 rounded-lg bg-paper-soft dark:bg-night-soft border border-paper-border dark:border-night-border px-3 text-sm text-ink dark:text-parchment"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-medium text-ink-muted dark:text-parchment-muted">
                  {t.settings.branchLabel}
                </span>
                <input
                  type="text"
                  value={ghForm.branch}
                  onChange={(e) => setGhForm({ ...ghForm, branch: e.target.value })}
                  placeholder="main"
                  className="h-10 rounded-lg bg-paper-soft dark:bg-night-soft border border-paper-border dark:border-night-border px-3 font-mono text-sm text-ink dark:text-parchment"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-medium text-ink-muted dark:text-parchment-muted">
                  {t.settings.folderLabel}
                </span>
                <input
                  type="text"
                  value={ghForm.folder}
                  onChange={(e) => setGhForm({ ...ghForm, folder: e.target.value })}
                  placeholder="journal-data"
                  className="h-10 rounded-lg bg-paper-soft dark:bg-night-soft border border-paper-border dark:border-night-border px-3 font-mono text-sm text-ink dark:text-parchment"
                />
              </label>

              <div className="sm:col-span-2 flex flex-col gap-1.5">
                <span className="font-medium text-ink-muted dark:text-parchment-muted">
                  {t.settings.tokenLabel}
                </span>
                <div className="relative">
                  <input
                    type={showToken ? 'text' : 'password'}
                    value={ghForm.token}
                    onChange={(e) => setGhForm({ ...ghForm, token: e.target.value })}
                    placeholder={t.settings.tokenPlaceholder}
                    autoComplete="off"
                    className="w-full h-10 rounded-lg bg-paper-soft dark:bg-night-soft border border-paper-border dark:border-night-border pl-3 pr-10 font-mono text-xs text-ink dark:text-parchment"
                  />
                  <button
                    type="button"
                    onClick={() => setShowToken((v) => !v)}
                    aria-label="Toggle token visibility"
                    className="absolute right-2 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded text-ink-muted hover:text-ink dark:hover:text-parchment cursor-pointer"
                  >
                    {showToken ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                <p className="text-[11px] leading-relaxed text-ink-muted dark:text-parchment-muted">
                  {t.settings.tokenNote}
                </p>
              </div>
            </div>

            {ghFeedback && (
              <div
                className={`rounded-xl px-4 py-3 text-xs flex items-start gap-2.5 border ${
                  ghFeedback.tone === 'success'
                    ? 'bg-pine/8 dark:bg-sage/12 border-pine/25 dark:border-sage/30 text-pine dark:text-sage'
                    : 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-900/50 text-red-700 dark:text-red-300'
                }`}
              >
                {ghFeedback.tone === 'success' && (
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                )}
                <span>{ghFeedback.text}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <span className="font-mono text-[11.5px] tabular-nums text-ink-muted dark:text-parchment-muted">
                {githubConfig.lastSyncedAt
                  ? `${t.settings.lastSynced}: ${formatShortDate(
                      githubConfig.lastSyncedAt,
                      lang
                    )} ${formatTime(githubConfig.lastSyncedAt, lang)}`
                  : t.settings.neverSynced}
              </span>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSaveGithubConfig(ghForm)}
                  className="px-3.5 h-10 rounded-lg text-xs font-medium bg-paper-soft dark:bg-night-soft border border-paper-border dark:border-night-border text-ink dark:text-parchment hover:bg-paper-border/60 dark:hover:bg-night-border transition-colors whitespace-nowrap cursor-pointer"
                >
                  {t.settings.saveConfig}
                </button>
                <button
                  type="button"
                  disabled={testing || syncing}
                  onClick={handleTestConnection}
                  className="inline-flex items-center gap-1.5 px-3.5 h-10 rounded-lg text-xs font-medium bg-paper-soft dark:bg-night-soft border border-paper-border dark:border-night-border text-ink dark:text-parchment hover:bg-paper-border/60 dark:hover:bg-night-border disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
                >
                  {testing && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>{testing ? t.settings.testing : t.settings.testConnection}</span>
                </button>
                <button
                  type="button"
                  disabled={syncing || testing}
                  onClick={handleTriggerSync}
                  className="inline-flex items-center gap-1.5 px-4 h-10 rounded-lg text-xs font-semibold bg-pine hover:bg-pine-hover dark:bg-sage dark:hover:bg-sage-hover text-white dark:text-night disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
                  <span>{syncing ? t.settings.syncing : t.settings.syncNow}</span>
                </button>
              </div>
            </div>

            {/* Collapsible PAT & GitHub Pages Guide */}
            <div className="pt-4 border-t border-paper-border dark:border-night-border">
              <button
                type="button"
                onClick={() => setShowGuide((v) => !v)}
                className="flex w-full items-center justify-between text-left text-xs font-medium text-ink dark:text-parchment cursor-pointer"
              >
                <span>{t.settings.howToGuideTitle}</span>
                {showGuide ? (
                  <ChevronUp className="h-4 w-4 text-ink-muted" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-ink-muted" />
                )}
              </button>
              {showGuide && (
                <ol className="mt-3 space-y-2 list-decimal pl-5 text-xs leading-relaxed text-ink-muted dark:text-parchment-muted">
                  {t.settings.howToSteps.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ol>
              )}
            </div>
          </div>
        </section>

        {/* 4. Offline Backup & Export */}
        <section className="space-y-4">
          <div>
            <h2 className="font-serif text-xl font-semibold text-ink dark:text-parchment">
              {t.settings.backupTitle}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-ink-muted dark:text-parchment-muted">
              {t.settings.backupDesc}
            </p>
          </div>

          <div className="rounded-2xl bg-paper-elevated dark:bg-night-elevated border border-paper-border dark:border-night-border p-5 sm:p-6 space-y-4">
            <p className="font-mono text-xs tabular-nums text-ink-muted dark:text-parchment-muted">
              {t.settings.storageStats(activeEntryCount, mediaCount)}
            </p>

            <input
              ref={importRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  onImportJson(file);
                  e.target.value = '';
                }
              }}
            />

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onExportJson}
                className="inline-flex items-center gap-2 px-4 h-10 rounded-lg text-xs font-medium bg-paper-soft dark:bg-night-soft border border-paper-border dark:border-night-border text-ink dark:text-parchment hover:bg-paper-border/60 dark:hover:bg-night-border transition-colors whitespace-nowrap cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{t.settings.exportJson}</span>
              </button>

              <button
                type="button"
                onClick={onExportMarkdown}
                className="inline-flex items-center gap-2 px-4 h-10 rounded-lg text-xs font-medium bg-paper-soft dark:bg-night-soft border border-paper-border dark:border-night-border text-ink dark:text-parchment hover:bg-paper-border/60 dark:hover:bg-night-border transition-colors whitespace-nowrap cursor-pointer"
              >
                <FileText className="h-3.5 w-3.5" />
                <span>{t.settings.exportMarkdown}</span>
              </button>

              <button
                type="button"
                onClick={() => importRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 h-10 rounded-lg text-xs font-medium bg-paper-soft dark:bg-night-soft border border-paper-border dark:border-night-border text-ink dark:text-parchment hover:bg-paper-border/60 dark:hover:bg-night-border transition-colors whitespace-nowrap cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>{t.settings.importJson}</span>
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
