import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CoverPortal } from './components/CoverPortal';
import { Navbar, type AppSection, type UserViewMode } from './components/Navbar';
import {
  AdminDashboard,
  type AdminCloudSyncInfo,
} from './components/admin/AdminDashboard';
import { AdminLogin } from './components/admin/AdminLogin';
import {
  AdminEditButton,
  AdminSiteContentModal,
} from './components/admin/AdminQuickEdit';
import type { CategoryDeleteMode } from './components/admin/CategoryTagManager';
import type { FileDeleteMode } from './components/admin/UploadedFilesManager';
import { ExamFlow } from './components/user/ExamFlow';
import { PracticeView } from './components/user/PracticeView';
import { UserHome, type UpdateCheckResult } from './components/user/UserHome';
import type {
  ExamConfig,
  Question,
  SiteContentConfig,
  UploadedFileRecord,
} from './types/quiz';
import { getQuestionCategories } from './utils/examGenerator';
import { deduplicateQuestions } from './utils/dedupeQuestions';
import { expandCategoriesAndTagsWithLevels } from './utils/levelExpander';
import { shouldRenderScenicBackground } from './utils/backgroundScene';
import {
  clearLocalDirtySections,
  fetchCloudState,
  getLocalDirtySections,
  markLocalSectionDirty,
  pushCloudState,
  setLastCloudSyncedAt,
  type CloudStateResult,
  type SyncSection,
} from './utils/cloudSync';
import {
  getAdminAuthenticated,
  hasPendingIdbData,
  hydrateAllFromIdb,
  loadCategories,
  loadExamConfigs,
  loadQuestions,
  loadSiteContent,
  loadTags,
  loadUploadedFiles,
  mergeSiteContent,
  normalizeExamConfigs,
  resetAllToSeedData,
  runWithoutStorageNotify,
  saveCategories,
  saveExamConfigs,
  saveQuestions,
  saveSiteContent,
  saveTags,
  saveUploadedFiles,
  setAdminAuthenticated,
  subscribeStorageSave,
} from './utils/storage';

function getInitialSectionFromHash(showCoverPage: boolean): AppSection {
  if (typeof window !== 'undefined') {
    if (window.location.hash.startsWith('#/admin')) {
      return 'admin';
    }
    if (
      window.location.hash.startsWith('#/hoc') ||
      window.location.hash.startsWith('#/user')
    ) {
      return 'user';
    }
  }
  return showCoverPage ? 'cover' : 'user';
}

function dedupeStrings(items: string[]): string[] {
  return Array.from(new Set(items.map((s) => s.trim()).filter(Boolean)));
}

function moveItemInArray(
  items: string[],
  index: number,
  direction: -1 | 1
): string[] {
  const targetIndex = index + direction;
  if (
    index < 0 ||
    index >= items.length ||
    targetIndex < 0 ||
    targetIndex >= items.length
  ) {
    return items;
  }
  const copy = [...items];
  [copy[index], copy[targetIndex]] = [copy[targetIndex], copy[index]];
  return copy;
}

