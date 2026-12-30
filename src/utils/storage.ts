import {
  DEFAULT_CATEGORIES,
  DEFAULT_SITE_CONTENT,
  DEFAULT_TAGS,
  SEED_EXAM_CONFIGS,
  SEED_QUESTIONS,
  SEED_UPLOADED_FILES,
} from '../data/seedData';
import type {
  ExamConfig,
  Question,
  SiteContentConfig,
  UploadedFileRecord,
} from '../types/quiz';
import {
  buildDefaultHotlineSections,
  buildDefaultTeamTracks,
  getQuestionCategories,
} from './examGenerator';

const QUESTIONS_KEY = 'evn_elearning_questions_v1';
const EXAM_CONFIGS_KEY = 'evn_elearning_exam_configs_v1';
const CATEGORIES_KEY = 'evn_elearning_categories_v1';
const TAGS_KEY = 'evn_elearning_tags_v1';
const SITE_CONTENT_KEY = 'evn_elearning_site_content_v1';
const UPLOADED_FILES_KEY = 'evn_elearning_uploaded_files_v1';
const ADMIN_AUTH_KEY = 'evn_elearning_admin_session_v1';

const IDB_NAME = 'evn_elearning_idb_v1';
const IDB_STORE = 'kv';
const IDB_MARKER = '__IDB__';

function openIdb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbGet<T>(key: string): Promise<T | undefined> {
  const db = await openIdb();
  if (!db) return undefined;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(key);
      req.onsuccess = () => resolve(req.result as T | undefined);
      req.onerror = () => resolve(undefined);
    } catch {
      resolve(undefined);
    }
  });
}

