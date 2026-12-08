import type { GitHubSyncConfig, JournalEntry, MediaAsset, SyncSummary } from '../types';
import { ensureDataUrl } from './db';

const GH_API = 'https://api.github.com';

function utf8ToBase64(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64ToUtf8(b64: string): string {
  const clean = b64.replace(/\s/g, '');
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

function cleanFolder(folder: string): string {
  return folder.trim().replace(/^\/+|\/+$/g, '') || 'journal-data';
}

function ghHeaders(token: string): HeadersInit {
  return {
    Authorization: `Bearer ${token.trim()}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'Content-Type': 'application/json',
  };
}

export class GitHubSyncError extends Error {
  status: number | 'network' | 'missingFields';
  constructor(status: number | 'network' | 'missingFields', message: string) {
    super(message);
    this.status = status;
  }
}

function validateConfig(config: GitHubSyncConfig) {
  if (!config.owner.trim() || !config.repo.trim() || !config.branch.trim() || !config.token.trim()) {
    throw new GitHubSyncError('missingFields', 'Missing GitHub configuration fields');
  }
}

async function ghFetch(url: string, token: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(url, {
      ...init,
      headers: {
        ...ghHeaders(token),
        ...(init?.headers || {}),
      },
    });
  } catch {
    throw new GitHubSyncError('network', 'Network error contacting GitHub API');
  }
}

export async function testGitHubConnection(
  config: GitHubSyncConfig
): Promise<{ isPrivate: boolean; defaultBranch: string }> {
  validateConfig(config);
  const owner = encodeURIComponent(config.owner.trim());
  const repo = encodeURIComponent(config.repo.trim());
  const branch = encodeURIComponent(config.branch.trim());

  const repoRes = await ghFetch(`${GH_API}/repos/${owner}/${repo}`, config.token);
  if (!repoRes.ok) {
    throw new GitHubSyncError(repoRes.status, `Repo check failed (${repoRes.status})`);
  }
  const repoJson = await repoRes.json();

  const branchRes = await ghFetch(
    `${GH_API}/repos/${owner}/${repo}/branches/${branch}`,
    config.token
  );
  if (!branchRes.ok) {
    throw new GitHubSyncError(branchRes.status, `Branch check failed (${branchRes.status})`);
  }

  return {
    isPrivate: Boolean(repoJson.private),
    defaultBranch: String(repoJson.default_branch || config.branch),
  };
}

interface RemoteEntriesFile {
  version: number;
  updatedAt: string;
  entries: JournalEntry[];
}

async function getRemoteFile(
  config: GitHubSyncConfig,
  path: string
): Promise<{ contentBase64: string; sha: string } | null> {
  const owner = encodeURIComponent(config.owner.trim());
  const repo = encodeURIComponent(config.repo.trim());
  const branch = encodeURIComponent(config.branch.trim());
  const encodedPath = path.split('/').map(encodeURIComponent).join('/');

  const res = await ghFetch(
    `${GH_API}/repos/${owner}/${repo}/contents/${encodedPath}?ref=${branch}`,
    config.token
  );
  if (res.status === 404) return null;
  if (!res.ok) {
    throw new GitHubSyncError(res.status, `Failed fetching ${path} (${res.status})`);
  }
  const data = await res.json();
  if (typeof data.content === 'string' && data.content.length > 0) {
    return { contentBase64: data.content, sha: data.sha };
  }
  // Fallback for files > 1MB via git blob API
  if (data.sha) {
    const blobRes = await ghFetch(
      `${GH_API}/repos/${owner}/${repo}/git/blobs/${data.sha}`,
      config.token
    );
    if (!blobRes.ok) {
      throw new GitHubSyncError(blobRes.status, `Failed fetching blob for ${path}`);
    }
    const blobData = await blobRes.json();
    return { contentBase64: blobData.content || '', sha: data.sha };
  }
  return null;
}

async function listRemoteMediaFiles(
  config: GitHubSyncConfig,
  mediaFolder: string
): Promise<Set<string>> {
  const owner = encodeURIComponent(config.owner.trim());
  const repo = encodeURIComponent(config.repo.trim());
  const branch = encodeURIComponent(config.branch.trim());
  const encodedPath = mediaFolder.split('/').map(encodeURIComponent).join('/');

  const res = await ghFetch(
    `${GH_API}/repos/${owner}/${repo}/contents/${encodedPath}?ref=${branch}`,
    config.token
  );
  if (res.status === 404) return new Set();
  if (!res.ok) {
    throw new GitHubSyncError(res.status, `Failed listing media folder (${res.status})`);
  }
  const list = await res.json();
  if (!Array.isArray(list)) return new Set();
  return new Set(list.map((item: { name?: string }) => String(item.name || '')));
}

async function putRemoteFile(
  config: GitHubSyncConfig,
  path: string,
  contentBase64: string,
  message: string,
  sha?: string
): Promise<void> {
  const owner = encodeURIComponent(config.owner.trim());
  const repo = encodeURIComponent(config.repo.trim());
  const encodedPath = path.split('/').map(encodeURIComponent).join('/');

  const body: Record<string, string> = {
    message,
    content: contentBase64,
    branch: config.branch.trim(),
  };
  if (sha) body.sha = sha;

  const res = await ghFetch(
    `${GH_API}/repos/${owner}/${repo}/contents/${encodedPath}`,
    config.token,
    {
      method: 'PUT',
      body: JSON.stringify(body),
    }
  );
  if (!res.ok) {
    throw new GitHubSyncError(res.status, `Failed writing ${path} (${res.status})`);
  }
}

export async function syncWithGitHub(
  config: GitHubSyncConfig,
  localEntries: JournalEntry[],
  localMediaMap: Record<string, MediaAsset>,
  onProgress?: (step: string) => void
): Promise<{
  mergedEntries: JournalEntry[];
  downloadedMedia: MediaAsset[];
  summary: SyncSummary;
}> {
  validateConfig(config);
  const folder = cleanFolder(config.folder);
  const entriesPath = `${folder}/entries.json`;
  const mediaFolder = `${folder}/media`;

  onProgress?.('entries');
  const remoteFile = await getRemoteFile(config, entriesPath);
  let remoteEntries: JournalEntry[] = [];
  if (remoteFile) {
    try {
      const parsed = JSON.parse(base64ToUtf8(remoteFile.contentBase64)) as
        | RemoteEntriesFile
        | JournalEntry[];
      remoteEntries = Array.isArray(parsed) ? parsed : parsed.entries || [];
    } catch {
      remoteEntries = [];
    }
  }

  const localMap = new Map(localEntries.map((e) => [e.id, e]));
  const remoteMap = new Map(remoteEntries.map((e) => [e.id, e]));
  const allIds = new Set([...localMap.keys(), ...remoteMap.keys()]);

  const mergedEntries: JournalEntry[] = [];
  let pushedEntries = 0;
  let pulledEntries = 0;

  for (const id of allIds) {
    const loc = localMap.get(id);
    const rem = remoteMap.get(id);
    if (loc && !rem) {
      mergedEntries.push(loc);
      pushedEntries += 1;
    } else if (!loc && rem) {
      mergedEntries.push(rem);
      pulledEntries += 1;
    } else if (loc && rem) {
      const locTime = new Date(loc.updatedAt).getTime();
      const remTime = new Date(rem.updatedAt).getTime();
      if (remTime > locTime) {
        mergedEntries.push(rem);
        pulledEntries += 1;
      } else {
        mergedEntries.push(loc);
        if (locTime > remTime) pushedEntries += 1;
      }
    }
  }

  mergedEntries.sort(
    (a, b) => new Date(b.entryDate).getTime() - new Date(a.entryDate).getTime()
  );

  // Sync media referenced by active (non-deleted) entries
  const activePhotoIds = new Set<string>();
  for (const entry of mergedEntries) {
    if (!entry.deletedAt) {
      for (const pid of entry.photoIds || []) {
        activePhotoIds.add(pid);
      }
    }
  }

  onProgress?.('media');
  const remoteMediaNames = await listRemoteMediaFiles(config, mediaFolder);
  const downloadedMedia: MediaAsset[] = [];
  let uploadedMedia = 0;

  for (const photoId of activePhotoIds) {
    const fileName = `${photoId}.jpg`;
    const localAsset = localMediaMap[photoId];
    const existsRemote = remoteMediaNames.has(fileName);

    if (localAsset && !existsRemote) {
      const dataUrl = await ensureDataUrl(localAsset.dataUrl);
      const base64Body = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
      await putRemoteFile(
        config,
        `${mediaFolder}/${fileName}`,
        base64Body,
        `Lembar sync: add photo ${photoId}`
      );
      uploadedMedia += 1;
    } else if (!localAsset && existsRemote) {
      const remoteMedia = await getRemoteFile(config, `${mediaFolder}/${fileName}`);
      if (remoteMedia) {
        const cleanB64 = remoteMedia.contentBase64.replace(/\s/g, '');
        downloadedMedia.push({
          id: photoId,
          dataUrl: `data:image/jpeg;base64,${cleanB64}`,
          width: 1200,
          height: 900,
          createdAt: new Date().toISOString(),
        });
      }
    }
  }

  // Push merged entries.json if needed (first sync or local changes)
  if (!remoteFile || pushedEntries > 0 || uploadedMedia > 0) {
    onProgress?.('push');
    const payload: RemoteEntriesFile = {
      version: 1,
      updatedAt: new Date().toISOString(),
      entries: mergedEntries,
    };
    const encoded = utf8ToBase64(JSON.stringify(payload, null, 2));
    await putRemoteFile(
      config,
      entriesPath,
      encoded,
      `Lembar journal sync (${new Date().toISOString().slice(0, 16).replace('T', ' ')})`,
      remoteFile?.sha
    );
  }

  return {
    mergedEntries,
    downloadedMedia,
    summary: {
      pushedEntries,
      pulledEntries,
      uploadedMedia,
      downloadedMedia: downloadedMedia.length,
      syncedAt: new Date().toISOString(),
    },
  };
}

export async function buildBackupJson(
  entries: JournalEntry[],
  mediaMap: Record<string, MediaAsset>
): Promise<string> {
  const activeEntries = entries.filter((e) => !e.deletedAt);
  const embeddedMedia: MediaAsset[] = [];
  const seen = new Set<string>();
  for (const e of activeEntries) {
    for (const pid of e.photoIds) {
      if (!seen.has(pid) && mediaMap[pid]) {
        seen.add(pid);
        const asset = mediaMap[pid];
        const dataUrl = await ensureDataUrl(asset.dataUrl);
        embeddedMedia.push({ ...asset, dataUrl });
      }
    }
  }
  return JSON.stringify(
    {
      app: 'Lembar',
      version: 1,
      exportedAt: new Date().toISOString(),
      entries: activeEntries,
      media: embeddedMedia,
    },
    null,
    2
  );
}

export function buildMarkdownExport(entries: JournalEntry[]): string {
  const activeEntries = entries
    .filter((e) => !e.deletedAt)
    .sort((a, b) => new Date(b.entryDate).getTime() - new Date(a.entryDate).getTime());

  return activeEntries
    .map((e) => {
      const meta: string[] = [new Date(e.entryDate).toLocaleString()];
      if (e.mood) meta.push(`Mood: ${e.mood}`);
      if (e.location?.name) meta.push(`Location: ${e.location.name}`);
      if (e.weather) {
        meta.push(
          `Weather: ${e.weather.condition}${e.weather.tempC !== undefined ? ` (${e.weather.tempC}°C)` : ''}`
        );
      }
      if (e.tags.length > 0) meta.push(`Tags: ${e.tags.map((t) => `#${t}`).join(' ')}`);

      return `# ${e.title || 'Untitled'}\n\n_${meta.join(' · ')}_\n\n${e.content}\n`;
    })
    .join('\n---\n\n');
}

export function triggerFileDownload(content: string, fileName: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
