import {
  DEFAULT_CATEGORIES,
  DEFAULT_SITE_CONTENT,
  DEFAULT_TAGS,
  SEED_EXAM_CONFIGS,
  SEED_QUESTIONS,
} from '../data/seedData';
import type { ExamConfig, Question, SiteContentConfig } from '../types/quiz';

const QUESTIONS_KEY = 'evn_elearning_questions_v1';
const EXAM_CONFIGS_KEY = 'evn_elearning_exam_configs_v1';
const CATEGORIES_KEY = 'evn_elearning_categories_v1';
const TAGS_KEY = 'evn_elearning_tags_v1';
const SITE_CONTENT_KEY = 'evn_elearning_site_content_v1';
const ADMIN_AUTH_KEY = 'evn_elearning_admin_session_v1';

export function loadQuestions(): Question[] {
  try {
    const raw = localStorage.getItem(QUESTIONS_KEY);
    if (!raw) {
      localStorage.setItem(QUESTIONS_KEY, JSON.stringify(SEED_QUESTIONS));
      return SEED_QUESTIONS;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      localStorage.setItem(QUESTIONS_KEY, JSON.stringify(SEED_QUESTIONS));
      return SEED_QUESTIONS;
    }
    return parsed;
  } catch {
    return SEED_QUESTIONS;
  }
}

function safeSetItem(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export function saveQuestions(questions: Question[]): void {
  safeSetItem(QUESTIONS_KEY, JSON.stringify(questions));
}

export function loadExamConfigs(): ExamConfig[] {
  try {
    const raw = localStorage.getItem(EXAM_CONFIGS_KEY);
    if (!raw) {
      localStorage.setItem(EXAM_CONFIGS_KEY, JSON.stringify(SEED_EXAM_CONFIGS));
      return SEED_EXAM_CONFIGS;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      localStorage.setItem(EXAM_CONFIGS_KEY, JSON.stringify(SEED_EXAM_CONFIGS));
      return SEED_EXAM_CONFIGS;
    }
    return parsed;
  } catch {
    return SEED_EXAM_CONFIGS;
  }
}

export function saveExamConfigs(configs: ExamConfig[]): void {
  safeSetItem(EXAM_CONFIGS_KEY, JSON.stringify(configs));
}

function buildInitialCategories(questions: Question[]): string[] {
  const fromQuestions = questions
    .map((q) => q.category.trim())
    .filter(Boolean);
  return Array.from(new Set([...DEFAULT_CATEGORIES, ...fromQuestions])).sort(
    (a, b) => a.localeCompare(b, 'vi')
  );
}

function buildInitialTags(questions: Question[]): string[] {
  const fromQuestions = questions.flatMap((q) =>
    q.tags.map((t) => t.trim()).filter(Boolean)
  );
  return Array.from(new Set([...DEFAULT_TAGS, ...fromQuestions])).sort((a, b) =>
    a.localeCompare(b, 'vi')
  );
}

export function loadCategories(fallbackQuestions?: Question[]): string[] {
  try {
    const raw = localStorage.getItem(CATEGORIES_KEY);
    if (raw === null) {
      const initial = buildInitialCategories(
        fallbackQuestions ?? loadQuestions()
      );
      localStorage.setItem(CATEGORIES_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      const initial = buildInitialCategories(
        fallbackQuestions ?? loadQuestions()
      );
      localStorage.setItem(CATEGORIES_KEY, JSON.stringify(initial));
      return initial;
    }
    return parsed.filter((item): item is string => typeof item === 'string');
  } catch {
    return DEFAULT_CATEGORIES;
  }
}

export function saveCategories(categories: string[]): void {
  safeSetItem(CATEGORIES_KEY, JSON.stringify(categories));
}

export function loadTags(fallbackQuestions?: Question[]): string[] {
  try {
    const raw = localStorage.getItem(TAGS_KEY);
    if (raw === null) {
      const initial = buildInitialTags(fallbackQuestions ?? loadQuestions());
      localStorage.setItem(TAGS_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      const initial = buildInitialTags(fallbackQuestions ?? loadQuestions());
      localStorage.setItem(TAGS_KEY, JSON.stringify(initial));
      return initial;
    }
    return parsed.filter((item): item is string => typeof item === 'string');
  } catch {
    return DEFAULT_TAGS;
  }
}

export function saveTags(tags: string[]): void {
  safeSetItem(TAGS_KEY, JSON.stringify(tags));
}

export function loadSiteContent(): SiteContentConfig {
  try {
    const raw = localStorage.getItem(SITE_CONTENT_KEY);
    if (!raw) {
      safeSetItem(SITE_CONTENT_KEY, JSON.stringify(DEFAULT_SITE_CONTENT));
      return DEFAULT_SITE_CONTENT;
    }
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      return DEFAULT_SITE_CONTENT;
    }
    const partial = parsed as Partial<SiteContentConfig>;
    return {
      ...DEFAULT_SITE_CONTENT,
      ...partial,
      practiceBullets: Array.isArray(partial.practiceBullets)
        ? partial.practiceBullets
        : DEFAULT_SITE_CONTENT.practiceBullets,
      examBullets: Array.isArray(partial.examBullets)
        ? partial.examBullets
        : DEFAULT_SITE_CONTENT.examBullets,
      customBlocks: Array.isArray(partial.customBlocks)
        ? partial.customBlocks
        : DEFAULT_SITE_CONTENT.customBlocks,
    };
  } catch {
    return DEFAULT_SITE_CONTENT;
  }
}

export function saveSiteContent(content: SiteContentConfig): boolean {
  return safeSetItem(SITE_CONTENT_KEY, JSON.stringify(content));
}

export function resetAllToSeedData(): {
  questions: Question[];
  configs: ExamConfig[];
  categories: string[];
  tags: string[];
  siteContent: SiteContentConfig;
} {
  const sortedDefaultCategories = [...DEFAULT_CATEGORIES].sort((a, b) =>
    a.localeCompare(b, 'vi')
  );
  const sortedDefaultTags = [...DEFAULT_TAGS].sort((a, b) =>
    a.localeCompare(b, 'vi')
  );

  saveQuestions(SEED_QUESTIONS);
  saveExamConfigs(SEED_EXAM_CONFIGS);
  saveCategories(sortedDefaultCategories);
  saveTags(sortedDefaultTags);
  saveSiteContent(DEFAULT_SITE_CONTENT);

  return {
    questions: SEED_QUESTIONS,
    configs: SEED_EXAM_CONFIGS,
    categories: sortedDefaultCategories,
    tags: sortedDefaultTags,
    siteContent: DEFAULT_SITE_CONTENT,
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
