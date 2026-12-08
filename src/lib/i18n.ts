import type { Language, MoodType, WeatherCondition } from '../types';

export const MOOD_LIST: MoodType[] = [
  'radiant',
  'calm',
  'grateful',
  'reflective',
  'tired',
  'anxious',
];

export const WEATHER_LIST: WeatherCondition[] = [
  'sunny',
  'partly-cloudy',
  'cloudy',
  'rainy',
  'stormy',
  'misty',
  'clear-night',
];

const translations = {
  id: {
    appName: 'Lembar',
    nav: {
      timeline: 'Linimasa',
      calendar: 'Kalender',
      gallery: 'Galeri',
      onThisDay: 'Kenangan',
      settings: 'Pengaturan',
      write: 'Tulis',
      newEntry: 'Tulis Baru',
      tags: 'Tag',
      allEntries: 'Semua Catatan',
      favorites: 'Favorit',
      lockNow: 'Kunci Jurnal',
    },
    moods: {
      radiant: 'Bahagia',
      calm: 'Tenang',
      grateful: 'Bersyukur',
      reflective: 'Merenung',
      tired: 'Lelah',
      anxious: 'Gelisah',
    },
    weather: {
      sunny: 'Cerah',
      'partly-cloudy': 'Cerah Berawan',
      cloudy: 'Berawan',
      rainy: 'Hujan',
      stormy: 'Badai',
      misty: 'Berkabut',
      'clear-night': 'Malam Cerah',
    },
    timeline: {
      searchPlaceholder: 'Cari judul, isi, tag, atau lokasi...',
      filterAll: 'Semua',
      filterFavorites: 'Favorit',
      filterPhotos: 'Berfoto',
      filterMood: 'Mood',
      resetFilters: 'Reset Filter',
      entriesCount: (n: number) => `${n} catatan`,
      emptyTitle: 'Belum ada catatan',
      emptyBody: 'Mulai tuliskan pikiran, momen kecil, atau refleksi hari ini.',
      emptyFilterTitle: 'Tidak ada catatan yang cocok',
      emptyFilterBody: 'Coba ubah kata kunci pencarian atau hapus filter yang aktif.',
      untitled: 'Tanpa Judul',
      readTime: (min: number) => `${min} mnt baca`,
      words: (n: number) => `${n} kata`,
    },
    reader: {
      edit: 'Ubah',
      delete: 'Hapus',
      favorite: 'Favorit',
      unfavorite: 'Hapus Favorit',
      confirmDeleteTitle: 'Hapus catatan ini?',
      confirmDeleteDesc: 'Catatan akan dihapus dari jurnal lokal dan ikut terhapus saat sinkronisasi GitHub berikutnya.',
      cancel: 'Batal',
      confirmDelete: 'Ya, Hapus',
      selectEntryTitle: 'Pilih catatan untuk dibaca',
      selectEntryBody: 'Atau mulai lembar baru untuk mengabadikan hari ini.',
      back: 'Kembali',
      photosCount: (n: number) => `${n} foto`,
      updatedAt: 'Diperbarui',
    },
    editor: {
      newTitle: 'Lembar Baru',
      editTitle: 'Ubah Catatan',
      titlePlaceholder: 'Judul catatan hari ini...',
      contentPlaceholder: 'Mulai menulis dengan tenang... Mendukung format Markdown (**tebal**, *miring*, > kutipan, - [ ] daftar tugas).',
      save: 'Simpan',
      cancel: 'Batal',
      writeMode: 'Tulis',
      previewMode: 'Pratinjau',
      splitMode: 'Berdampingan',
      moodLabel: 'Suasana Hati',
      none: 'Tidak ada',
      dateLabel: 'Tanggal & Waktu',
      locationLabel: 'Lokasi',
      locationPlaceholder: 'Ketik kota atau tempat...',
      weatherLabel: 'Cuaca',
      tempPlaceholder: '°C',
      detectAuto: 'Deteksi Otomatis',
      detecting: 'Mendeteksi...',
      detectFailed: 'Gagal mendeteksi lokasi atau cuaca otomatis. Kamu tetap bisa mengisinya manual.',
      tagsLabel: 'Tag',
      tagsPlaceholder: 'Tambah tag lalu tekan Enter...',
      photosLabel: 'Lampiran Foto',
      addPhotos: 'Tambah Foto',
      dropPhotosHint: 'Pilih atau seret foto ke sini (otomatis dikompresi agar ringan)',
      compressing: 'Memproses foto...',
      removePhoto: 'Hapus foto',
      draftSaved: 'Draf tersimpan',
      toolbar: {
        h2: 'Subjudul',
        bold: 'Tebal',
        italic: 'Miring',
        quote: 'Kutipan',
        bullet: 'Daftar',
        checklist: 'Tugas',
        code: 'Kode',
        divider: 'Garis Pemisah',
      },
      previewEmpty: 'Pratinjau akan muncul saat kamu mulai menulis.',
    },
    calendar: {
      title: 'Kalender Jurnal',
      today: 'Hari Ini',
      writeForDate: 'Tulis untuk Tanggal Ini',
      noEntriesForDay: 'Belum ada catatan pada tanggal ini.',
      entriesOnDay: (n: number) => `${n} catatan pada tanggal ini`,
      weekdays: ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'],
    },
    gallery: {
      title: 'Galeri Foto',
      subtitle: (n: number) => `${n} foto tersimpan dari seluruh catatan`,
      emptyTitle: 'Galeri foto masih kosong',
      emptyBody: 'Lampirkan foto saat menulis catatan untuk melihatnya tersusun rapi di sini.',
      openEntry: 'Buka Catatan',
      close: 'Tutup',
    },
    onThisDay: {
      title: 'Hari Ini di Masa Lalu',
      subtitle: 'Menelusuri kembali catatan yang ditulis pada tanggal yang sama di tahun-tahun sebelumnya.',
      yearsAgo: (y: number) => `${y} tahun lalu`,
      emptyTitle: 'Belum ada kenangan di tanggal ini pada tahun sebelumnya',
      emptyBody: 'Teruslah menulis hari ini agar tahun depan kenangan ini hadir kembali di sini.',
      recentSection: 'Kilas Balik Terbaru',
      recentSubtitle: 'Beberapa catatan pilihan dari arsip jurnalmu.',
    },
    settings: {
      title: 'Pengaturan & Sinkronisasi',
      subtitle: 'Atur tampilan, bahasa, kunci privasi, sinkronisasi GitHub privat, dan cadangan data.',
      appearanceTitle: 'Tampilan & Bahasa',
      themeLabel: 'Tema',
      themeLight: 'Terang',
      themeDark: 'Gelap',
      themeSystem: 'Sistem',
      languageLabel: 'Bahasa Antarmuka',
      privacyTitle: 'Kunci Privasi (Passcode / PIN)',
      privacyDesc: 'Lindungi jurnal dengan PIN 4–6 digit yang di-hash secara lokal menggunakan Web Crypto SHA-256.',
      pinActive: 'Kunci PIN aktif',
      pinInactive: 'Kunci PIN nonaktif',
      setPin: 'Aktifkan PIN',
      changePin: 'Ubah PIN',
      disablePin: 'Nonaktifkan PIN',
      newPinPlaceholder: 'Masukkan 4–6 digit PIN',
      confirmPinPlaceholder: 'Ulangi PIN yang sama',
      pinMismatch: 'PIN konfirmasi tidak cocok.',
      pinInvalid: 'PIN harus berupa 4 hingga 6 angka.',
      autoLockLabel: 'Kunci otomatis saat tidak aktif',
      autoLockOff: 'Mati',
      autoLockMins: (m: number) => `${m} menit`,
      savePin: 'Simpan PIN',
      githubTitle: 'Sinkronisasi GitHub Repo Privat',
      githubDesc: 'Simpan dan sinkronkan seluruh teks serta foto jurnal langsung ke repositori GitHub privat milikmu dari GitHub Pages.',
      ownerLabel: 'Username / Owner GitHub',
      repoLabel: 'Nama Repositori Privat',
      branchLabel: 'Branch',
      folderLabel: 'Folder Data di Repo',
      tokenLabel: 'Fine-Grained Personal Access Token (PAT)',
      tokenPlaceholder: 'github_pat_... atau ghp_...',
      tokenNote: 'Token hanya disimpan di browser lokal perangkat ini (localStorage) dan tidak pernah dikirim ke server lain selain api.github.com.',
      testConnection: 'Uji Koneksi',
      testing: 'Menguji...',
      syncNow: 'Sync Sekarang',
      syncing: 'Menyinkronkan...',
      lastSynced: 'Terakhir sinkron',
      neverSynced: 'Belum pernah disinkronkan',
      saveConfig: 'Simpan Konfigurasi',
      howToGuideTitle: 'Panduan singkat setup GitHub PAT & Pages',
      howToSteps: [
        'Buat repositori privat di GitHub untuk menyimpan data jurnal (bisa repo terpisah atau repo yang sama dengan GitHub Pages privat).',
        'Buka GitHub Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token.',
        'Pilih hanya repositori jurnal tersebut, lalu berikan izin Repository permissions → Contents: Read and write.',
        'Salin token ke kolom di atas, tekan Uji Koneksi, lalu tekan Sync Sekarang untuk mulai menyinkronkan antar perangkat.',
      ],
      backupTitle: 'Cadangan & Portabilitas Data',
      backupDesc: 'Unduh seluruh jurnal beserta foto sebagai berkas JSON, ekspor teks Markdown, atau pulihkan dari berkas cadangan.',
      exportJson: 'Ekspor Backup JSON',
      exportMarkdown: 'Ekspor Markdown (.md)',
      importJson: 'Impor Backup JSON',
      storageStats: (entries: number, photos: number) => `${entries} catatan aktif · ${photos} foto tersimpan lokal`,
      syncErrors: {
        missingFields: 'Lengkapi Owner, Nama Repositori, Branch, dan Token terlebih dahulu.',
        401: 'Token tidak valid atau sudah kedaluwarsa (401). Periksa kembali PAT kamu.',
        403: 'Akses ditolak (403). Pastikan token memiliki izin Contents: Read and write pada repositori ini.',
        404: 'Repositori atau branch tidak ditemukan (404). Pastikan nama owner, repo, dan branch sudah tepat serta repo memiliki minimal 1 commit.',
        409: 'Terjadi konflik versi di GitHub (409). Silakan tekan Sync Sekarang sekali lagi.',
        network: 'Gagal terhubung ke GitHub API. Periksa koneksi internet kamu.',
      },
      connectionOk: (isPrivate: boolean) =>
        isPrivate
          ? 'Terhubung ke repositori privat GitHub dengan sukses.'
          : 'Terhubung ke repositori GitHub (catatan: repositori ini bersifat publik).',
    },
    lock: {
      title: 'Jurnal Terkunci',
      subtitle: 'Masukkan PIN untuk membuka catatan pribadimu.',
      wrongPin: 'PIN salah. Coba lagi.',
      unlock: 'Buka Kunci',
      forgotHint: 'Lupa PIN? Kamu bisa mereset kunci PIN tanpa menghapus catatan lokal.',
      resetPinLink: 'Reset Kunci PIN',
      confirmReset: 'Konfirmasi Reset PIN',
      cancelReset: 'Batal',
    },
    toast: {
      entrySaved: 'Catatan tersimpan.',
      entryDeleted: 'Catatan dihapus.',
      pinEnabled: 'Kunci PIN diaktifkan.',
      pinDisabled: 'Kunci PIN dinonaktifkan.',
      configSaved: 'Konfigurasi GitHub tersimpan.',
      syncDone: (pushed: number, pulled: number) =>
        `Sinkronisasi selesai · ${pushed} dikirim, ${pulled} diterima.`,
      exportDone: 'Berkas cadangan berhasil diunduh.',
      importDone: (count: number) => `Berhasil mengimpor ${count} catatan.`,
      importError: 'Berkas backup JSON tidak valid.',
    },
  },
  en: {
    appName: 'Lembar',
    nav: {
      timeline: 'Timeline',
      calendar: 'Calendar',
      gallery: 'Gallery',
      onThisDay: 'On This Day',
      settings: 'Settings',
      write: 'Write',
      newEntry: 'New Entry',
      tags: 'Tags',
      allEntries: 'All Entries',
      favorites: 'Favorites',
      lockNow: 'Lock Journal',
    },
    moods: {
      radiant: 'Radiant',
      calm: 'Calm',
      grateful: 'Grateful',
      reflective: 'Reflective',
      tired: 'Tired',
      anxious: 'Anxious',
    },
    weather: {
      sunny: 'Sunny',
      'partly-cloudy': 'Partly Cloudy',
      cloudy: 'Cloudy',
      rainy: 'Rainy',
      stormy: 'Stormy',
      misty: 'Misty',
      'clear-night': 'Clear Night',
    },
    timeline: {
      searchPlaceholder: 'Search title, content, tags, or location...',
      filterAll: 'All',
      filterFavorites: 'Favorites',
      filterPhotos: 'Photos',
      filterMood: 'Mood',
      resetFilters: 'Reset Filters',
      entriesCount: (n: number) => `${n} ${n === 1 ? 'entry' : 'entries'}`,
      emptyTitle: 'No entries yet',
      emptyBody: 'Start capturing your thoughts, quiet moments, or daily reflections.',
      emptyFilterTitle: 'No matching entries',
      emptyFilterBody: 'Try adjusting your search keywords or clearing active filters.',
      untitled: 'Untitled Entry',
      readTime: (min: number) => `${min} min read`,
      words: (n: number) => `${n} ${n === 1 ? 'word' : 'words'}`,
    },
    reader: {
      edit: 'Edit',
      delete: 'Delete',
      favorite: 'Favorite',
      unfavorite: 'Remove Favorite',
      confirmDeleteTitle: 'Delete this entry?',
      confirmDeleteDesc: 'This entry will be removed locally and synced as deleted on your next GitHub sync.',
      cancel: 'Cancel',
      confirmDelete: 'Yes, Delete',
      selectEntryTitle: 'Select an entry to read',
      selectEntryBody: 'Or open a fresh page to write about today.',
      back: 'Back',
      photosCount: (n: number) => `${n} ${n === 1 ? 'photo' : 'photos'}`,
      updatedAt: 'Updated',
    },
    editor: {
      newTitle: 'New Entry',
      editTitle: 'Edit Entry',
      titlePlaceholder: 'Title your entry...',
      contentPlaceholder: 'Write freely... Supports Markdown (**bold**, *italic*, > quote, - [ ] checklist).',
      save: 'Save',
      cancel: 'Cancel',
      writeMode: 'Write',
      previewMode: 'Preview',
      splitMode: 'Split',
      moodLabel: 'Mood',
      none: 'None',
      dateLabel: 'Date & Time',
      locationLabel: 'Location',
      locationPlaceholder: 'City or place name...',
      weatherLabel: 'Weather',
      tempPlaceholder: '°C',
      detectAuto: 'Auto-Detect',
      detecting: 'Detecting...',
      detectFailed: 'Could not auto-detect location or weather. You can enter them manually.',
      tagsLabel: 'Tags',
      tagsPlaceholder: 'Add a tag and press Enter...',
      photosLabel: 'Photo Attachments',
      addPhotos: 'Add Photos',
      dropPhotosHint: 'Choose or drag photos here (automatically compressed for fast sync)',
      compressing: 'Processing photos...',
      removePhoto: 'Remove photo',
      draftSaved: 'Draft saved',
      toolbar: {
        h2: 'Heading',
        bold: 'Bold',
        italic: 'Italic',
        quote: 'Quote',
        bullet: 'Bullet List',
        checklist: 'Checklist',
        code: 'Code',
        divider: 'Divider',
      },
      previewEmpty: 'Your live preview will appear as you write.',
    },
    calendar: {
      title: 'Journal Calendar',
      today: 'Today',
      writeForDate: 'Write for This Date',
      noEntriesForDay: 'No entries written on this date.',
      entriesOnDay: (n: number) => `${n} ${n === 1 ? 'entry' : 'entries'} on this date`,
      weekdays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    },
    gallery: {
      title: 'Photo Gallery',
      subtitle: (n: number) => `${n} ${n === 1 ? 'photo' : 'photos'} collected across your journal`,
      emptyTitle: 'Your photo gallery is empty',
      emptyBody: 'Attach photos to your journal entries to browse them here.',
      openEntry: 'Open Entry',
      close: 'Close',
    },
    onThisDay: {
      title: 'On This Day',
      subtitle: 'Revisit entries written on this exact date in previous years.',
      yearsAgo: (y: number) => `${y} ${y === 1 ? 'year' : 'years'} ago`,
      emptyTitle: 'No memories from this date in previous years yet',
      emptyBody: 'Write today so your future self has a memory waiting here next year.',
      recentSection: 'Recent Highlights',
      recentSubtitle: 'Selected entries from your journal archive.',
    },
    settings: {
      title: 'Settings & Sync',
      subtitle: 'Customize appearance, language, privacy passcode, private GitHub sync, and offline backups.',
      appearanceTitle: 'Appearance & Language',
      themeLabel: 'Theme',
      themeLight: 'Light',
      themeDark: 'Dark',
      themeSystem: 'System',
      languageLabel: 'Interface Language',
      privacyTitle: 'Privacy Lock (Passcode / PIN)',
      privacyDesc: 'Protect your journal with a 4–6 digit PIN hashed locally via Web Crypto SHA-256.',
      pinActive: 'PIN lock enabled',
      pinInactive: 'PIN lock disabled',
      setPin: 'Enable PIN',
      changePin: 'Change PIN',
      disablePin: 'Disable PIN',
      newPinPlaceholder: 'Enter 4–6 digit PIN',
      confirmPinPlaceholder: 'Confirm PIN',
      pinMismatch: 'Confirmation PIN does not match.',
      pinInvalid: 'PIN must be 4 to 6 numeric digits.',
      autoLockLabel: 'Auto-lock after inactivity',
      autoLockOff: 'Off',
      autoLockMins: (m: number) => `${m} min`,
      savePin: 'Save PIN',
      githubTitle: 'Private GitHub Repo Sync',
      githubDesc: 'Sync all journal entries and compressed photos directly to your own private GitHub repository from GitHub Pages.',
      ownerLabel: 'GitHub Username / Owner',
      repoLabel: 'Private Repository Name',
      branchLabel: 'Branch',
      folderLabel: 'Data Folder Path',
      tokenLabel: 'Fine-Grained Personal Access Token (PAT)',
      tokenPlaceholder: 'github_pat_... or ghp_...',
      tokenNote: 'Stored strictly in this browser (localStorage) and sent directly only to api.github.com.',
      testConnection: 'Test Connection',
      testing: 'Testing...',
      syncNow: 'Sync Now',
      syncing: 'Syncing...',
      lastSynced: 'Last synced',
      neverSynced: 'Not synced yet',
      saveConfig: 'Save Configuration',
      howToGuideTitle: 'Quick setup guide for GitHub PAT & Pages',
      howToSteps: [
        'Create a private GitHub repository to hold your journal data (separate repo or the same private GitHub Pages repo).',
        'Go to GitHub Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token.',
        'Scope it to that repository only, and grant Repository permissions → Contents: Read and write.',
        'Paste your token above, click Test Connection, then click Sync Now to sync across desktop and mobile.',
      ],
      backupTitle: 'Backup & Data Portability',
      backupDesc: 'Download your complete journal including photos as JSON, export Markdown text, or restore from a backup file.',
      exportJson: 'Export JSON Backup',
      exportMarkdown: 'Export Markdown (.md)',
      importJson: 'Import JSON Backup',
      storageStats: (entries: number, photos: number) => `${entries} active entries · ${photos} photos stored locally`,
      syncErrors: {
        missingFields: 'Please fill in Owner, Repository, Branch, and Token first.',
        401: 'Invalid or expired token (401). Please double-check your PAT.',
        403: 'Permission denied (403). Ensure the token has Contents: Read and write access on this repository.',
        404: 'Repository or branch not found (404). Verify owner, repo, branch, and that the repo has at least one commit.',
        409: 'GitHub version conflict (409). Please press Sync Now again.',
        network: 'Could not reach GitHub API. Check your internet connection.',
      },
      connectionOk: (isPrivate: boolean) =>
        isPrivate
          ? 'Connected to your private GitHub repository.'
          : 'Connected to GitHub repository (note: this repository is currently public).',
    },
    lock: {
      title: 'Journal Locked',
      subtitle: 'Enter your PIN to unlock your private pages.',
      wrongPin: 'Incorrect PIN. Please try again.',
      unlock: 'Unlock',
      forgotHint: 'Forgot PIN? You can reset the lock without deleting local entries.',
      resetPinLink: 'Reset PIN Lock',
      confirmReset: 'Confirm Reset PIN',
      cancelReset: 'Cancel',
    },
    toast: {
      entrySaved: 'Entry saved.',
      entryDeleted: 'Entry deleted.',
      pinEnabled: 'PIN lock enabled.',
      pinDisabled: 'PIN lock disabled.',
      configSaved: 'GitHub configuration saved.',
      syncDone: (pushed: number, pulled: number) =>
        `Sync complete · ${pushed} pushed, ${pulled} pulled.`,
      exportDone: 'Backup file downloaded.',
      importDone: (count: number) => `Imported ${count} entries.`,
      importError: 'Invalid JSON backup file.',
    },
  },
} as const;

