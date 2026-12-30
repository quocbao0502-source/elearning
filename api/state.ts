import { get, put } from '@vercel/blob';

const SETTINGS_BLOB_PATH = 'evn-elearning/settings.json';
const QUESTIONS_BLOB_PATH = 'evn-elearning/questions.json';

function jsonResponse(
  body: unknown,
  status = 200,
  extraHeaders: Record<string, string> = {}
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
      ...extraHeaders,
    },
  });
}

function hasBlobStorageCredentials(): boolean {
  return Boolean(
    process.env.BLOB_READ_WRITE_TOKEN ||
      (process.env.BLOB_STORE_ID && process.env.VERCEL_OIDC_TOKEN)
  );
}

function getExpectedAdminSecret(): string {
  return process.env.ADMIN_SYNC_SECRET || 'evn@2026';
}

function isNotFoundBlobError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const name = (err as { name?: string }).name || '';
  const message = (err as { message?: string }).message || '';
  return (
    name === 'BlobNotFoundError' ||
    message.toLowerCase().includes('not found') ||
    message.includes('404')
  );
}

async function readPrivateJsonBlob<T>(pathname: string): Promise<T | null> {
  try {
    const result = await get(pathname, {
      access: 'private',
      useCache: false,
    });
    if (!result || result.statusCode !== 200 || !result.stream) {
      return null;
    }
    const text = await new Response(result.stream).text();
    if (!text) return null;
    return JSON.parse(text) as T;
  } catch (err) {
    if (isNotFoundBlobError(err)) {
      return null;
    }
    console.error(`[api/state] Failed reading blob "${pathname}":`, err);
    throw err;
  }
}

interface StoredSettingsEnvelope {
  version?: number;
  updatedAt?: string;
  data?: unknown;
}

interface StoredQuestionsEnvelope {
  version?: number;
  updatedAt?: string;
  questions?: unknown[];
}

export async function GET(): Promise<Response> {
  if (!hasBlobStorageCredentials()) {
    return jsonResponse({
      storageConfigured: false,
      initialized: false,
    });
  }

  try {
    const [settingsEnv, questionsEnv] = await Promise.all([
      readPrivateJsonBlob<StoredSettingsEnvelope>(SETTINGS_BLOB_PATH),
      readPrivateJsonBlob<StoredQuestionsEnvelope>(QUESTIONS_BLOB_PATH),
    ]);

    const settings = settingsEnv?.data ?? null;
    const questions = Array.isArray(questionsEnv?.questions)
      ? questionsEnv.questions
      : null;

    const timestamps = [settingsEnv?.updatedAt, questionsEnv?.updatedAt].filter(
      (t): t is string => typeof t === 'string' && t.length > 0
    );
    const updatedAt =
      timestamps.length > 0 ? timestamps.sort().at(-1) : undefined;

    return jsonResponse({
      storageConfigured: true,
      initialized: Boolean(settings || questions),
      updatedAt,
      settings,
      questions,
    });
  } catch (err) {
    console.error('[api/state] GET failed:', err);
    return jsonResponse(
      {
        storageConfigured: true,
        initialized: false,
        error: 'Không thể đọc dữ liệu đồng bộ từ hệ thống.',
      },
      500
    );
  }
}

interface UpdateStateBody {
  settings?: Record<string, unknown>;
  questions?: unknown[];
}

export async function PUT(request: Request): Promise<Response> {
  if (!hasBlobStorageCredentials()) {
    return jsonResponse(
      {
        ok: false,
        storageConfigured: false,
        error: 'Chưa cấu hình Vercel Blob trên môi trường này.',
      },
      503
    );
  }

  const providedAuth = request.headers.get('x-admin-auth') || '';
  if (providedAuth !== getExpectedAdminSecret()) {
    return jsonResponse(
      { ok: false, error: 'Không có quyền cập nhật dữ liệu hệ thống.' },
      401
    );
  }

  try {
    const body = (await request.json()) as UpdateStateBody;
    const updatedAt = new Date().toISOString();
    const writes: Promise<unknown>[] = [];

    if (body.settings && typeof body.settings === 'object') {
      const envelope: StoredSettingsEnvelope = {
        version: 1,
        updatedAt,
        data: body.settings,
      };
      writes.push(
        put(SETTINGS_BLOB_PATH, JSON.stringify(envelope), {
          access: 'private',
          allowOverwrite: true,
          addRandomSuffix: false,
          contentType: 'application/json; charset=utf-8',
        })
      );
    }

    if (Array.isArray(body.questions)) {
      const envelope: StoredQuestionsEnvelope = {
        version: 1,
        updatedAt,
        questions: body.questions,
      };
      writes.push(
        put(QUESTIONS_BLOB_PATH, JSON.stringify(envelope), {
          access: 'private',
          allowOverwrite: true,
          addRandomSuffix: false,
          contentType: 'application/json; charset=utf-8',
        })
      );
    }

    if (writes.length === 0) {
      return jsonResponse(
        { ok: false, error: 'Không có dữ liệu hợp lệ để đồng bộ.' },
        400
      );
    }

    await Promise.all(writes);
    return jsonResponse({
      ok: true,
      storageConfigured: true,
      updatedAt,
    });
  } catch (err) {
    console.error('[api/state] PUT failed:', err);
    return jsonResponse(
      { ok: false, error: 'Lỗi máy chủ khi lưu dữ liệu đồng bộ.' },
      500
    );
  }
}