async function idbSet(key: string, value: unknown): Promise<boolean> {
  const db = await openIdb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      store.put(value, key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

const STORAGE_SAVE_LISTENERS = new Set<(section: 'settings' | 'questions') => void>();
let suppressStorageNotifyDepth = 0;

export type StorageSaveSection = 'settings' | 'questions';

export function subscribeStorageSave(
  listener: (section: StorageSaveSection) => void
): () => void {
  STORAGE_SAVE_LISTENERS.add(listener);
  return () => {
    STORAGE_SAVE_LISTENERS.delete(listener);
  };
}

export function runWithoutStorageNotify(fn: () => void): void {
  suppressStorageNotifyDepth++;
  try {
    fn();
  } finally {
    suppressStorageNotifyDepth = Math.max(0, suppressStorageNotifyDepth - 1);
  }
}

function notifyStorageSave(section: StorageSaveSection): void {
  if (suppressStorageNotifyDepth > 0) return;
  for (const listener of STORAGE_SAVE_LISTENERS) {
    listener(section);
  }
}

function persistKey(key: string, value: unknown): boolean {
  void idbSet(key, value);
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    // Exceeded localStorage ~5MB quota (e.g. 5,000-10,000+ questions or large media):
    // store marker so sync loaders know authoritative copy lives in IndexedDB.
    try {
      localStorage.removeItem(key);
      localStorage.setItem(key, IDB_MARKER);
      return true;
    } catch {
      return typeof indexedDB !== 'undefined';
    }
  }
}

const LEGACY_SEED_IDS = new Set(
  Array.from({ length: 20 }, (_, i) => `q-${String(i + 1).padStart(2, '0')}`)
);
const LEGACY_SEED_CATEGORIES = new Set([
  'An toàn điện',
  'Vận hành lưới điện',
  'Thiết bị & Trạm biến áp',
  'Quy trình & Pháp chế EVN',
]);
const LEGACY_SEED_TAGS = new Set([
  'Giữ bậc',
  'Nâng bậc',
  'Bậc 3 lên 4',
  'Bậc 4 lên 5',
]);

let legacySeedQuestionsUpgraded = false;

function isLegacySeedQuestions(items: unknown): items is Question[] {
  return (
    Array.isArray(items) &&
    items.length > 0 &&
    items.length <= 20 &&
    items.every(
      (item) =>
        item !== null &&
        typeof item === 'object' &&
        typeof (item as { id?: unknown }).id === 'string' &&
        LEGACY_SEED_IDS.has((item as { id: string }).id)
    )
  );
}

function isLegacyStringList(
  items: string[],
  legacySet: Set<string>
): boolean {
  return (
    items.length > 0 &&
    items.length <= legacySet.size &&
    items.every((item) => legacySet.has(item))
  );
}

export function loadQuestions(): Question[] {
  try {
    const raw = localStorage.getItem(QUESTIONS_KEY);
    if (raw === IDB_MARKER) {
      return [];
    }
    if (!raw) {
      persistKey(QUESTIONS_KEY, SEED_QUESTIONS);
      return SEED_QUESTIONS;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      persistKey(QUESTIONS_KEY, SEED_QUESTIONS);
      return SEED_QUESTIONS;
    }
    if (isLegacySeedQuestions(parsed)) {
      legacySeedQuestionsUpgraded = true;
      persistKey(QUESTIONS_KEY, SEED_QUESTIONS);
      return SEED_QUESTIONS;
    }
    return parsed;
  } catch {
    return SEED_QUESTIONS;
  }
}

export function saveQuestions(questions: Question[]): void {
  persistKey(QUESTIONS_KEY, questions);
  notifyStorageSave('questions');
}

export function normalizeExamConfigs(configs: ExamConfig[]): ExamConfig[] {
  return configs.map((cfg) => {
    const lowerName = cfg.name.toLowerCase();
    const isRankExam =
      lowerName.includes('giữ bậc') || lowerName.includes('nâng bậc');
    if (!isRankExam) return cfg;

    const baseTracks =
      cfg.tracks !== undefined ? cfg.tracks : buildDefaultTeamTracks(cfg);

    const normalizedTracks = baseTracks.map((tr) => {
      const isHotlineTrack =
        tr.id === 'track-hotline' ||
        tr.name.toLowerCase().includes('điện nóng') ||
        tr.name.toLowerCase().includes('hotline');

      if (!isHotlineTrack || (tr.sections && tr.sections.length > 0)) {
        return tr;
      }

      return {
        ...tr,
        description:
          'Cuộc thi chia 2 phần: Phần 1 gồm 20 câu Hotline (trộn mỗi lần thi) và Phần 2 gồm Lý thuyết kỹ thuật & Bài tập kỹ thuật.',
        sections: buildDefaultHotlineSections(cfg, tr),
      };
    });

    return {
      ...cfg,
      tracks: normalizedTracks,
    };
  });
}

export function loadExamConfigs(): ExamConfig[] {
  try {
    const raw = localStorage.getItem(EXAM_CONFIGS_KEY);
    if (raw === IDB_MARKER) return [];
    if (!raw) {
      persistKey(EXAM_CONFIGS_KEY, SEED_EXAM_CONFIGS);
      return SEED_EXAM_CONFIGS;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      persistKey(EXAM_CONFIGS_KEY, SEED_EXAM_CONFIGS);
      return SEED_EXAM_CONFIGS;
    }
    return normalizeExamConfigs(parsed);
  } catch {
    return SEED_EXAM_CONFIGS;
  }
}

export function saveExamConfigs(configs: ExamConfig[]): void {
  persistKey(EXAM_CONFIGS_KEY, configs);
  notifyStorageSave('settings');
}

function mergeOrderedWithDefaults(
  defaults: string[],
  extras: string[]
): string[] {
  const defaultSet = new Set(defaults);
  const sortedExtras = Array.from(new Set(extras))
    .filter((item) => item && !defaultSet.has(item))
    .sort((a, b) => a.localeCompare(b, 'vi'));
  return [...defaults, ...sortedExtras];
}

function buildInitialCategories(questions: Question[]): string[] {
  const fromQuestions = questions.flatMap((q) => getQuestionCategories(q));
  return mergeOrderedWithDefaults(DEFAULT_CATEGORIES, fromQuestions);
}

function buildInitialTags(questions: Question[]): string[] {
  const fromQuestions = questions.flatMap((q) =>
    q.tags.map((t) => t.trim()).filter(Boolean)
  );
  return mergeOrderedWithDefaults(DEFAULT_TAGS, fromQuestions);
}

export function loadCategories(fallbackQuestions?: Question[]): string[] {
  try {
    const raw = localStorage.getItem(CATEGORIES_KEY);
    if (raw === IDB_MARKER) return [];
    if (raw === null) {
      const initial = buildInitialCategories(
        fallbackQuestions ?? loadQuestions()
      );
      persistKey(CATEGORIES_KEY, initial);
      return initial;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      const initial = buildInitialCategories(
        fallbackQuestions ?? loadQuestions()
      );
      persistKey(CATEGORIES_KEY, initial);
      return initial;
    }
    const valid = parsed.filter(
      (item): item is string => typeof item === 'string'
    );
    if (isLegacyStringList(valid, LEGACY_SEED_CATEGORIES)) {
      const upgraded = buildInitialCategories(
        fallbackQuestions ?? loadQuestions()
      );
      persistKey(CATEGORIES_KEY, upgraded);
      return upgraded;
    }
    return valid;
  } catch {
    return DEFAULT_CATEGORIES;
  }
}

export function saveCategories(categories: string[]): void {
  persistKey(CATEGORIES_KEY, categories);
  notifyStorageSave('settings');
}

export function loadTags(fallbackQuestions?: Question[]): string[] {
  try {
    const raw = localStorage.getItem(TAGS_KEY);
    if (raw === IDB_MARKER) return [];
    if (raw === null) {
      const initial = buildInitialTags(fallbackQuestions ?? loadQuestions());
      persistKey(TAGS_KEY, initial);
      return initial;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      const initial = buildInitialTags(fallbackQuestions ?? loadQuestions());
      persistKey(TAGS_KEY, initial);
      return initial;
    }
    const valid = parsed.filter(
      (item): item is string => typeof item === 'string'
    );
    if (isLegacyStringList(valid, LEGACY_SEED_TAGS)) {
      const upgraded = buildInitialTags(fallbackQuestions ?? loadQuestions());
      persistKey(TAGS_KEY, upgraded);
      return upgraded;
    }
    return valid;
  } catch {
    return DEFAULT_TAGS;
  }
}

export function saveTags(tags: string[]): void {
  persistKey(TAGS_KEY, tags);
  notifyStorageSave('settings');
}

const LEGACY_DEFAULT_FOOTER_TEXT =
  'EVN E-Learning MVP • Ứng dụng ôn tập & thi thử trắc nghiệm nội bộ';
const LEGACY_DEFAULT_COVER_HEADER_CREDIT =
  'Được phát triển từ Xí nghiệp Dịch vụ Điện lực Tây Ninh';

export function mergeSiteContent(partial: Partial<SiteContentConfig>): SiteContentConfig {
  const mergedFooter =
    partial.footerText === LEGACY_DEFAULT_FOOTER_TEXT
      ? DEFAULT_SITE_CONTENT.footerText
      : partial.footerText;
  const mergedCoverHeaderCredit =
    partial.coverHeaderCredit === LEGACY_DEFAULT_COVER_HEADER_CREDIT
      ? DEFAULT_SITE_CONTENT.coverHeaderCredit
      : partial.coverHeaderCredit;

  const hasCustomImage = Boolean(partial.backgroundImageUrl?.trim());
  const normalizedBackgroundMode =
    partial.backgroundMode === 'image' && !hasCustomImage
      ? 'default'
      : partial.backgroundMode === 'color' &&
          (!partial.backgroundColor ||
            partial.backgroundColor.trim().toLowerCase() === '#f8fafc')
        ? 'default'
        : (partial.backgroundMode ?? DEFAULT_SITE_CONTENT.backgroundMode);

  return {
    ...DEFAULT_SITE_CONTENT,
    ...partial,
    backgroundMode: normalizedBackgroundMode,
    coverHeaderCredit:
      mergedCoverHeaderCredit ?? DEFAULT_SITE_CONTENT.coverHeaderCredit,
    footerText: mergedFooter ?? DEFAULT_SITE_CONTENT.footerText,
    studySearchNote:
      partial.studySearchNote ??
      partial.practiceSearchNote ??
      DEFAULT_SITE_CONTENT.studySearchNote,
    studyBullets: Array.isArray(partial.studyBullets)
      ? partial.studyBullets
      : DEFAULT_SITE_CONTENT.studyBullets,
    practiceBullets: Array.isArray(partial.practiceBullets)
      ? partial.practiceBullets
      : DEFAULT_SITE_CONTENT.practiceBullets,
    examBullets: Array.isArray(partial.examBullets)
      ? partial.examBullets
      : DEFAULT_SITE_CONTENT.examBullets,
    examPreviewNotes: Array.isArray(partial.examPreviewNotes)
      ? partial.examPreviewNotes
      : DEFAULT_SITE_CONTENT.examPreviewNotes,
    enableStudyMode:
      partial.enableStudyMode ?? DEFAULT_SITE_CONTENT.enableStudyMode,
    enablePracticeMode:
      partial.enablePracticeMode ?? DEFAULT_SITE_CONTENT.enablePracticeMode,
    enableExamMode:
      partial.enableExamMode ?? DEFAULT_SITE_CONTENT.enableExamMode,
    pwaIosGuide: {
      ...DEFAULT_SITE_CONTENT.pwaIosGuide,
      ...(partial.pwaIosGuide ?? {}),
    },
    pwaAndroidGuide: {
      ...DEFAULT_SITE_CONTENT.pwaAndroidGuide,
      ...(partial.pwaAndroidGuide ?? {}),
    },
    pwaDesktopGuide: {
      ...DEFAULT_SITE_CONTENT.pwaDesktopGuide,
      ...(partial.pwaDesktopGuide ?? {}),
    },
    customBlocks: Array.isArray(partial.customBlocks)
      ? partial.customBlocks
      : DEFAULT_SITE_CONTENT.customBlocks,
  };
}

export function loadSiteContent(): SiteContentConfig {
  try {
    const raw = localStorage.getItem(SITE_CONTENT_KEY);
    if (!raw || raw === IDB_MARKER) {
      if (!raw) {
        persistKey(SITE_CONTENT_KEY, DEFAULT_SITE_CONTENT);
      }
      return DEFAULT_SITE_CONTENT;
    }
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      return DEFAULT_SITE_CONTENT;
    }
    return mergeSiteContent(parsed as Partial<SiteContentConfig>);
  } catch {
    return DEFAULT_SITE_CONTENT;
  }
}

