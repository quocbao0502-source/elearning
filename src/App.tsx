import { useCallback, useEffect, useMemo, useState } from 'react';
import { Navbar, type AppSection, type UserViewMode } from './components/Navbar';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { AdminLogin } from './components/admin/AdminLogin';
import type { CategoryDeleteMode } from './components/admin/CategoryTagManager';
import { ExamFlow } from './components/user/ExamFlow';
import { PracticeView } from './components/user/PracticeView';
import { UserHome } from './components/user/UserHome';
import type { ExamConfig, Question, SiteContentConfig } from './types/quiz';
import {
  getAdminAuthenticated,
  loadCategories,
  loadExamConfigs,
  loadQuestions,
  loadSiteContent,
  loadTags,
  resetAllToSeedData,
  saveCategories,
  saveExamConfigs,
  saveQuestions,
  saveSiteContent,
  saveTags,
  setAdminAuthenticated,
} from './utils/storage';

function getInitialSectionFromHash(): AppSection {
  if (
    typeof window !== 'undefined' &&
    window.location.hash.startsWith('#/admin')
  ) {
    return 'admin';
  }
  return 'user';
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
  const [section, setSection] = useState<AppSection>(getInitialSectionFromHash);
  const [userMode, setUserMode] = useState<UserViewMode>('home');
  const [isExamRunning, setIsExamRunning] = useState<boolean>(false);
  const [isAdminAuth, setIsAdminAuth] = useState<boolean>(getAdminAuthenticated);

  const [questions, setQuestions] = useState<Question[]>(loadQuestions);
  const [examConfigs, setExamConfigs] = useState<ExamConfig[]>(loadExamConfigs);
  const [categories, setCategories] = useState<string[]>(() =>
    loadCategories(loadQuestions())
  );
  const [tags, setTags] = useState<string[]>(() => loadTags(loadQuestions()));
  const [siteContent, setSiteContent] =
    useState<SiteContentConfig>(loadSiteContent);

  // Keep hash URL synced with section for direct #/admin access
  useEffect(() => {
    const onHashChange = () => {
      if (isExamRunning) return;
      setSection(getInitialSectionFromHash());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [isExamRunning]);

  const navigateToUserHome = useCallback(() => {
    if (isExamRunning) return;
    setSection('user');
    setUserMode('home');
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname);
    }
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
        .map((q) => q.category.trim())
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
    syncCategoriesAndTagsFromQuestions([updated]);
  };

  const handleBulkAddQuestions = (newQuestions: Question[]) => {
    setQuestions((prev) => {
      const next = [...newQuestions, ...prev];
      saveQuestions(next);
      return next;
    });
    syncCategoriesAndTagsFromQuestions(newQuestions);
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

  const handleBulkChangeCategory = (ids: string[], newCategory: string) => {
    const trimmed = newCategory.trim() || 'Chưa phân loại';
    const idSet = new Set(ids);
    const now = new Date().toISOString();
    setQuestions((prev) => {
      const next = prev.map((q) =>
        idSet.has(q.id) ? { ...q, category: trimmed, updatedAt: now } : q
      );
      saveQuestions(next);
      return next;
    });
    if (trimmed !== 'Chưa phân loại') {
      setCategories((prev) => {
        const next = dedupeStrings([...prev, trimmed]);
        saveCategories(next);
        return next;
      });
    }
  };

  const handleDeleteAllQuestions = () => {
    setQuestions([]);
    saveQuestions([]);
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
      const next = prev.map((q) =>
        q.category === oldName ? { ...q, category: trimmed, updatedAt: now } : q
      );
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
        const next = prev.filter((q) => q.category !== name);
        saveQuestions(next);
        return next;
      });
    } else {
      const target = targetCategory?.trim() || 'Chưa phân loại';
      setQuestions((prev) => {
        const next = prev.map((q) =>
          q.category === name ? { ...q, category: target, updatedAt: now } : q
        );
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
  };

  const handleAdminLoginSuccess = () => {
    setAdminAuthenticated(true);
    setIsAdminAuth(true);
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

  return (
    <div
      style={rootStyle}
      className={`relative flex min-h-screen flex-col text-slate-900 ${
        siteContent.backgroundMode === 'default' ? 'bg-slate-50' : ''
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
          onNavigateUserHome={navigateToUserHome}
          onNavigateAdmin={navigateToAdmin}
        />

        <main className="flex-1">
          {section === 'admin' ? (
            isAdminAuth ? (
              <AdminDashboard
                questions={questions}
                examConfigs={examConfigs}
                categories={categories}
                tags={tags}
                siteContent={siteContent}
                onSaveQuestion={handleSaveQuestion}
                onBulkAddQuestions={handleBulkAddQuestions}
                onDeleteQuestion={handleDeleteQuestion}
                onBulkDeleteQuestions={handleBulkDeleteQuestions}
                onBulkChangeCategory={handleBulkChangeCategory}
                onDeleteAllQuestions={handleDeleteAllQuestions}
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
                onLoginSuccess={handleAdminLoginSuccess}
                onBackToUser={navigateToUserHome}
              />
            )
          ) : userMode === 'practice' ? (
            <PracticeView
              questions={questions}
              categories={categories}
              tags={tags}
              siteContent={siteContent}
              onBackHome={() => setUserMode('home')}
            />
          ) : userMode === 'exam' ? (
            <ExamFlow
              questions={questions}
              examConfigs={examConfigs}
              siteContent={siteContent}
              onBackHome={() => setUserMode('home')}
              onExamRunningChange={setIsExamRunning}
            />
          ) : (
            <UserHome
              totalQuestions={questions.length}
              activeExamCount={activeExamCount}
              categoryCount={categories.length}
              siteContent={siteContent}
              onStartPractice={() => setUserMode('practice')}
              onStartExam={() => setUserMode('exam')}
            />
          )}
        </main>

        {siteContent.footerText && (
          <footer className="border-t border-slate-200 bg-white/95 py-4 text-center text-xs text-slate-500 backdrop-blur-xs">
            {siteContent.footerText}
          </footer>
        )}
      </div>
    </div>
  );
}

export default App;