export function App() {
  const [siteContent, setSiteContent] =
    useState<SiteContentConfig>(loadSiteContent);
  const [section, setSection] = useState<AppSection>(() =>
    getInitialSectionFromHash(loadSiteContent().showCoverPage)
  );
  const [userMode, setUserMode] = useState<UserViewMode>('home');
  const [isExamRunning, setIsExamRunning] = useState<boolean>(false);
  const [isAdminAuth, setIsAdminAuth] = useState<boolean>(getAdminAuthenticated);
  const [isEditingFooter, setIsEditingFooter] = useState<boolean>(false);

  const [questions, setQuestions] = useState<Question[]>(() => {
    const loaded = loadQuestions();
    const { uniqueQuestions, removedCount } = deduplicateQuestions(loaded);
    if (removedCount > 0) {
      saveQuestions(uniqueQuestions);
    }
    return uniqueQuestions;
  });
  const [examConfigs, setExamConfigs] = useState<ExamConfig[]>(loadExamConfigs);
  const [categories, setCategories] = useState<string[]>(() =>
    loadCategories(loadQuestions())
  );
  const [tags, setTags] = useState<string[]>(() => loadTags(loadQuestions()));
  const [uploadedFiles, setUploadedFiles] =
    useState<UploadedFileRecord[]>(loadUploadedFiles);
  const [isHydratingIdb, setIsHydratingIdb] = useState<boolean>(hasPendingIdbData);
  const [cloudSync, setCloudSync] = useState<AdminCloudSyncInfo>({
    available: false,
    status: 'checking',
  });

  const isAdminAuthRef = useRef(isAdminAuth);
  const cloudStatusRef = useRef(cloudSync.status);
  const latestDataRef = useRef({
    questions,
    examConfigs,
    categories,
    tags,
    siteContent,
    uploadedFiles,
  });

  useEffect(() => {
    isAdminAuthRef.current = isAdminAuth;
  }, [isAdminAuth]);

  useEffect(() => {
    cloudStatusRef.current = cloudSync.status;
  }, [cloudSync.status]);

  useEffect(() => {
    latestDataRef.current = {
      questions,
      examConfigs,
      categories,
      tags,
      siteContent,
      uploadedFiles,
    };
  }, [questions, examConfigs, categories, tags, siteContent, uploadedFiles]);

  const cloudInitializedRef = useRef(false);
  const pendingCloudSectionsRef = useRef<Set<SyncSection>>(new Set());
  const pushTimerRef = useRef<number | null>(null);

  const applyCloudSnapshot = useCallback((cloud: CloudStateResult) => {
    runWithoutStorageNotify(() => {
      if (Array.isArray(cloud.questions)) {
        const { uniqueQuestions } = deduplicateQuestions(cloud.questions);
        saveQuestions(uniqueQuestions);
        setQuestions(uniqueQuestions);
      }

      if (cloud.settings) {
        if (Array.isArray(cloud.settings.examConfigs)) {
          const normalized = normalizeExamConfigs(cloud.settings.examConfigs);
          saveExamConfigs(normalized);
          setExamConfigs(normalized);
        }
        if (Array.isArray(cloud.settings.categories)) {
          saveCategories(cloud.settings.categories);
          setCategories(cloud.settings.categories);
        }
        if (Array.isArray(cloud.settings.tags)) {
          saveTags(cloud.settings.tags);
          setTags(cloud.settings.tags);
        }
        if (
          cloud.settings.siteContent &&
          typeof cloud.settings.siteContent === 'object'
        ) {
          const merged = mergeSiteContent(cloud.settings.siteContent);
          saveSiteContent(merged);
          setSiteContent(merged);
        }
        if (Array.isArray(cloud.settings.uploadedFiles)) {
          saveUploadedFiles(cloud.settings.uploadedFiles);
          setUploadedFiles(cloud.settings.uploadedFiles);
        }
      }
    });

    if (cloud.updatedAt) {
      setLastCloudSyncedAt(cloud.updatedAt);
    }
    clearLocalDirtySections();
  }, []);

  const pushSectionsToCloud = useCallback(async (sections: SyncSection[]) => {
    if (sections.length === 0) return;
    const snap = latestDataRef.current;
    const includeSettings = sections.includes('settings');
    const includeQuestions = sections.includes('questions');

    setCloudSync((prev) => ({
      ...prev,
      available: true,
      status: 'syncing',
      errorMessage: undefined,
    }));

    const result = await pushCloudState({
      ...(includeSettings
        ? {
            settings: {
              examConfigs: snap.examConfigs,
              categories: snap.categories,
              tags: snap.tags,
              siteContent: snap.siteContent,
              uploadedFiles: snap.uploadedFiles,
            },
          }
        : {}),
      ...(includeQuestions ? { questions: snap.questions } : {}),
    });

    if (!result.available) {
      setCloudSync({ available: false, status: 'local-only' });
      return;
    }

    if (result.ok) {
      cloudInitializedRef.current = true;
      clearLocalDirtySections(sections);
      if (result.updatedAt) {
        setLastCloudSyncedAt(result.updatedAt);
      }
      setCloudSync({
        available: true,
        status: 'synced',
        updatedAt: result.updatedAt,
      });
    } else {
      setCloudSync((prev) => ({
        ...prev,
        available: true,
        status: 'error',
        errorMessage: result.error,
      }));
    }
  }, []);

  const syncWithCloud = useCallback(
    async (forcePull = false) => {
      const cloud = await fetchCloudState();
      if (!cloud.available) {
        setCloudSync({ available: false, status: 'local-only' });
        return;
      }

      cloudInitializedRef.current = cloud.initialized;

      if (cloud.initialized) {
        const dirty = getLocalDirtySections();
        if (!forcePull && isAdminAuthRef.current && dirty.length > 0) {
          await pushSectionsToCloud(dirty);
          return;
        }
        applyCloudSnapshot(cloud);
        setCloudSync({
          available: true,
          status: 'synced',
          updatedAt: cloud.updatedAt,
        });
        return;
      }

      // First-time cloud setup: if Admin is signed in, automatically publish current local state.
      if (isAdminAuthRef.current) {
        await pushSectionsToCloud(['settings', 'questions']);
      } else {
        setCloudSync({ available: true, status: 'synced' });
      }
    },
    [applyCloudSnapshot, pushSectionsToCloud]
  );

  const handleCheckLatestUpdate = useCallback(async (): Promise<UpdateCheckResult> => {
    try {
      if (typeof window !== 'undefined' && 'caches' in window) {
        const cacheKeys = await window.caches.keys();
        await Promise.all(cacheKeys.map((k) => window.caches.delete(k)));
      }
      if (
        typeof navigator !== 'undefined' &&
        'serviceWorker' in navigator
      ) {
        const reg = await navigator.serviceWorker.getRegistration();
        await reg?.update();
      }
    } catch {
      // Ignore cache/SW errors
    }

    let syncedQuestionCount = latestDataRef.current.questions.length;
    let cloudUpdated = false;

    const cloud = await fetchCloudState();
    if (cloud.available) {
      cloudInitializedRef.current = cloud.initialized;
      if (cloud.initialized) {
        const dirty = getLocalDirtySections();
        if (!isAdminAuthRef.current || dirty.length === 0) {
          applyCloudSnapshot(cloud);
          cloudUpdated = true;
          if (Array.isArray(cloud.questions)) {
            syncedQuestionCount = cloud.questions.length;
          }
        }
        setCloudSync({
          available: true,
          status: 'synced',
          updatedAt: cloud.updatedAt,
        });
      }
    }

    try {
      const htmlRes = await fetch(`/?_v=${Date.now()}`, { cache: 'no-store' });
      const contentType = htmlRes.headers.get('content-type') || '';
      if (htmlRes.ok && contentType.includes('text/html')) {
        const htmlText = await htmlRes.text();
        const remoteMatch = htmlText.match(
          /<script[^>]+type="module"[^>]+src="([^"]+)"/i
        );
        const currentSrc = document
          .querySelector('script[type="module"][src*="/assets/"]')
          ?.getAttribute('src');
        const remoteSrc = remoteMatch?.[1];
        if (remoteSrc && currentSrc && remoteSrc !== currentSrc) {
          try {
            sessionStorage.setItem(
              'evn_just_updated_msg_v1',
              `Đã tải phiên bản mới nhất từ máy chủ (${syncedQuestionCount} câu hỏi).`
            );
          } catch {
            // Ignore sessionStorage errors
          }
          window.location.reload();
          return {
            status: 'reloading',
            message: 'Đang tải phiên bản giao diện mới nhất...',
          };
        }
      }
    } catch {
      // Ignore HTML bundle probe failures when offline
    }

    return {
      status: 'updated',
      message: cloudUpdated
        ? `Đã cập nhật dữ liệu & phiên bản mới nhất (${syncedQuestionCount} câu hỏi).`
        : `Ứng dụng đang ở phiên bản mới nhất (${syncedQuestionCount} câu hỏi).`,
    };
  }, [applyCloudSnapshot]);

  // Hydrate oversized datasets (e.g. 5,000-10,000+ questions) from IndexedDB, then sync cloud state
  useEffect(() => {
    let active = true;
    hydrateAllFromIdb()
      .then((data) => {
        if (!active) return;
        runWithoutStorageNotify(() => {
          if (data.questions) {
            const { uniqueQuestions, removedCount } = deduplicateQuestions(
              data.questions
            );
            if (removedCount > 0) {
              saveQuestions(uniqueQuestions);
            }
            setQuestions(uniqueQuestions);
          }
          if (data.configs) setExamConfigs(data.configs);
          if (data.categories) setCategories(data.categories);
          if (data.tags) setTags(data.tags);
          if (data.siteContent) setSiteContent(data.siteContent);
          if (data.uploadedFiles) setUploadedFiles(data.uploadedFiles);
        });
      })
      .finally(() => {
        if (active) {
          setIsHydratingIdb(false);
          void syncWithCloud(false);
        }
      });
    return () => {
      active = false;
    };
  }, [syncWithCloud]);

  // Auto-sync any Admin mutation saved through storage helpers
  useEffect(() => {
    const unsubscribe = subscribeStorageSave((section) => {
      if (!getAdminAuthenticated()) return;
      if (cloudStatusRef.current === 'local-only') return;
      markLocalSectionDirty(section);
      pendingCloudSectionsRef.current.add(section);
      if (pushTimerRef.current !== null) {
        window.clearTimeout(pushTimerRef.current);
      }
      pushTimerRef.current = window.setTimeout(() => {
        pushTimerRef.current = null;
        const sections = Array.from(pendingCloudSectionsRef.current);
        pendingCloudSectionsRef.current.clear();
        void pushSectionsToCloud(sections);
      }, 250);
    });

    return () => {
      unsubscribe();
      if (pushTimerRef.current !== null) {
        window.clearTimeout(pushTimerRef.current);
        pushTimerRef.current = null;
      }
    };
  }, [pushSectionsToCloud]);

  // Keep hash URL synced with section for direct #/admin & #/hoc access
  useEffect(() => {
    const onHashChange = () => {
      if (isExamRunning) return;
      setSection(getInitialSectionFromHash(siteContent.showCoverPage));
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [isExamRunning, siteContent.showCoverPage]);

  const navigateToCover = useCallback(() => {
    if (isExamRunning) return;
    setSection('cover');
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [isExamRunning]);

  const navigateToUserHome = useCallback(() => {
    if (isExamRunning) return;
    setSection('user');
    setUserMode('home');
    window.location.hash = '/hoc';
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [isExamRunning]);

  const navigateToAdmin = useCallback(() => {
    if (isExamRunning) return;
    setSection('admin');
    window.location.hash = '/admin';
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [isExamRunning]);

  // Helper to register categories & tags from saved/imported questions
  const syncCategoriesAndTagsFromQuestions = useCallback(
    (incoming: Question[]) => {
      const incomingCats = incoming
        .flatMap((q) => getQuestionCategories(q))
        .filter((c) => c && c !== 'Chưa phân loại');
      if (incomingCats.length > 0) {
        setCategories((prev) => {
          const next = dedupeStrings([...prev, ...incomingCats]);
          saveCategories(next);
          return next;
        });
      }

      const incomingTags = incoming.flatMap((q) =>
        q.tags.map((t) => t.trim()).filter(Boolean)
      );
      if (incomingTags.length > 0) {
        setTags((prev) => {
          const next = dedupeStrings([...prev, ...incomingTags]);
          saveTags(next);
          return next;
        });
      }
    },
    []
  );

  // Question CRUD
  const handleSaveQuestion = (updated: Question) => {
    setQuestions((prev) => {
      const exists = prev.some((q) => q.id === updated.id);
      const next = exists
        ? prev.map((q) => (q.id === updated.id ? updated : q))
        : [updated, ...prev];
      saveQuestions(next);
      return next;
    });
    if (updated.sourceFileId) {
      const now = new Date().toISOString();
      setUploadedFiles((prev) => {
        const next = prev.map((f) =>
          f.id === updated.sourceFileId ? { ...f, updatedAt: now } : f
        );
        saveUploadedFiles(next);
        return next;
      });
    }
    syncCategoriesAndTagsFromQuestions([updated]);
  };

  const handleImportFile = (
    fileRecord: UploadedFileRecord,
    newQuestions: Question[]
  ) => {
    setUploadedFiles((prev) => {
      const next = [fileRecord, ...prev];
      saveUploadedFiles(next);
      return next;
    });
    setQuestions((prev) => {
      const next = [...newQuestions, ...prev];
      saveQuestions(next);
      return next;
    });
    syncCategoriesAndTagsFromQuestions(newQuestions);
  };

  const handleRenameFile = (fileId: string, newName: string) => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    const now = new Date().toISOString();

    setUploadedFiles((prev) => {
      const next = prev.map((f) =>
        f.id === fileId ? { ...f, fileName: trimmed, updatedAt: now } : f
      );
      saveUploadedFiles(next);
      return next;
    });

    setQuestions((prev) => {
      const next = prev.map((q) =>
        q.sourceFileId === fileId
          ? { ...q, sourceFileName: trimmed, updatedAt: now }
          : q
      );
      saveQuestions(next);
      return next;
    });
  };

  const handleSaveFileQuestions = (
    fileId: string,
    updatedFileQuestions: Question[],
    deletedQuestionIds: string[]
  ) => {
    const now = new Date().toISOString();
    const updatedMap = new Map(updatedFileQuestions.map((q) => [q.id, q]));
    const deletedSet = new Set(deletedQuestionIds);

    setQuestions((prev) => {
      const existingIds = new Set(prev.map((q) => q.id));
      const newAdditions = updatedFileQuestions.filter(
        (q) => !existingIds.has(q.id)
      );
      const updatedExisting = prev
        .filter((q) => !deletedSet.has(q.id))
        .map((q) => updatedMap.get(q.id) ?? q);
      const next = [...newAdditions, ...updatedExisting];
      saveQuestions(next);
      return next;
    });

    setUploadedFiles((prev) => {
      const next = prev.map((f) =>
        f.id === fileId
          ? {
              ...f,
              updatedAt: now,
              importedCount: updatedFileQuestions.length,
            }
          : f
      );
      saveUploadedFiles(next);
      return next;
    });

    syncCategoriesAndTagsFromQuestions(updatedFileQuestions);
  };

  const handleDeleteFile = (fileId: string, mode: FileDeleteMode) => {
    setUploadedFiles((prev) => {
      const next = prev.filter((f) => f.id !== fileId);
      saveUploadedFiles(next);
      return next;
    });

    if (mode === 'delete_questions') {
      setQuestions((prev) => {
        const next = prev.filter((q) => q.sourceFileId !== fileId);
        saveQuestions(next);
        return next;
      });
    } else {
      setQuestions((prev) => {
        const next = prev.map((q) =>
          q.sourceFileId === fileId
            ? { ...q, sourceFileId: undefined, sourceFileName: undefined }
            : q
        );
        saveQuestions(next);
        return next;
      });
    }
  };

  const handleDeleteQuestion = (id: string) => {
    setQuestions((prev) => {
      const next = prev.filter((q) => q.id !== id);
      saveQuestions(next);
      return next;
    });
  };

  const handleBulkDeleteQuestions = (ids: string[]) => {
    const idSet = new Set(ids);
    setQuestions((prev) => {
      const next = prev.filter((q) => !idSet.has(q.id));
      saveQuestions(next);
      return next;
    });
  };

  const handleBulkChangeCategories = (
    ids: string[],
    targetCategories: string[],
    mode: 'replace' | 'append'
  ) => {
    const cleaned = dedupeStrings(targetCategories);
    if (cleaned.length === 0) return;
    const idSet = new Set(ids);
    const now = new Date().toISOString();

    setQuestions((prev) => {
      const next = prev.map((q) => {
        if (!idSet.has(q.id)) return q;
        const nextCats =
          mode === 'append'
            ? dedupeStrings([...getQuestionCategories(q), ...cleaned]).filter(
                (c) => c !== 'Chưa phân loại'
              )
            : cleaned;
        const finalCats = nextCats.length > 0 ? nextCats : ['Chưa phân loại'];
        return {
          ...q,
          category: finalCats[0],
          categories: finalCats,
          updatedAt: now,
        };
      });
      saveQuestions(next);
      return next;
    });

    const nonDefaultCats = cleaned.filter((c) => c !== 'Chưa phân loại');
    if (nonDefaultCats.length > 0) {
      setCategories((prev) => {
        const next = dedupeStrings([...prev, ...nonDefaultCats]);
        saveCategories(next);
        return next;
      });
    }
  };

  const handleBulkChangeTags = (
    ids: string[],
    targetTags: string[],
    mode: 'replace' | 'append'
  ) => {
    const cleaned = dedupeStrings(targetTags);
    const idSet = new Set(ids);
    const now = new Date().toISOString();

    setQuestions((prev) => {
      const next = prev.map((q) => {
        if (!idSet.has(q.id)) return q;
        const nextTags =
          mode === 'append'
            ? dedupeStrings([...q.tags, ...cleaned])
            : cleaned;
        return {
          ...q,
          tags: nextTags,
          updatedAt: now,
        };
      });
      saveQuestions(next);
      return next;
    });

    if (cleaned.length > 0) {
      setTags((prev) => {
        const next = dedupeStrings([...prev, ...cleaned]);
        saveTags(next);
        return next;
      });
    }
  };

  const handleDeleteAllQuestions = () => {
    setQuestions([]);
    saveQuestions([]);
  };

  const handleDeduplicateQuestions = () => {
    const { uniqueQuestions, removedCount } = deduplicateQuestions(questions);
    if (removedCount === 0) return;
    setQuestions(uniqueQuestions);
    saveQuestions(uniqueQuestions);
    syncCategoriesAndTagsFromQuestions(uniqueQuestions);
  };

  const handleNormalizeAllLevels = () => {
    const now = new Date().toISOString();
    const collectedCats = new Set<string>();
    const collectedTags = new Set<string>();

    const nextQuestions = questions.map((q) => {
      const rawCats = getQuestionCategories(q)
        .filter((c) => c.trim().toLowerCase() !== 'bậc')
        .join(', ');
      const rawTags = q.tags.join(', ');
      const expanded = expandCategoriesAndTagsWithLevels(rawCats, rawTags, {
        existingCategories: categories,
        existingTags: tags,
        cumulative: false,
      });

      const finalCats =
        expanded.categories.length > 0
          ? expanded.categories
          : ['Chưa phân loại'];
      for (const c of finalCats) {
        if (c !== 'Chưa phân loại') collectedCats.add(c);
      }
      for (const t of expanded.tags) {
        collectedTags.add(t);
      }

      return {
        ...q,
        category: finalCats[0],
        categories: finalCats,
        tags: expanded.tags,
        updatedAt: now,
      };
    });

    setQuestions(nextQuestions);
    saveQuestions(nextQuestions);

    const strayBareLevelRe = /^bậc(\s*[1-7])?$/i;
    const preservedCategories = categories.filter(
      (c) => !strayBareLevelRe.test(c.trim()) || collectedCats.has(c)
    );
    const nextCategories = dedupeStrings([
      ...preservedCategories,
      ...Array.from(collectedCats),
    ]);
    setCategories(nextCategories);
    saveCategories(nextCategories);

    const nextTags = dedupeStrings([
      ...tags,
      ...Array.from(collectedTags),
    ]);
    setTags(nextTags);
    saveTags(nextTags);
  };

  // Category CRUD
  const handleAddCategory = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setCategories((prev) => {
      const next = dedupeStrings([...prev, trimmed]);
      saveCategories(next);
      return next;
    });
  };

  const handleRenameCategory = (oldName: string, newName: string) => {
    const trimmed = newName.trim();
    if (!trimmed || trimmed === oldName) return;
    const now = new Date().toISOString();

    setCategories((prev) => {
      const next = dedupeStrings(prev.map((c) => (c === oldName ? trimmed : c)));
      saveCategories(next);
      return next;
    });

    setQuestions((prev) => {
      const next = prev.map((q) => {
        const qCats = getQuestionCategories(q);
        if (!qCats.includes(oldName)) return q;
        const nextCats = dedupeStrings(
          qCats.map((c) => (c === oldName ? trimmed : c))
        );
        return {
          ...q,
          category: nextCats[0] || 'Chưa phân loại',
          categories: nextCats,
          updatedAt: now,
        };
      });
      saveQuestions(next);
      return next;
    });

    setExamConfigs((prev) => {
      const next = prev.map((cfg) => {
        if (!cfg.sourceCategories.includes(oldName)) return cfg;
        return {
          ...cfg,
          sourceCategories: Array.from(
            new Set(
              cfg.sourceCategories.map((c) => (c === oldName ? trimmed : c))
            )
          ),
          updatedAt: now,
        };
      });
      saveExamConfigs(next);
      return next;
    });
  };

  const handleMoveCategory = (index: number, direction: -1 | 1) => {
    setCategories((prev) => {
      const next = moveItemInArray(prev, index, direction);
      saveCategories(next);
      return next;
    });
  };

  const handleDeleteCategory = (
    name: string,
    mode: CategoryDeleteMode,
    targetCategory?: string
  ) => {
    const now = new Date().toISOString();

    setCategories((prev) => {
      const next = prev.filter((c) => c !== name);
      saveCategories(next);
      return next;
    });

    if (mode === 'delete_questions') {
      setQuestions((prev) => {
        const next = prev.filter(
          (q) => !getQuestionCategories(q).includes(name)
        );
        saveQuestions(next);
        return next;
      });
    } else {
      const target = targetCategory?.trim() || 'Chưa phân loại';
      setQuestions((prev) => {
        const next = prev.map((q) => {
          const qCats = getQuestionCategories(q);
          if (!qCats.includes(name)) return q;
          const nextCats = dedupeStrings(
            qCats.map((c) => (c === name ? target : c))
          );
          return {
            ...q,
            category: nextCats[0] || 'Chưa phân loại',
            categories: nextCats,
            updatedAt: now,
          };
        });
        saveQuestions(next);
        return next;
      });
    }

    setExamConfigs((prev) => {
      const next = prev.map((cfg) => {
        if (!cfg.sourceCategories.includes(name)) return cfg;
        return {
          ...cfg,
          sourceCategories: cfg.sourceCategories.filter((c) => c !== name),
          updatedAt: now,
        };
      });
      saveExamConfigs(next);
      return next;
    });
  };

  const handleDeleteAllCategories = (mode: CategoryDeleteMode) => {
    const now = new Date().toISOString();
    setCategories([]);
    saveCategories([]);

    if (mode === 'delete_questions') {
      setQuestions([]);
      saveQuestions([]);
    } else {
      setQuestions((prev) => {
        const next = prev.map((q) => ({
          ...q,
          category: 'Chưa phân loại',
          categories: ['Chưa phân loại'],
          updatedAt: now,
        }));
        saveQuestions(next);
        return next;
      });
    }

    setExamConfigs((prev) => {
      const next = prev.map((cfg) =>
        cfg.sourceCategories.length > 0
          ? { ...cfg, sourceCategories: [], updatedAt: now }
          : cfg
      );
      saveExamConfigs(next);
      return next;
    });
  };

  // Tag CRUD
  const handleAddTag = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setTags((prev) => {
      const next = dedupeStrings([...prev, trimmed]);
      saveTags(next);
      return next;
    });
  };

  const handleRenameTag = (oldName: string, newName: string) => {
    const trimmed = newName.trim();
    if (!trimmed || trimmed === oldName) return;
    const now = new Date().toISOString();

    setTags((prev) => {
      const next = dedupeStrings(prev.map((t) => (t === oldName ? trimmed : t)));
      saveTags(next);
      return next;
    });

    setQuestions((prev) => {
      const next = prev.map((q) => {
        if (!q.tags.includes(oldName)) return q;
        return {
          ...q,
          tags: Array.from(
            new Set(q.tags.map((t) => (t === oldName ? trimmed : t)))
          ),
          updatedAt: now,
        };
      });
      saveQuestions(next);
      return next;
    });

    setExamConfigs((prev) => {
      const next = prev.map((cfg) => {
        if (!cfg.sourceTags.includes(oldName)) return cfg;
        return {
          ...cfg,
          sourceTags: Array.from(
            new Set(cfg.sourceTags.map((t) => (t === oldName ? trimmed : t)))
          ),
          updatedAt: now,
        };
      });
      saveExamConfigs(next);
      return next;
    });
  };

  const handleMoveTag = (index: number, direction: -1 | 1) => {
    setTags((prev) => {
      const next = moveItemInArray(prev, index, direction);
      saveTags(next);
      return next;
    });
  };

  const handleDeleteTag = (name: string) => {
    const now = new Date().toISOString();

    setTags((prev) => {
      const next = prev.filter((t) => t !== name);
      saveTags(next);
      return next;
    });

    setQuestions((prev) => {
      const next = prev.map((q) => {
        if (!q.tags.includes(name)) return q;
        return {
          ...q,
          tags: q.tags.filter((t) => t !== name),
          updatedAt: now,
        };
      });
      saveQuestions(next);
      return next;
    });

    setExamConfigs((prev) => {
      const next = prev.map((cfg) => {
        if (!cfg.sourceTags.includes(name)) return cfg;
        return {
          ...cfg,
          sourceTags: cfg.sourceTags.filter((t) => t !== name),
          updatedAt: now,
        };
      });
      saveExamConfigs(next);
      return next;
    });
  };

  const handleDeleteAllTags = () => {
    const now = new Date().toISOString();
    setTags([]);
    saveTags([]);

    setQuestions((prev) => {
      const next = prev.map((q) =>
        q.tags.length > 0 ? { ...q, tags: [], updatedAt: now } : q
      );
      saveQuestions(next);
      return next;
    });

    setExamConfigs((prev) => {
      const next = prev.map((cfg) =>
        cfg.sourceTags.length > 0
          ? { ...cfg, sourceTags: [], updatedAt: now }
          : cfg
      );
      saveExamConfigs(next);
      return next;
    });
  };

  // Exam Config CRUD
  const handleSaveConfig = (updated: ExamConfig) => {
    setExamConfigs((prev) => {
      const exists = prev.some((c) => c.id === updated.id);
      const next = exists
        ? prev.map((c) => (c.id === updated.id ? updated : c))
        : [...prev, updated];
      saveExamConfigs(next);
      return next;
    });
  };

  const handleDeleteConfig = (id: string) => {
    setExamConfigs((prev) => {
      const next = prev.filter((c) => c.id !== id);
      saveExamConfigs(next);
      return next;
    });
  };

  const handleDeleteAllConfigs = () => {
    setExamConfigs([]);
    saveExamConfigs([]);
  };

  // Site content update
  const handleSaveSiteContent = (content: SiteContentConfig): boolean => {
    const ok = saveSiteContent(content);
    if (ok) {
      setSiteContent(content);
    }
    return ok;
  };

  const handleResetToSeed = () => {
    const reset = resetAllToSeedData();
    setQuestions(reset.questions);
    setExamConfigs(reset.configs);
    setCategories(reset.categories);
    setTags(reset.tags);
    setSiteContent(reset.siteContent);
    setUploadedFiles(reset.uploadedFiles);
  };

  const handleAdminLoginSuccess = () => {
    setAdminAuthenticated(true);
    setIsAdminAuth(true);
    isAdminAuthRef.current = true;
    void syncWithCloud(false);
  };

  const handleAdminLogout = () => {
    setAdminAuthenticated(false);
    setIsAdminAuth(false);
  };

  const activeExamCount = useMemo(
    () => examConfigs.filter((c) => c.isActive).length,
    [examConfigs]
  );

  const isImageBg =
    siteContent.backgroundMode === 'image' &&
    Boolean(siteContent.backgroundImageUrl);

  const rootStyle = useMemo(() => {
    if (siteContent.backgroundMode === 'color') {
      return { backgroundColor: siteContent.backgroundColor };
    }
    if (isImageBg) {
      return {
        backgroundImage: `url("${siteContent.backgroundImageUrl}")`,
        backgroundSize:
          siteContent.backgroundSize === 'repeat'
            ? 'auto'
            : siteContent.backgroundSize,
        backgroundRepeat:
          siteContent.backgroundSize === 'repeat' ? 'repeat' : 'no-repeat',
        backgroundPosition: 'center center',
        backgroundAttachment: 'fixed',
      };
    }
    return undefined;
  }, [
    isImageBg,
    siteContent.backgroundColor,
    siteContent.backgroundImageUrl,
    siteContent.backgroundMode,
    siteContent.backgroundSize,
  ]);

  if (!isHydratingIdb && section === 'cover' && siteContent.showCoverPage) {
    return (
      <CoverPortal
        isAdminAuthenticated={isAdminAuth}
        siteContent={siteContent}
        onEnterLearner={navigateToUserHome}
        onEnterAdmin={navigateToAdmin}
        onSaveSiteContent={handleSaveSiteContent}
      />
    );
  }

  const showDefaultBackdrop = shouldRenderScenicBackground(siteContent);

  return (
    <div
      style={rootStyle}
      className={`relative flex min-h-screen flex-col text-slate-900 ${
        showDefaultBackdrop ? 'evn-default-backdrop' : ''
      }`}
    >
      {isImageBg && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0"
          style={{
            backgroundColor: `rgba(248, 250, 252, ${
              siteContent.backgroundOverlayOpacity / 100
            })`,
          }}
        />
      )}

      <div className="relative z-10 flex min-h-screen flex-col">
        <Navbar
          section={section}
          userMode={userMode}
          isExamRunning={isExamRunning}
          isAdminAuthenticated={isAdminAuth}
          siteContent={siteContent}
          onNavigateCover={navigateToCover}
          onNavigateUserHome={navigateToUserHome}
          onNavigateAdmin={navigateToAdmin}
          onSaveSiteContent={handleSaveSiteContent}
        />

        <main className="flex flex-1 flex-col">
          {isHydratingIdb ? (
            <div className="mx-auto max-w-4xl px-4 py-16 text-center text-sm font-medium text-slate-600">
              Đang tải dữ liệu ngân hàng câu hỏi...
            </div>
          ) : section === 'admin' ? (
            isAdminAuth ? (
              <AdminDashboard
                questions={questions}
                examConfigs={examConfigs}
                categories={categories}
                tags={tags}
                uploadedFiles={uploadedFiles}
                siteContent={siteContent}
                cloudSync={cloudSync}
                onSyncToCloud={() => {
                  void pushSectionsToCloud(['settings', 'questions']);
                }}
                onPullFromCloud={() => {
                  void syncWithCloud(true);
                }}
                onSaveQuestion={handleSaveQuestion}
                onImportFile={handleImportFile}
                onRenameFile={handleRenameFile}
                onSaveFileQuestions={handleSaveFileQuestions}
                onDeleteFile={handleDeleteFile}
                onDeleteQuestion={handleDeleteQuestion}
                onBulkDeleteQuestions={handleBulkDeleteQuestions}
                onBulkChangeCategories={handleBulkChangeCategories}
                onBulkChangeTags={handleBulkChangeTags}
                onDeleteAllQuestions={handleDeleteAllQuestions}
                onDeduplicateQuestions={handleDeduplicateQuestions}
                onNormalizeAllLevels={handleNormalizeAllLevels}
                onAddCategory={handleAddCategory}
                onRenameCategory={handleRenameCategory}
                onMoveCategory={handleMoveCategory}
                onDeleteCategory={handleDeleteCategory}
                onDeleteAllCategories={handleDeleteAllCategories}
                onAddTag={handleAddTag}
                onRenameTag={handleRenameTag}
                onMoveTag={handleMoveTag}
                onDeleteTag={handleDeleteTag}
                onDeleteAllTags={handleDeleteAllTags}
                onSaveConfig={handleSaveConfig}
                onDeleteConfig={handleDeleteConfig}
                onDeleteAllConfigs={handleDeleteAllConfigs}
                onSaveSiteContent={handleSaveSiteContent}
                onResetToSeed={handleResetToSeed}
                onLogout={handleAdminLogout}
              />
            ) : (
              <AdminLogin
                showDefaultSceneBg={showDefaultBackdrop}
                siteContent={siteContent}
                onLoginSuccess={handleAdminLoginSuccess}
                onBackToUser={navigateToUserHome}
              />
            )
          ) : userMode === 'study' &&
            (isAdminAuth || siteContent.enableStudyMode !== false) ? (
            <PracticeView
              mode="study"
              questions={questions}
              categories={categories}
              tags={tags}
              siteContent={siteContent}
              isAdminAuthenticated={isAdminAuth}
              onSaveQuestion={handleSaveQuestion}
              onSaveSiteContent={handleSaveSiteContent}
              onBackHome={() => setUserMode('home')}
            />
          ) : userMode === 'practice' &&
            (isAdminAuth || siteContent.enablePracticeMode !== false) ? (
            <PracticeView
              mode="practice"
              questions={questions}
              categories={categories}
              tags={tags}
              siteContent={siteContent}
              isAdminAuthenticated={isAdminAuth}
              onSaveQuestion={handleSaveQuestion}
              onSaveSiteContent={handleSaveSiteContent}
              onBackHome={() => setUserMode('home')}
            />
          ) : userMode === 'exam' &&
            (isAdminAuth || siteContent.enableExamMode !== false) ? (
            <ExamFlow
              questions={questions}
              examConfigs={examConfigs}
              categories={categories}
              tags={tags}
              siteContent={siteContent}
              isAdminAuthenticated={isAdminAuth}
              onSaveConfig={handleSaveConfig}
              onSaveQuestion={handleSaveQuestion}
              onSaveSiteContent={handleSaveSiteContent}
              onBackHome={() => setUserMode('home')}
              onExamRunningChange={setIsExamRunning}
            />
          ) : (
            <UserHome
              totalQuestions={questions.length}
              activeExamCount={activeExamCount}
              categoryCount={categories.length}
              siteContent={siteContent}
              isAdminAuthenticated={isAdminAuth}
              onSaveSiteContent={handleSaveSiteContent}
              onCheckLatestUpdate={handleCheckLatestUpdate}
              onStartStudy={() => setUserMode('study')}
              onStartPractice={() => setUserMode('practice')}
              onStartExam={() => setUserMode('exam')}
            />
          )}
        </main>

        {(siteContent.footerText || isAdminAuth) && (
          <footer className="relative z-10 border-t border-slate-200/80 bg-white/80 px-4 py-4 text-center text-xs font-medium text-slate-500 backdrop-blur-md">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-2">
              <span>{siteContent.footerText || '(Chưa đặt nội dung Footer)'}</span>
              {isAdminAuth && (
                <AdminEditButton
                  label="Sửa Footer"
                  onClick={() => setIsEditingFooter(true)}
                />
              )}
            </div>
          </footer>
        )}

        {isEditingFooter && (
          <AdminSiteContentModal
            title="Chỉnh sửa Chân trang (Footer)"
            siteContent={siteContent}
            fields={[
              {
                key: 'footerText',
                label: 'Nội dung Footer (để trống để ẩn)',
                type: 'text',
              },
            ]}
            onSave={handleSaveSiteContent}
            onClose={() => setIsEditingFooter(false)}
          />
        )}
      </div>
    </div>
  );
}

export default App;
