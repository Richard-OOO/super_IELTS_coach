import { LogIn, LogOut } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { AppView } from '../types/ielts';

interface TopBarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onStartPrimary: () => void;
  isLiveConnected: boolean;
  user: User | null;
  authReady: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
}

const NAV_ITEMS: Array<{ id: AppView; label: string }> = [
  { id: 'studio', label: '模考练习' },
  { id: 'topics', label: '题库导入' },
  { id: 'skill', label: '评分标准' },
  { id: 'history', label: '提交明细' },
];

export function TopBar({
  activeView,
  onNavigate,
  onStartPrimary,
  isLiveConnected,
  user,
  authReady,
  onSignIn,
  onSignOut,
}: TopBarProps) {
  const shortName =
    user?.displayName?.split(' ')[0] || user?.email?.split('@')[0] || '已登录';

  return (
    <header className="sticky top-0 z-30 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-[#E5E7EB]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Brand Wordmark (returns to standalone landing page) */}
        <button
          type="button"
          onClick={() => onNavigate('intro')}
          title="返回产品首页"
          className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#0F172A] hover:text-[#172554] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E3A8A]"
        >
          BandCraft 雅思口语
        </button>

        {/* Zone 2: 4 concise single-line app workspace links (no intro tab) */}
        <nav
          aria-label="主导航"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          {NAV_ITEMS.map((item) => {
            const isActive =
              activeView === item.id ||
              (item.id === 'history' && activeView === 'report');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E3A8A] ${
                  isActive
                    ? 'text-[#0F172A] font-semibold'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[19px] h-0.5 bg-[#172554]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Auth action + Primary CTA */}
        <div className="flex items-center gap-2.5 shrink-0">
          {authReady &&
            (user ? (
              <button
                type="button"
                onClick={onSignOut}
                title={`退出账号 ${user.email || ''}`}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#334155] bg-white border border-[#CBD5E1] hover:bg-[#F8FAFC] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <span className="max-w-[76px] truncate">{shortName}</span>
                <LogOut className="w-3.5 h-3.5 text-[#64748B]" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#172554] bg-white border border-[#CBD5E1] hover:bg-[#F8FAFC] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Google 云端登录</span>
                <span className="sm:hidden">登录</span>
              </button>
            ))}

          <button
            type="button"
            onClick={onStartPrimary}
            className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] ${
              isLiveConnected
                ? 'bg-[#9F1239] text-white hover:bg-[#881337]'
                : 'bg-[#172554] text-white hover:bg-[#1E3A8A]'
            }`}
          >
            {isLiveConnected ? '返回实时考场' : '进入实景模考'}
          </button>
        </div>
      </div>

      {/* Compact single-row mobile navigation */}
      <nav
        aria-label="移动端导航"
        className="md:hidden border-t border-[#E5E7EB] px-3 py-2 flex items-center justify-between gap-1.5 overflow-x-auto bg-[#FAF9F6]"
      >
        {NAV_ITEMS.map((item) => {
          const isActive =
            activeView === item.id ||
            (item.id === 'history' && activeView === 'report');
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                isActive
                  ? 'bg-[#172554] text-white'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
