export type MoodType =
  | 'radiant'
  | 'calm'
  | 'grateful'
  | 'reflective'
  | 'tired'
  | 'anxious';

export type WeatherCondition =
  | 'sunny'
  | 'partly-cloudy'
  | 'cloudy'
  | 'rainy'
  | 'stormy'
  | 'misty'
  | 'clear-night';

export type Language = 'id' | 'en';

export type ThemeMode = 'light' | 'dark' | 'system';

export type NavView = 'timeline' | 'calendar' | 'gallery' | 'on-this-day' | 'settings';

export interface EntryLocation {
  name: string;
  lat?: number;
  lng?: number;
}

export interface EntryWeather {
  condition: WeatherCondition;
  tempC?: number;
}

export interface JournalEntry {
  id: string;
  title: string;
  content: string;
  entryDate: string; // ISO string
  createdAt: string; // ISO string
  updatedAt: string; // ISO string
  mood?: MoodType;
  tags: string[];
  location?: EntryLocation;
  weather?: EntryWeather;
  photoIds: string[];
  isFavorite: boolean;
  deletedAt?: string;
}

export interface MediaAsset {
  id: string;
  dataUrl: string;
  width: number;
  height: number;
  createdAt: string;
  caption?: string;
}

export interface PinConfig {
  enabled: boolean;
  hash: string;
  salt: string;
  autoLockMinutes: number; // 0 = off, 1, 5, 15
}

export interface GitHubSyncConfig {
  owner: string;
  repo: string;
  branch: string;
  folder: string;
  token: string;
  lastSyncedAt?: string;
}

export interface SyncSummary {
  pushedEntries: number;
  pulledEntries: number;
  uploadedMedia: number;
  downloadedMedia: number;
  syncedAt: string;
}

export interface FilterState {
  search: string;
  mood: MoodType | 'all';
  tag: string | null;
  favoritesOnly: boolean;
  withPhotosOnly: boolean;
}

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'default' | 'success' | 'error';
}
