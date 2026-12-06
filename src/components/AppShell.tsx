import React from 'react';
import { t } from '../i18n';
import { formatRM, getShortMonth } from '../store';
import type { Language, NavTab, SplitGroup, UserProfile } from '../types';

interface AppShellProps {
  lang: Language;
  activeTab: NavTab;
  breadcrumbCurrent: string;
  breadcrumbParent?: string;
  onBreadcrumbParentClick?: () => void;
  onSelectTab: (tab: NavTab) => void;
  onToggleLang: () => void;
  onOpenQuickAdd: () => void;
  showQuickAddButton?: boolean;
  user: UserProfile;
  activeGroup?: SplitGroup;
  remainingBalance: number;
  daysLeft: number;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{ id: NavTab; icon: string; key: 'nav_dashboard' | 'nav_expenses' | 'nav_groups' | 'nav_insights' | 'nav_profile' }> = [
  { id: 'dashboard', icon: 'home', key: 'nav_dashboard' },
  { id: 'expenses', icon: 'receipt_long', key: 'nav_expenses' },
  { id: 'groups', icon: 'group', key: 'nav_groups' },
  { id: 'insights', icon: 'insights', key: 'nav_insights' },
  { id: 'profile', icon: 'person', key: 'nav_profile' },
];

export const AppShell: React.FC<AppShellProps> = ({
  lang,
  activeTab,
  breadcrumbCurrent,
  breadcrumbParent,
  onBreadcrumbParentClick,
  onSelectTab,
  onToggleLang,
  onOpenQuickAdd,
  showQuickAddButton = false,
  user,
  activeGroup,
  remainingBalance,
  daysLeft,
  children,
}) => {
  const userInitials = user.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  return (
    <div className="min-h-screen ambient-canvas text-on-surface selection:bg-primary-fixed selection:text-on-primary-fixed flex">
      {/* Persistent Desktop Left Sidebar (240px) */}
      <aside className="hidden md:flex fixed top-0 left-0 bottom-0 w-[240px] z-40 glass-sidebar flex-col justify-between p-4">
        <div>
          {/* Brand Anchor */}
          <button
            type="button"
            onClick={() => onSelectTab('dashboard')}
            className="w-full flex items-center gap-2.5 px-2 py-2 mb-6 rounded-xl hover:bg-surface-container/60 transition-all duration-200 text-left"
          >
            <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center text-on-primary shadow-sm shrink-0">
              <span className="material-symbols-outlined text-[22px]">account_balance_wallet</span>
            </div>
            <span className="text-[22px] leading-7 font-extrabold tracking-tight text-primary whitespace-nowrap">
              {t(lang, 'brand')}
            </span>
          </button>

          {/* Navigation Links */}
          <nav aria-label="Main Navigation" className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => onSelectTab(item.id)}
                  className={`flex items-center gap-3 px-4 min-h-[44px] rounded-xl text-sm font-semibold transition-all duration-200 active:scale-[0.98] whitespace-nowrap ${
                    isActive
                      ? 'bg-primary-container text-on-primary-container shadow-sm'
                      : 'text-on-surface-variant hover:bg-surface-container/60'
                  }`}
                >
                  <span
                    className={`material-symbols-outlined text-[20px] ${
                      isActive ? 'material-symbols-filled' : ''
                    }`}
                  >
                    {item.icon}
                  </span>
                  <span>{t(lang, item.key)}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Contextual Sidebar Bottom Card matching each Stitch screen */}
        {activeTab === 'groups' && activeGroup ? (
          <div className="glass-card rounded-2xl p-4 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-on-primary-fixed bg-primary-fixed px-2.5 py-0.5 rounded-full">
                {t(lang, 'active_group')}
              </span>
              <span className="material-symbols-outlined text-[18px] text-on-surface-variant">
                house
              </span>
            </div>
            <div>
              <h3 className="text-base font-semibold text-on-surface truncate">
                {activeGroup.name}
              </h3>
              <p className="text-xs text-on-surface-variant mt-0.5 truncate">
                {activeGroup.location}
              </p>
            </div>
            <div className="pt-2 border-t border-outline-variant/40 flex items-center justify-between">
              <span className="text-xs text-on-surface-variant">{t(lang, 'monthly_pool')}</span>
              <span className="text-sm font-semibold text-on-surface tabular-nums">
                {formatRM(activeGroup.monthlyPool)}
              </span>
            </div>
          </div>
        ) : activeTab === 'insights' ? (
          <div className="glass-card rounded-2xl p-4 flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-on-surface-variant">
                {t(lang, 'remaining')}
              </span>
              <span className="material-symbols-outlined text-[16px] text-success">check_circle</span>
            </div>
            <p className="text-[18px] font-semibold text-on-surface tabular-nums">
              {formatRM(remainingBalance)}
            </p>
            <p className="text-xs text-on-surface-variant tabular-nums">
              {daysLeft}{' '}
              {lang === 'en'
                ? `days left in ${getShortMonth(lang, 0)}`
                : `hari lagi dalam ${getShortMonth(lang, 0)}`}
            </p>
          </div>
        ) : activeTab === 'profile' ? (
          <div className="glass-card rounded-2xl p-2.5 flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-full bg-primary-fixed text-on-primary-fixed-variant flex items-center justify-center text-sm font-semibold shrink-0">
              {userInitials || 'AZ'}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-on-surface truncate">{user.name}</p>
              <p className="text-xs text-on-surface-variant truncate">{user.campus}</p>
            </div>
          </div>
        ) : (
          <div className="glass-card rounded-xl p-4 bg-primary-fixed/25">
            <div className="flex items-center gap-1.5 text-primary mb-1.5">
              <span className="material-symbols-outlined text-[18px]">lightbulb</span>
              <span className="text-xs font-semibold">{t(lang, 'semester_tip')}</span>
            </div>
            <p className="text-xs text-on-surface-variant leading-relaxed">
              {lang === 'en' ? (
                <>
                  Cooking dinner with housemates twice a week saves up to{' '}
                  <span className="font-semibold text-primary tabular-nums">RM 45</span> a month!
                </>
              ) : (
                <>
                  Memasak makan malam bersama rakan serumah dua kali seminggu jimat sehingga{' '}
                  <span className="font-semibold text-primary tabular-nums">RM 45</span> sebulan!
                </>
              )}
            </p>
          </div>
        )}
      </aside>