export function saveSiteContent(content: SiteContentConfig): boolean {
  const ok = persistKey(SITE_CONTENT_KEY, content);
  if (ok) {
    notifyStorageSave('settings');
  }
  return ok;
}

export function loadUploadedFiles(): UploadedFileRecord[] {
  try {
    const raw = localStorage.getItem(UPLOADED_FILES_KEY);
    if (raw === IDB_MARKER) return [];
    if (raw === null) {
      persistKey(UPLOADED_FILES_KEY, SEED_UPLOADED_FILES);
      return SEED_UPLOADED_FILES;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      persistKey(UPLOADED_FILES_KEY, SEED_UPLOADED_FILES);
      return SEED_UPLOADED_FILES;
    }
    if (parsed.length === 0 && legacySeedQuestionsUpgraded) {
      persistKey(UPLOADED_FILES_KEY, SEED_UPLOADED_FILES);
      return SEED_UPLOADED_FILES;
    }
    return parsed;
  } catch {
    return SEED_UPLOADED_FILES;
  }
}

export function saveUploadedFiles(files: UploadedFileRecord[]): void {
  persistKey(UPLOADED_FILES_KEY, files);
  notifyStorageSave('settings');
}

export function hasPendingIdbData(): boolean {
  try {
    return (
      localStorage.getItem(QUESTIONS_KEY) === IDB_MARKER ||
      localStorage.getItem(EXAM_CONFIGS_KEY) === IDB_MARKER ||
      localStorage.getItem(CATEGORIES_KEY) === IDB_MARKER ||
      localStorage.getItem(TAGS_KEY) === IDB_MARKER ||
      localStorage.getItem(SITE_CONTENT_KEY) === IDB_MARKER ||
      localStorage.getItem(UPLOADED_FILES_KEY) === IDB_MARKER
    );
  } catch {
    return false;
  }
}