export type TranslationDict = (typeof translations)[Language];

export function getT(lang: Language) {
  return translations[lang];
}

export function getLocale(lang: Language): string {
  return lang === 'id' ? 'id-ID' : 'en-US';
}

export function formatMonthYear(dateIso: string, lang: Language): string {
  const date = new Date(dateIso);
  return new Intl.DateTimeFormat(getLocale(lang), {
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function formatFullDate(dateIso: string, lang: Language): string {
  const date = new Date(dateIso);
  return new Intl.DateTimeFormat(getLocale(lang), {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function formatShortDate(dateIso: string, lang: Language): string {
  const date = new Date(dateIso);
  return new Intl.DateTimeFormat(getLocale(lang), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatTime(dateIso: string, lang: Language): string {
  const date = new Date(dateIso);
  return new Intl.DateTimeFormat(getLocale(lang), {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

export function formatDayNumber(dateIso: string): string {
  return String(new Date(dateIso).getDate()).padStart(2, '0');
}

export function formatWeekdayShort(dateIso: string, lang: Language): string {
  return new Intl.DateTimeFormat(getLocale(lang), { weekday: 'short' }).format(
    new Date(dateIso)
  );
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function estimateReadMinutes(text: string): number {
  const words = countWords(text);
  return Math.max(1, Math.ceil(words / 200));
}
