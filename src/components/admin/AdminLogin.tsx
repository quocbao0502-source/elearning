import { useState, type FormEvent } from 'react';
import { ArrowLeft, Info, KeyRound, Lock, ShieldCheck, User } from 'lucide-react';
import type { SiteContentConfig } from '../../types/quiz';

interface AdminLoginProps {
  showDefaultSceneBg?: boolean;
  siteContent: SiteContentConfig;
  onLoginSuccess: () => void;
  onBackToUser: () => void;
}

const DEMO_USER = 'admin';
const DEMO_PASS = 'evn@2026';

export function AdminLogin({
  showDefaultSceneBg = true,
  siteContent,
  onLoginSuccess,
  onBackToUser,
}: AdminLoginProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (username.trim() === DEMO_USER && password === DEMO_PASS) {
      setError('');
      onLoginSuccess();
    } else {
      setError('Tên đăng nhập hoặc mật khẩu không chính xác.');
    }
  };

  const handleQuickFill = () => {
    setUsername(DEMO_USER);
    setPassword(DEMO_PASS);
    setError('');
  };

  return (
    <div className="relative flex flex-1 flex-col justify-center overflow-x-clip px-4 py-12 pb-24 sm:pb-28">
      {showDefaultSceneBg && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0 bg-cover bg-right-bottom bg-no-repeat"
          style={{ backgroundImage: 'url("/images/bg-exam-safety.jpg")' }}
        />
      )}

      <div className="evn-orbit-card evn-orbit-amber relative z-10 mx-auto w-full max-w-md rounded-3xl border bg-white/92 p-7 shadow-[0_20px_50px_-16px_rgba(15,23,42,0.18)] backdrop-blur-md sm:p-8">
        <span aria-hidden="true" className="evn-orbit-ring" />
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-900 to-blue-900 text-amber-300 shadow-md">
          <ShieldCheck className="h-7 w-7" />
        </div>

        <h1 className="mt-5 text-center text-2xl font-bold text-slate-900">
          {siteContent.adminLoginTitle}
        </h1>
        {siteContent.adminLoginSubtitle && (
          <p className="mt-1.5 text-center text-sm text-slate-500">
            {siteContent.adminLoginSubtitle}
          </p>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Tên đăng nhập
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Nhập tên đăng nhập"
                required
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3.5 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Mật khẩu
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Nhập mật khẩu"
                required
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3.5 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="w-full rounded-xl bg-slate-900 py-3 text-sm font-bold text-white transition-colors hover:bg-blue-700"
          >
            Đăng nhập vào Quản trị
          </button>
        </form>

        {/* Optional Admin Login Note */}
        {siteContent.adminLoginNote && (
          <div className="mt-5 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs leading-relaxed text-slate-700">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
            <div className="whitespace-pre-line">{siteContent.adminLoginNote}</div>
          </div>
        )}

        {/* Demo credentials box for MVP evaluation */}
        {siteContent.showDemoCredentials && (
          <div className="mt-5 rounded-xl border border-blue-100 bg-blue-50/70 p-3.5 text-xs text-slate-700">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 font-semibold text-blue-900">
                <KeyRound className="h-3.5 w-3.5" />
                <span>Tài khoản dùng thử (MVP):</span>
              </div>
              <button
                type="button"
                onClick={handleQuickFill}
                className="rounded-md bg-blue-100 px-2 py-1 text-[11px] font-semibold text-blue-800 hover:bg-blue-200"
              >
                Điền nhanh
              </button>
            </div>
            <div className="mt-1.5 flex gap-4 font-mono text-slate-600">
              <span>
                User: <strong className="text-slate-900">{DEMO_USER}</strong>
              </span>
              <span>
                Pass: <strong className="text-slate-900">{DEMO_PASS}</strong>
              </span>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={onBackToUser}
          className="mt-5 inline-flex w-full items-center justify-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Quay lại giao diện Người học</span>
        </button>
      </div>
    </div>
  );
}