export async function hydrateAllFromIdb(): Promise<{
  questions?: Question[];
  configs?: ExamConfig[];
  categories?: string[];
  tags?: string[];
  siteContent?: SiteContentConfig;
  uploadedFiles?: UploadedFileRecord[];
}> {
  const [
    idbQuestions,
    idbConfigs,
    idbCategories,
    idbTags,
    idbSiteContent,
    idbUploadedFiles,
  ] = await Promise.all([
    idbGet<Question[]>(QUESTIONS_KEY),
    idbGet<ExamConfig[]>(EXAM_CONFIGS_KEY),
    idbGet<string[]>(CATEGORIES_KEY),
    idbGet<string[]>(TAGS_KEY),
    idbGet<Partial<SiteContentConfig>>(SITE_CONTENT_KEY),
    idbGet<UploadedFileRecord[]>(UPLOADED_FILES_KEY),
  ]);

  const upgradedFromLegacyQuestions = isLegacySeedQuestions(idbQuestions);
  const resolvedQuestions = upgradedFromLegacyQuestions
    ? SEED_QUESTIONS
    : Array.isArray(idbQuestions)
      ? idbQuestions
      : undefined;

  if (upgradedFromLegacyQuestions) {
    persistKey(QUESTIONS_KEY, SEED_QUESTIONS);
  }

  let resolvedCategories = Array.isArray(idbCategories)
    ? idbCategories
    : undefined;
  if (
    resolvedCategories &&
    isLegacyStringList(resolvedCategories, LEGACY_SEED_CATEGORIES)
  ) {
    resolvedCategories = buildInitialCategories(
      resolvedQuestions ?? SEED_QUESTIONS
    );
    persistKey(CATEGORIES_KEY, resolvedCategories);
  }

  let resolvedTags = Array.isArray(idbTags) ? idbTags : undefined;
  if (resolvedTags && isLegacyStringList(resolvedTags, LEGACY_SEED_TAGS)) {
    resolvedTags = buildInitialTags(resolvedQuestions ?? SEED_QUESTIONS);
    persistKey(TAGS_KEY, resolvedTags);
  }

  let resolvedUploadedFiles = Array.isArray(idbUploadedFiles)
    ? idbUploadedFiles
    : undefined;
  if (
    upgradedFromLegacyQuestions &&
    (!resolvedUploadedFiles || resolvedUploadedFiles.length === 0)
  ) {
    resolvedUploadedFiles = SEED_UPLOADED_FILES;
    persistKey(UPLOADED_FILES_KEY, SEED_UPLOADED_FILES);
  }

  return {
    questions: resolvedQuestions,
    configs: Array.isArray(idbConfigs)
      ? normalizeExamConfigs(idbConfigs)
      : undefined,
    categories: resolvedCategories,
    tags: resolvedTags,
    siteContent:
      idbSiteContent && typeof idbSiteContent === 'object'
        ? mergeSiteContent(idbSiteContent)
        : undefined,
    uploadedFiles: resolvedUploadedFiles,
  };
}

