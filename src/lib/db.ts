import type { JournalEntry, MediaAsset } from '../types';
import coffeeImg from '../assets/images/journal_morning_coffee_1796994953088.jpg';
import hillsImg from '../assets/images/journal_misty_hills_1796994953121.jpg';
import rainyImg from '../assets/images/journal_rainy_window_1796994957332.jpg';

const DB_NAME = 'lembar_journal_db';
const DB_VERSION = 1;
const STORE_ENTRIES = 'entries';
const STORE_MEDIA = 'media';
const SEED_FLAG = 'lembar_seeded_v1';

let dbPromise: Promise<IDBDatabase | null> | null = null;
const memoryEntries = new Map<string, JournalEntry>();
const memoryMedia = new Map<string, MediaAsset>();

function openDb(): Promise<IDBDatabase | null> {
  if (dbPromise) return dbPromise;
  if (typeof indexedDB === 'undefined') {
    dbPromise = Promise.resolve(null);
    return dbPromise;
  }
  dbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_ENTRIES)) {
          db.createObjectStore(STORE_ENTRIES, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_MEDIA)) {
          db.createObjectStore(STORE_MEDIA, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}

function runTx<T, F = T>(
  storeName: string,
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>,
  fallback: () => F
): Promise<T | F> {
  return openDb().then((db) => {
    if (!db) return fallback();
    return new Promise<T | F>((resolve) => {
      try {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        const req = action(store);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(fallback());
      } catch {
        resolve(fallback());
      }
    });
  });
}

export async function getAllEntries(): Promise<JournalEntry[]> {
  const all = await runTx<JournalEntry[]>(
    STORE_ENTRIES,
    'readonly',
    (store) => store.getAll(),
    () => Array.from(memoryEntries.values())
  );
  return all.sort(
    (a, b) => new Date(b.entryDate).getTime() - new Date(a.entryDate).getTime()
  );
}

export async function saveEntry(entry: JournalEntry): Promise<void> {
  memoryEntries.set(entry.id, entry);
  await runTx(
    STORE_ENTRIES,
    'readwrite',
    (store) => store.put(entry),
    () => undefined
  );
}

export async function saveEntriesBulk(entries: JournalEntry[]): Promise<void> {
  for (const entry of entries) memoryEntries.set(entry.id, entry);
  const db = await openDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_ENTRIES, 'readwrite');
      const store = tx.objectStore(STORE_ENTRIES);
      for (const entry of entries) {
        store.put(entry);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function getAllMedia(): Promise<MediaAsset[]> {
  return runTx<MediaAsset[]>(
    STORE_MEDIA,
    'readonly',
    (store) => store.getAll(),
    () => Array.from(memoryMedia.values())
  );
}

export async function saveMedia(asset: MediaAsset): Promise<void> {
  memoryMedia.set(asset.id, asset);
  await runTx(
    STORE_MEDIA,
    'readwrite',
    (store) => store.put(asset),
    () => undefined
  );
}

export async function saveMediaBulk(assets: MediaAsset[]): Promise<void> {
  for (const asset of assets) memoryMedia.set(asset.id, asset);
  const db = await openDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_MEDIA, 'readwrite');
      const store = tx.objectStore(STORE_MEDIA);
      for (const asset of assets) {
        store.put(asset);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function deleteMedia(id: string): Promise<void> {
  memoryMedia.delete(id);
  await runTx(
    STORE_MEDIA,
    'readwrite',
    (store) => store.delete(id),
    () => undefined
  );
}

export function createId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().slice(0, 12)
      : Math.random().toString(36).slice(2, 12);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export async function compressImageFile(
  file: File,
  maxDimension = 1600,
  quality = 0.82
): Promise<MediaAsset> {
  const dataUrlRaw = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Failed to decode image'));
    el.src = dataUrlRaw;
  });

  let { width, height } = img;
  if (width > maxDimension || height > maxDimension) {
    const ratio = Math.min(maxDimension / width, maxDimension / height);
    width = Math.round(width * ratio);
    height = Math.round(height * ratio);
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return {
      id: createId('img'),
      dataUrl: dataUrlRaw,
      width,
      height,
      createdAt: new Date().toISOString(),
    };
  }

  ctx.drawImage(img, 0, 0, width, height);
  const compressed = canvas.toDataURL('image/jpeg', quality);

  return {
    id: createId('img'),
    dataUrl: compressed,
    width,
    height,
    createdAt: new Date().toISOString(),
  };
}

export async function ensureDataUrl(urlOrData: string): Promise<string> {
  if (urlOrData.startsWith('data:')) return urlOrData;
  const res = await fetch(urlOrData);
  const blob = await res.blob();
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export async function seedStarterEntriesIfNeeded(): Promise<void> {
  try {
    if (localStorage.getItem(SEED_FLAG) === '1') return;
    const existing = await getAllEntries();
    if (existing.length > 0) {
      localStorage.setItem(SEED_FLAG, '1');
      return;
    }

    const now = new Date();
    const todayMorning = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      8,
      15
    );
    const threeDaysAgo = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - 3,
      6,
      40
    );
    const oneYearAgoToday = new Date(
      now.getFullYear() - 1,
      now.getMonth(),
      now.getDate(),
      21,
      20
    );

    const mediaAssets: MediaAsset[] = [
      {
        id: 'sample_img_coffee',
        dataUrl: coffeeImg,
        width: 1200,
        height: 900,
        createdAt: todayMorning.toISOString(),
        caption: 'Kopi pagi dan meja kerja',
      },
      {
        id: 'sample_img_hills',
        dataUrl: hillsImg,
        width: 1200,
        height: 900,
        createdAt: threeDaysAgo.toISOString(),
        caption: 'Kabut pagi di jalur pinus',
      },
      {
        id: 'sample_img_rain',
        dataUrl: rainyImg,
        width: 1200,
        height: 900,
        createdAt: oneYearAgoToday.toISOString(),
        caption: 'Hujan malam di balik jendela',
      },
    ];

    const entries: JournalEntry[] = [
      {
        id: 'sample_entry_today',
        title: 'Memulai halaman baru di pagi yang tenang',
        content: `Pagi ini terasa lebih pelan dari biasanya. Seduhan kopi pertama masih mengepul saat cahaya matahari menyentuh pinggir meja kayu.

> Menulis bukan tentang merangkai kalimat yang sempurna, melainkan memberi ruang agar pikiran yang riuh bisa duduk dengan tenang.

Beberapa hal kecil yang ingin kujaga minggu ini:

- [x] Menyeduh kopi sendiri sebelum membuka notifikasi
- [x] Menyiapkan ruang jurnal pribadi yang sinkron ke GitHub privat
- [ ] Berjalan kaki sore minimal 20 menit tanpa ponsel

Catatan contoh ini bisa kamu ubah atau hapus kapan saja.`,
        entryDate: todayMorning.toISOString(),
        createdAt: todayMorning.toISOString(),
        updatedAt: todayMorning.toISOString(),
        mood: 'calm',
        tags: ['refleksi', 'pagi', 'rutinitas'],
        location: { name: 'Bandung, Jawa Barat' },
        weather: { condition: 'partly-cloudy', tempC: 23 },
        photoIds: ['sample_img_coffee'],
        isFavorite: false,
      },
      {
        id: 'sample_entry_hills',
        title: 'Langkah pagi menembus kabut pinus',
        content: `Berangkat sebelum pukul enam ternyata selalu terbayar lunas. Udara dingin di bawah pepohonan pinus membuat kepala terasa ringan, seolah seluruh penat pekan lalu tertinggal di awal jalan setapak.

### Hal yang paling kuingat
1. Suara ranting basah yang terinjak pelan di jalur tanah.
2. Sinar keemasan tipis yang perlahan membuka lembah berkabut.
3. Rasa hangat saat berhenti sejenak untuk menarik napas panjang.

Semoga bisa kembali ke jalur ini lagi sebelum musim hujan memuncak.`,
        entryDate: threeDaysAgo.toISOString(),
        createdAt: threeDaysAgo.toISOString(),
        updatedAt: threeDaysAgo.toISOString(),
        mood: 'grateful',
        tags: ['perjalanan', 'alam', 'akhir-pekan'],
        location: { name: 'Lembang, Jawa Barat' },
        weather: { condition: 'misty', tempC: 18 },
        photoIds: ['sample_img_hills'],
        isFavorite: true,
      },
      {
        id: 'sample_entry_anniversary',
        title: 'Hujan malam dan catatan akhir hari',
        content: `Hujan turun sejak petang tanpa tanda-tanda berhenti. Dari balik jendela kayu, lampu jalan terlihat pecah menjadi titik-titik hangat di kaca yang basah.

Hari ini sebenarnya cukup melelahkan, tetapi menutup hari dengan lampu meja yang redup dan beberapa paragraf jujur terasa seperti menekan tombol jeda.

*Catatan untuk diriku setahun dari sekarang:* jangan lupa merayakan kemajuan kecil yang hari ini tampak biasa saja.`,
        entryDate: oneYearAgoToday.toISOString(),
        createdAt: oneYearAgoToday.toISOString(),
        updatedAt: oneYearAgoToday.toISOString(),
        mood: 'reflective',
        tags: ['hujan', 'malam', 'refleksi'],
        location: { name: 'Jakarta Selatan' },
        weather: { condition: 'rainy', tempC: 25 },
        photoIds: ['sample_img_rain'],
        isFavorite: true,
      },
    ];

    await saveMediaBulk(mediaAssets);
    await saveEntriesBulk(entries);
    localStorage.setItem(SEED_FLAG, '1');
  } catch {
    // Non-fatal if storage is blocked
  }
}