      {/* Main Shell */}
      <div className="flex-1 md:pl-[240px] min-h-screen flex flex-col min-w-0 pb-24 md:pb-8">
        {/* TopAppBar */}
        <header className="sticky top-0 z-30 flex justify-between items-center w-full px-4 md:px-6 py-2.5 bg-surface/80 backdrop-blur-md shadow-sm gap-4">
          {/* Left: Mobile Brand + Breadcrumb */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="md:hidden w-9 h-9 rounded-xl bg-primary flex items-center justify-center text-on-primary shrink-0">
              <span className="material-symbols-outlined text-[20px]">account_balance_wallet</span>
            </div>
            <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-sm font-semibold min-w-0">
              {breadcrumbParent ? (
                <button
                  type="button"
                  onClick={onBreadcrumbParentClick}
                  className="text-on-surface-variant hover:text-primary transition-colors whitespace-nowrap shrink-0"
                >
                  {breadcrumbParent}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onSelectTab('dashboard')}
                  className="font-extrabold text-primary tracking-tight whitespace-nowrap shrink-0"
                >
                  {t(lang, 'brand')}
                </button>
              )}
              <span className="material-symbols-outlined text-[16px] text-on-surface-variant shrink-0">
                chevron_right
              </span>
              <span className="text-on-surface truncate">{breadcrumbCurrent}</span>
            </nav>
          </div>

          {/* Right Actions */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              aria-label="Switch language"
              onClick={onToggleLang}
              className="min-h-[40px] px-3.5 rounded-full glass-card flex items-center gap-1.5 text-xs font-semibold text-on-surface hover:bg-surface-container/60 active:scale-95 transition-all duration-200 whitespace-nowrap shrink-0"
            >
              <span className="material-symbols-outlined text-[16px] text-primary">translate</span>
              <span className={lang === 'bm' ? 'text-primary font-bold' : 'text-on-surface-variant'}>
                BM
              </span>
              <span className="text-outline-variant">|</span>
              <span className={lang === 'en' ? 'text-primary font-bold' : 'text-on-surface-variant'}>
                EN
              </span>
            </button>

            {showQuickAddButton && (
              <button
                type="button"
                onClick={onOpenQuickAdd}
                className="min-h-[40px] px-4 rounded-xl bg-primary text-on-primary text-sm font-semibold flex items-center gap-1.5 shadow-sm hover:bg-primary-container active:scale-95 transition-all duration-200 whitespace-nowrap shrink-0"
              >
                <span className="material-symbols-outlined text-[20px]">add</span>
                <span className="hidden sm:inline">{t(lang, 'quick_add')}</span>
              </button>
            )}
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 md:px-6 pt-6 flex flex-col gap-6">
          {children}
        </main>
      </div>

      {/* Mobile BottomNavBar (hidden on md+) */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 w-full z-50 flex justify-around items-center px-2 py-1.5 bg-surface/90 backdrop-blur-lg rounded-t-xl shadow-lg border-t border-outline-variant/30"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onSelectTab(item.id)}
              className={`flex flex-col items-center justify-center px-2.5 py-1.5 rounded-xl active:scale-95 transition-all duration-200 min-w-[56px] ${
                isActive
                  ? 'bg-primary-container text-on-primary-container'
                  : 'text-on-surface-variant hover:bg-surface-container/60'
              }`}
            >
              <span
                className={`material-symbols-outlined text-[20px] ${
                  isActive ? 'material-symbols-filled' : ''
                }`}
              >
                {item.icon}
              </span>
              <span className="text-[11px] font-medium whitespace-nowrap">{t(lang, item.key)}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
