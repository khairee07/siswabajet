import React, { useState } from 'react';
import {
  Bell,
  Camera,
  ChevronRight,
  HandCoins,
  Home,
  Lightbulb,
  PieChart,
  Plus,
  Receipt,
  Settings,
  Users,
  Wallet,
} from 'lucide-react';
import { t } from '../i18n';
import {
  formatCampusName,
  formatMalaysiaHeaderDate,
  formatRM,
  getShortMonthFromKey,
  pickSmartMoneyTip,
  type SmartMoneyTipResult,
} from '../store';
import type {
  AppAlert,
  BudgetCycleMode,
  Language,
  NavTab,
  SplitGroup,
  UserProfile,
} from '../types';
import { OfflineIndicator } from './PwaHelpers';
import { useAndroidBackHandler } from '../utils/androidBack';

interface AppShellProps {
  lang: Language;
  now: Date;
  selectedMonthKey: string;
  cycleMode: BudgetCycleMode;
  activeTab: NavTab;
  breadcrumbCurrent: string;
  breadcrumbParent?: string;
  onBreadcrumbParentClick?: () => void;
  onSelectTab: (tab: NavTab) => void;
  onOpenQuickAdd: () => void;
  onOpenPhotoViewer?: () => void;
  user: UserProfile;
  activeGroup?: SplitGroup;
  remainingBalance: number;
  daysLeft: number;
  daysRemainingAfterToday?: number;
  alerts: AppAlert[];
  debtSummary?: {
    totalOwedRemaining: number;
    totalLentRemaining: number;
    netPosition: number;
  };
  smartTip?: SmartMoneyTipResult;
  onCycleSmartTip?: () => void;
  children: React.ReactNode;
}

const MOBILE_NAV_ITEMS: Array<{
  id: NavTab;
  Icon: React.FC<{ size?: number }>;
  key: 'nav_dashboard' | 'nav_expenses' | 'nav_groups' | 'nav_insights' | 'nav_profile';
}> = [
  { id: 'dashboard', Icon: Home, key: 'nav_dashboard' },
  { id: 'expenses', Icon: Receipt, key: 'nav_expenses' },
  { id: 'groups', Icon: Users, key: 'nav_groups' },
  { id: 'insights', Icon: PieChart, key: 'nav_insights' },
  { id: 'profile', Icon: Settings, key: 'nav_profile' },
];

const DESKTOP_NAV_ITEMS: Array<{
  id: NavTab;
  Icon: React.FC<{ size?: number }>;
  key:
    | 'nav_dashboard'
    | 'nav_expenses'
    | 'nav_groups'
    | 'nav_debts'
    | 'nav_insights'
    | 'nav_profile';
}> = [
  { id: 'dashboard', Icon: Home, key: 'nav_dashboard' },
  { id: 'expenses', Icon: Receipt, key: 'nav_expenses' },
  { id: 'groups', Icon: Users, key: 'nav_groups' },
  { id: 'debts', Icon: HandCoins, key: 'nav_debts' },
  { id: 'insights', Icon: PieChart, key: 'nav_insights' },
  { id: 'profile', Icon: Settings, key: 'nav_profile' },
];