export function resetAllToSeedData(): {
  questions: Question[];
  configs: ExamConfig[];
  categories: string[];
  tags: string[];
  siteContent: SiteContentConfig;
  uploadedFiles: UploadedFileRecord[];
} {
  const defaultCategories = [...DEFAULT_CATEGORIES];
  const defaultTags = [...DEFAULT_TAGS];

  saveQuestions(SEED_QUESTIONS);
  saveExamConfigs(SEED_EXAM_CONFIGS);
  saveCategories(defaultCategories);
  saveTags(defaultTags);
  saveSiteContent(DEFAULT_SITE_CONTENT);
  saveUploadedFiles(SEED_UPLOADED_FILES);

  return {
    questions: SEED_QUESTIONS,
    configs: SEED_EXAM_CONFIGS,
    categories: defaultCategories,
    tags: defaultTags,
    siteContent: DEFAULT_SITE_CONTENT,
    uploadedFiles: SEED_UPLOADED_FILES,
  };
}

export function getAdminAuthenticated(): boolean {
  try {
    return sessionStorage.getItem(ADMIN_AUTH_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setAdminAuthenticated(isAuth: boolean): void {
  try {
    if (isAuth) {
      sessionStorage.setItem(ADMIN_AUTH_KEY, 'true');
    } else {
      sessionStorage.removeItem(ADMIN_AUTH_KEY);
    }
  } catch {
    // Ignore storage quota / privacy mode issues
  }
}
