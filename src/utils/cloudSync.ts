import type {
  ExamConfig,
  Question,
  SiteContentConfig,
  UploadedFileRecord,
} from '../types/quiz';

export interface CloudSettingsPayload {
  examConfigs: ExamConfig[];
  categories: string[];
  tags: string[];
  siteContent: SiteContentConfig;
  uploadedFiles: UploadedFileRecord[];
}

export interface CloudStateResult {
  available: boolean;
  initialized: boolean;
  updatedAt?: string;
  settings?: Partial<CloudSettingsPayload>;
  questions?: Question[];
}

export interface CloudPushPayload {
  settings?: CloudSettingsPayload;
  questions?: Question[];
}

export interface CloudPushResult {
  ok: boolean;
  available: boolean;
  updatedAt?: string;
  error?: string;
}

const CLOUD_SYNCED_AT_KEY = 'evn_elearning_cloud_synced_at_v1';
const LOCAL_DIRTY_SECTIONS_KEY = 'evn_elearning_local_dirty_sections_v1';
const ADMIN_SYNC_TOKEN = 'evn@2026';

export type SyncSection = 'settings' | 'questions';

export function getLastCloudSyncedAt(): string | null {
  try {
    return localStorage.getItem(CLOUD_SYNCED_AT_KEY);
  } catch {
    return null;
  }
}

export function setLastCloudSyncedAt(iso: string): void {
  try {
    localStorage.setItem(CLOUD_SYNCED_AT_KEY, iso);
  } catch {
    // Ignore storage quota / privacy mode
  }
}

export function getLocalDirtySections(): SyncSection[] {
  try {
    const raw = localStorage.getItem(LOCAL_DIRTY_SECTIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (x): x is SyncSection => x === 'settings' || x === 'questions'
    );
  } catch {
    return [];
  }
}

export function markLocalSectionDirty(section: SyncSection): void {
  try {
    const current = getLocalDirtySections();
    if (!current.includes(section)) {
      localStorage.setItem(
        LOCAL_DIRTY_SECTIONS_KEY,
        JSON.stringify([...current, section])
      );
    }
  } catch {
    // Ignore storage issues
  }
}

export function clearLocalDirtySections(sections?: SyncSection[]): void {
  try {
    if (!sections) {
      localStorage.removeItem(LOCAL_DIRTY_SECTIONS_KEY);
      return;
    }
    const next = getLocalDirtySections().filter((s) => !sections.includes(s));
    if (next.length === 0) {
      localStorage.removeItem(LOCAL_DIRTY_SECTIONS_KEY);
    } else {
      localStorage.setItem(LOCAL_DIRTY_SECTIONS_KEY, JSON.stringify(next));
    }
  } catch {
    // Ignore storage issues
  }
}

export async function fetchCloudState(): Promise<CloudStateResult> {
  try {
    const res = await fetch('/api/state', {
      method: 'GET',
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return { available: false, initialized: false };
    }

    const data = (await res.json()) as {
      storageConfigured?: boolean;
      initialized?: boolean;
      updatedAt?: string;
      settings?: Partial<CloudSettingsPayload> | null;
      questions?: Question[] | null;
    };

    if (!res.ok || !data.storageConfigured) {
      return { available: false, initialized: false };
    }

    return {
      available: true,
      initialized: Boolean(data.initialized),
      updatedAt: data.updatedAt,
      settings: data.settings ?? undefined,
      questions: Array.isArray(data.questions) ? data.questions : undefined,
    };
  } catch {
    return { available: false, initialized: false };
  }
}

export async function pushCloudState(
  payload: CloudPushPayload
): Promise<CloudPushResult> {
  if (!payload.settings && !payload.questions) {
    return { ok: true, available: true };
  }

  try {
    const res = await fetch('/api/state', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-auth': ADMIN_SYNC_TOKEN,
      },
      body: JSON.stringify(payload),
    });

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return {
        ok: false,
        available: false,
        error: 'Máy chủ chưa hỗ trợ API đồng bộ.',
      };
    }

    const data = (await res.json()) as {
      ok?: boolean;
      storageConfigured?: boolean;
      updatedAt?: string;
      error?: string;
    };

    if (res.status === 503 || data.storageConfigured === false) {
      return {
        ok: false,
        available: false,
        error: data.error || 'Chưa kết nối kho lưu trữ đám mây.',
      };
    }

    if (!res.ok || !data.ok) {
      return {
        ok: false,
        available: true,
        error: data.error || `Lỗi đồng bộ (${res.status}).`,
      };
    }

    return {
      ok: true,
      available: true,
      updatedAt: data.updatedAt,
    };
  } catch (err) {
    return {
      ok: false,
      available: true,
      error: err instanceof Error ? err.message : 'Lỗi kết nối mạng.',
    };
  }
}