export const AppShell: React.FC<AppShellProps> = ({
  lang,
  now,
  selectedMonthKey,
  cycleMode,
  activeTab,
  breadcrumbCurrent,
  breadcrumbParent,
  onBreadcrumbParentClick,
  onSelectTab,
  onOpenQuickAdd,
  onOpenPhotoViewer,
  user,
  activeGroup,
  remainingBalance,
  daysLeft,
  daysRemainingAfterToday,
  alerts,
  debtSummary,
  smartTip,
  onCycleSmartTip,
  children,
}) => {
  const [alertsOpen, setAlertsOpen] = useState(false);
  useAndroidBackHandler(alertsOpen, () => {
    setAlertsOpen(false);
    return true;
  });
  const activeTip = smartTip ?? pickSmartMoneyTip({ now, remaining: remainingBalance });
  const calendarDaysRemaining = daysRemainingAfterToday ?? Math.max(0, daysLeft - 1);

  const userInitials = user.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  const liveDateLabel = formatMalaysiaHeaderDate(lang, now);
  const displayCampus = formatCampusName(user.campus) || user.campus;

  const mobilePageTitle =
    activeTab === 'dashboard'
      ? t(lang, 'nav_dashboard')
      : activeTab === 'expenses'
        ? t(lang, 'nav_expenses')
        : activeTab === 'groups'
          ? t(lang, 'nav_groups')
          : activeTab === 'debts'
            ? t(lang, 'debts_title')
            : activeTab === 'insights'
              ? t(lang, 'nav_insights')
              : t(lang, 'nav_profile');

  return (
    <div className="min-h-dvh w-full overflow-x-hidden ambient-canvas text-on-surface selection:bg-primary-fixed selection:text-on-primary-fixed flex">
      {/* Persistent Desktop Left Sidebar (240px) */}
      <aside className="hidden md:flex fixed top-0 left-0 bottom-0 w-[240px] z-40 glass-sidebar flex-col justify-between p-4">
        <div>
          <button
            type="button"
            onClick={() => onSelectTab('dashboard')}
            className="w-full flex items-center gap-2.5 px-2 py-2 mb-6 rounded-xl hover:bg-surface-container/60 transition-all text-left"
          >
            <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center text-on-primary shadow-sm shrink-0">
              <Wallet size={20} />
            </div>
            <span className="text-[22px] leading-7 font-extrabold tracking-tight text-primary whitespace-nowrap">
              {t(lang, 'brand')}
            </span>
          </button>

          <nav aria-label="Main Navigation" className="flex flex-col gap-1">
            {DESKTOP_NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              const NavIcon = item.Icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => onSelectTab(item.id)}
                  className={`flex items-center gap-3 px-4 min-h-[44px] rounded-xl text-sm font-semibold transition-all active:scale-[0.98] whitespace-nowrap ${
                    isActive
                      ? 'bg-primary-container text-on-primary-container shadow-sm'
                      : 'text-on-surface-variant hover:bg-surface-container/60'
                  }`}
                >
                  <NavIcon size={18} />
                  <span>{t(lang, item.key)}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Contextual Sidebar Card */}
        {activeTab === 'debts' && debtSummary ? (
          <div className="glass-card rounded-2xl p-4 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-on-primary-fixed bg-primary-fixed px-2.5 py-0.5 rounded-full">
                {t(lang, 'nav_debts')}
              </span>
              <HandCoins size={16} className="text-on-surface-variant" />
            </div>
            <div className="space-y-1 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-on-surface-variant">{t(lang, 'i_owe')}</span>
                <span className="font-bold text-danger tabular-nums">
                  {formatRM(debtSummary.totalOwedRemaining)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-on-surface-variant">{t(lang, 'owed_to_me')}</span>
                <span className="font-bold text-success tabular-nums">
                  {formatRM(debtSummary.totalLentRemaining)}
                </span>
              </div>
            </div>
            <div className="pt-2 border-t border-outline-variant/40 flex items-center justify-between">
              <span className="text-xs text-on-surface-variant">{t(lang, 'net_position')}</span>
              <span className="text-sm font-semibold text-on-surface tabular-nums">
                {debtSummary.netPosition > 0 ? '+' : debtSummary.netPosition < 0 ? '-' : ''}
                {formatRM(Math.abs(debtSummary.netPosition))}
              </span>
            </div>
          </div>
        ) : activeTab === 'groups' && activeGroup ? (
          <div className="glass-card rounded-2xl p-4 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-on-primary-fixed bg-primary-fixed px-2.5 py-0.5 rounded-full">
                {t(lang, 'active_group')}
              </span>
              <Users size={16} className="text-on-surface-variant" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-on-surface truncate">{activeGroup.name}</h3>
              <p className="text-xs text-on-surface-variant mt-0.5 truncate">{activeGroup.location}</p>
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
            <span className="text-[11px] font-medium text-on-surface-variant">
              {t(lang, 'remaining')}
            </span>
            <p className="text-[18px] font-semibold text-on-surface tabular-nums">
              {formatRM(remainingBalance)}
            </p>
            <p className="text-xs text-on-surface-variant tabular-nums">
              {cycleMode === 'payday'
                ? lang === 'bm'
                  ? `${daysLeft} hari lagi ke hari gaji`
                  : `${daysLeft} day${daysLeft === 1 ? '' : 's'} until payday`
                : lang === 'en'
                  ? `${calendarDaysRemaining} ${calendarDaysRemaining === 1 ? 'day' : 'days'} left in ${getShortMonthFromKey(selectedMonthKey, lang)}`
                  : `${calendarDaysRemaining} hari lagi dalam ${getShortMonthFromKey(selectedMonthKey, lang)}`}
            </p>
          </div>
        ) : activeTab === 'profile' ? (
          <button
            type="button"
            onClick={() => onOpenPhotoViewer?.()}
            className="glass-card rounded-2xl p-3 flex items-center gap-2.5 text-left hover:bg-surface-container/60 active:scale-[0.98] transition-all w-full"
          >
            {user.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.name}
                className="w-10 h-10 rounded-full object-cover border border-outline-variant/40 shrink-0"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-primary-fixed text-on-primary-fixed-variant flex items-center justify-center text-sm font-semibold shrink-0">
                {userInitials || 'SB'}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-sm font-semibold text-on-surface truncate">{user.name}</p>
              <p className="text-xs text-on-surface-variant truncate">{displayCampus}</p>
            </div>
          </button>
        ) : (
          <div className="glass-card rounded-2xl p-4 bg-primary-fixed/25 transition-colors flex flex-col gap-2">
            <button
              type="button"
              onClick={onCycleSmartTip}
              className="text-left flex flex-col gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg"
            >
              <div key={activeTip.id || activeTip.topicEn} className="smart-tip-enter flex flex-col gap-2">
                <div className="flex items-center gap-1.5 text-primary min-w-0">
                  <Lightbulb size={15} className="shrink-0" />
                  <span className="text-xs font-semibold truncate">
                    {t(lang, 'semester_tip')} · {lang === 'bm' ? activeTip.topicBm : activeTip.topicEn}
                  </span>
                </div>
                <p className="text-xs text-on-surface-variant leading-relaxed">
                  {lang === 'bm' ? activeTip.textBm : activeTip.textEn}
                </p>
              </div>
            </button>
            {activeTip.actionTab && (activeTip.actionLabelEn || activeTip.actionLabelBm) && (
              <button
                type="button"
                onClick={() => onSelectTab(activeTip.actionTab!)}
                className="self-start text-[11px] font-semibold text-primary hover:underline inline-flex items-center gap-1 pt-0.5"
              >
                <span>{lang === 'bm' ? activeTip.actionLabelBm : activeTip.actionLabelEn}</span>
                <ChevronRight size={12} />
              </button>
            )}
          </div>
        )}
      </aside>

      {/* Main Shell */}
      <div className="flex-1 md:pl-[240px] min-h-dvh flex flex-col min-w-0 pb-40 md:pb-12">
        {/* TopAppBar: Clean safe-area header */}
        <header className="sticky top-0 z-30 flex justify-between items-center w-full px-4 md:px-6 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2.5 bg-surface/92 backdrop-blur-md gap-3 border-b border-outline-variant/25">
          {/* Mobile Header Left: Page Title + Date ONLY (no breadcrumbs) */}
          <div className="md:hidden flex flex-col min-w-0">
            <span className="text-base font-bold text-on-surface truncate leading-tight">
              {mobilePageTitle}
            </span>
            <p className="text-xs font-medium text-on-surface-variant truncate">
              {liveDateLabel}
            </p>
          </div>

          {/* Desktop Header Left: Brand/Breadcrumb + Live Malaysia Date */}
          <div className="hidden md:flex flex-col min-w-0">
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
              <ChevronRight size={14} className="text-on-surface-variant shrink-0" />
              <span className="text-on-surface truncate">{breadcrumbCurrent}</span>
            </nav>
            <p className="text-xs font-medium text-on-surface-variant truncate">
              {liveDateLabel}
            </p>
          </div>

          {/* Right Controls: Offline status (when offline) + Mobile Debts Shortcut + Alerts Bell */}
          <div className="flex items-center gap-2 shrink-0">
            <OfflineIndicator lang={lang} />

            <button
              type="button"
              aria-label={t(lang, 'debts_title')}
              title={t(lang, 'debts_title')}
              onClick={() => onSelectTab('debts')}
              className={`md:hidden w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl border flex items-center justify-center transition-colors ${
                activeTab === 'debts'
                  ? 'bg-primary text-on-primary border-primary shadow-sm'
                  : 'bg-surface-container-low/90 border-outline-variant/35 text-on-surface hover:bg-surface-container'
              }`}
            >
              <HandCoins size={18} />
            </button>

            <div className="relative">
              <button
                type="button"
                aria-label={lang === 'bm' ? 'Peringatan' : 'Reminders'}
                onClick={() => setAlertsOpen((v) => !v)}
                className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl bg-surface-container-low/90 border border-outline-variant/35 flex items-center justify-center text-on-surface hover:bg-surface-container transition-colors relative"
              >
                <Bell size={18} />
                {alerts.length > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-danger text-white text-[10px] font-bold flex items-center justify-center">
                    {alerts.length}
                  </span>
                )}
              </button>

              {alertsOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    aria-hidden="true"
                    onClick={() => setAlertsOpen(false)}
                  />
                  <div className="fixed inset-x-4 top-[calc(env(safe-area-inset-top)+4rem)] sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-80 glass-card bg-surface-container-lowest/98 rounded-2xl p-4 shadow-2xl border border-outline-variant/40 z-50 flex flex-col gap-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-on-surface uppercase tracking-wider">
                        {lang === 'bm' ? 'Peringatan Bajet' : 'Budget Alerts'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setAlertsOpen(false)}
                        className="min-h-[40px] px-2.5 text-xs text-primary font-semibold"
                      >
                        {lang === 'bm' ? 'Tutup' : 'Close'}
                      </button>
                    </div>
                    {alerts.length === 0 ? (
                      <p className="text-sm text-on-surface-variant py-2">
                        {lang === 'bm'
                          ? 'Semua terkawal! Tiada amaran buat masa ini.'
                          : 'All clear! No alerts right now.'}
                      </p>
                    ) : (
                      <div className="space-y-2 max-h-64 overflow-y-auto">
                        {alerts.map((al) => (
                          <button
                            key={al.id}
                            type="button"
                            onClick={() => {
                              if (al.actionTab) onSelectTab(al.actionTab);
                              setAlertsOpen(false);
                            }}
                            className={`w-full text-left p-3 rounded-xl border text-xs transition-colors ${
                              al.tone === 'danger'
                                ? 'bg-error-container/50 border-danger/30 text-on-surface'
                                : al.tone === 'warning'
                                  ? 'bg-secondary-fixed/50 border-warning/30 text-on-surface'
                                  : 'bg-surface-container-low border-outline-variant/40 text-on-surface'
                            }`}
                          >
                            <p className="font-bold text-sm">{al.title}</p>
                            <p className="text-on-surface-variant mt-0.5 leading-snug">{al.message}</p>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 md:px-6 pt-4 sm:pt-6 flex flex-col gap-4 sm:gap-5 min-w-0">
          {children}
        </main>
      </div>

      {/* Global Floating "+" Quick-Add FAB (56px, safe-area offset above mobile bottom bar) */}
      <button
        type="button"
        aria-label={t(lang, 'quick_add')}
        title={t(lang, 'quick_add')}
        onClick={onOpenQuickAdd}
        className="fixed bottom-[calc(env(safe-area-inset-bottom)+84px)] right-4 md:bottom-7 md:right-7 z-40 w-14 h-14 md:w-auto md:px-5 rounded-full bg-primary hover:bg-primary-container text-on-primary shadow-xl flex items-center justify-center gap-2 font-bold text-sm active:scale-95 transition-all"
      >
        <Plus size={24} />
        <span className="hidden md:inline">{t(lang, 'quick_add')}</span>
      </button>

      {/* Mobile Fixed Bottom Tab Bar (5 equal items + safe area bottom) */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 grid grid-cols-5 items-center px-1.5 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] bg-surface/96 backdrop-blur-lg shadow-[0_-4px_20px_-4px_rgba(15,23,42,0.08)] border-t border-outline-variant/30"
      >
        {MOBILE_NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          const NavIcon = item.Icon;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onSelectTab(item.id)}
              className={`flex flex-col items-center justify-center px-1 py-1.5 rounded-xl active:scale-95 transition-all min-w-0 min-h-[52px] ${
                isActive
                  ? 'bg-primary/14 text-primary font-bold'
                  : 'text-on-surface-variant hover:bg-surface-container/60'
              }`}
            >
              <NavIcon size={20} />
              <span className="text-[11px] leading-tight truncate max-w-full mt-1">
                {t(lang, item.key)}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
