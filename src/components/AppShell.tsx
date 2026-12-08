import React, { useState } from 'react';
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  Home,
  Lightbulb,
  PieChart,
  Plus,
  Receipt,
  RotateCcw,
  Settings,
  Users,
  Wallet,
} from 'lucide-react';
import { t } from '../i18n';
import {
  formatCycleLabel,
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

interface AppShellProps {
  lang: Language;
  now: Date;
  todayMonthKey: string;
  selectedMonthKey: string;
  cycleMode: BudgetCycleMode;
  paydayDay: number;
  onShiftMonth: (delta: number) => void;
  onBackToCurrentMonth: () => void;
  activeTab: NavTab;
  breadcrumbCurrent: string;
  breadcrumbParent?: string;
  onBreadcrumbParentClick?: () => void;
  onSelectTab: (tab: NavTab) => void;
  onOpenQuickAdd: () => void;
  user: UserProfile;
  activeGroup?: SplitGroup;
  remainingBalance: number;
  daysLeft: number;
  daysRemainingAfterToday?: number;
  alerts: AppAlert[];
  smartTip?: SmartMoneyTipResult;
  onCycleSmartTip?: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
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

export const AppShell: React.FC<AppShellProps> = ({
  lang,
  now,
  todayMonthKey,
  selectedMonthKey,
  cycleMode,
  paydayDay,
  onShiftMonth,
  onBackToCurrentMonth,
  activeTab,
  breadcrumbCurrent,
  breadcrumbParent,
  onBreadcrumbParentClick,
  onSelectTab,
  onOpenQuickAdd,
  user,
  activeGroup,
  remainingBalance,
  daysLeft,
  daysRemainingAfterToday,
  alerts,
  smartTip,
  onCycleSmartTip,
  children,
}) => {
  const [alertsOpen, setAlertsOpen] = useState(false);
  const activeTip = smartTip ?? pickSmartMoneyTip({ now, remaining: remainingBalance });
  const calendarDaysRemaining = daysRemainingAfterToday ?? Math.max(0, daysLeft - 1);

  const userInitials = user.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  const liveDateLabel = formatMalaysiaHeaderDate(lang, now);
  const selectedMonthLabel = formatCycleLabel(selectedMonthKey, cycleMode, paydayDay, lang);
  const isNotCurrentMonth = selectedMonthKey !== todayMonthKey;
  const backToCurrentLabel =
    cycleMode === 'payday'
      ? lang === 'bm'
        ? 'Kembali ke kitaran ini'
        : 'Back to this cycle'
      : t(lang, 'back_to_this_month');
  const backToCurrentShortLabel =
    cycleMode === 'payday'
      ? lang === 'bm'
        ? 'Kitaran ini'
        : 'This cycle'
      : lang === 'bm'
        ? 'Bulan ini'
        : 'This month';

  return (
    <div className="min-h-screen ambient-canvas text-on-surface selection:bg-primary-fixed selection:text-on-primary-fixed flex">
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
            {NAV_ITEMS.map((item) => {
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
        {activeTab === 'groups' && activeGroup ? (
          <div className="glass-card rounded-2xl p-4 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-on-primary-fixed bg-primary-fixed px-2.5 py-0.5 rounded-full">
                {t(lang, 'active_group')}
              </span>
              <Users size={16} className="text-on-surface-variant" />
            </div>
            <div>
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
          <div className="glass-card rounded-2xl p-2.5 flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-full bg-primary-fixed text-on-primary-fixed-variant flex items-center justify-center text-sm font-semibold shrink-0">
              {userInitials || 'SB'}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-on-surface truncate">{user.name}</p>
              <p className="text-xs text-on-surface-variant truncate">{user.campus}</p>
            </div>
          </div>
        ) : (
          <div className="glass-card rounded-xl p-4 bg-primary-fixed/25 transition-colors flex flex-col gap-2">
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
      <div className="flex-1 md:pl-[240px] min-h-screen flex flex-col min-w-0 pb-[calc(7.5rem+env(safe-area-inset-bottom))] md:pb-12">
        {/* TopAppBar: Clean title/date, period selector, and alerts */}
        <header className="sticky top-0 z-30 flex flex-wrap justify-between items-center w-full px-3.5 sm:px-4 md:px-6 py-2 bg-surface/90 backdrop-blur-md gap-2 sm:gap-3 border-b border-outline-variant/25">
          {/* Left: Breadcrumb + Live Malaysia Date */}
          <div className="flex flex-col min-w-0">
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
            <p className="text-[11px] font-medium text-on-surface-variant truncate">
              {liveDateLabel}
            </p>
          </div>

          {/* Month / Cycle Switcher (sleek full-width bar on mobile, centered on desktop) */}
          <div className="order-last sm:order-none w-full sm:w-auto flex items-center justify-center">
            <div className="w-full sm:w-auto inline-flex items-center justify-between sm:justify-center rounded-xl bg-surface-container-low/80 border border-outline-variant/30 px-1 py-0.5 gap-1">
              <button
                type="button"
                aria-label={
                  cycleMode === 'payday'
                    ? lang === 'bm'
                      ? 'Kitaran sebelumnya'
                      : 'Previous cycle'
                    : lang === 'bm'
                      ? 'Bulan sebelumnya'
                      : 'Previous month'
                }
                onClick={() => onShiftMonth(-1)}
                className="w-9 h-9 sm:w-8 sm:h-8 rounded-lg hover:bg-surface-container active:scale-95 flex items-center justify-center text-on-surface-variant shrink-0"
              >
                <ChevronLeft size={16} />
              </button>
              <div className="flex items-center justify-center gap-1.5 min-w-0 px-1.5">
                <span className="text-xs font-bold text-on-surface truncate">
                  {selectedMonthLabel}
                </span>
                {isNotCurrentMonth && (
                  <button
                    type="button"
                    onClick={onBackToCurrentMonth}
                    title={backToCurrentLabel}
                    className="min-h-[28px] px-2.5 py-0.5 rounded-lg bg-primary text-on-primary text-[11px] font-semibold inline-flex items-center gap-1 hover:bg-primary-container active:scale-95 whitespace-nowrap shrink-0"
                  >
                    <RotateCcw size={11} />
                    <span className="sm:hidden">{backToCurrentShortLabel}</span>
                    <span className="hidden sm:inline">{backToCurrentLabel}</span>
                  </button>
                )}
              </div>
              <button
                type="button"
                aria-label={
                  cycleMode === 'payday'
                    ? lang === 'bm'
                      ? 'Kitaran berikutnya'
                      : 'Next cycle'
                    : lang === 'bm'
                      ? 'Bulan berikutnya'
                      : 'Next month'
                }
                onClick={() => onShiftMonth(1)}
                className="w-9 h-9 sm:w-8 sm:h-8 rounded-lg hover:bg-surface-container active:scale-95 flex items-center justify-center text-on-surface-variant shrink-0"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>

          {/* Right Controls: Offline status (when offline) + Alerts Bell */}
          <div className="flex items-center gap-2 shrink-0">
            <OfflineIndicator lang={lang} />

            {/* Alerts Bell */}
            <div className="relative">
              <button
                type="button"
                aria-label={lang === 'bm' ? 'Peringatan' : 'Reminders'}
                onClick={() => setAlertsOpen((v) => !v)}
                className="w-10 h-10 rounded-xl bg-surface-container-low/80 border border-outline-variant/30 flex items-center justify-center text-on-surface hover:bg-surface-container transition-colors relative"
              >
                <Bell size={17} />
                {alerts.length > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-danger text-white text-[10px] font-bold flex items-center justify-center">
                    {alerts.length}
                  </span>
                )}
              </button>

              {alertsOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[90vw] glass-card bg-surface-container-lowest/95 rounded-2xl p-4 shadow-2xl border border-outline-variant/40 z-50 flex flex-col gap-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-on-surface uppercase tracking-wider">
                      {lang === 'bm' ? 'Peringatan Bajet' : 'Budget Alerts'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setAlertsOpen(false)}
                      className="text-xs text-primary font-semibold"
                    >
                      {lang === 'bm' ? 'Tutup' : 'Close'}
                    </button>
                  </div>
                  {alerts.length === 0 ? (
                    <p className="text-xs text-on-surface-variant py-2">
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
                          <p className="font-bold">{al.title}</p>
                          <p className="text-on-surface-variant mt-0.5 leading-snug">{al.message}</p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 md:px-6 pt-4 sm:pt-6 flex flex-col gap-5 sm:gap-6">
          {children}
        </main>
      </div>

      {/* Global Floating "+" Quick-Add FAB */}
      <button
        type="button"
        aria-label={t(lang, 'quick_add')}
        title={t(lang, 'quick_add')}
        onClick={onOpenQuickAdd}
        className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] right-4 md:bottom-7 md:right-7 z-40 h-14 px-5 rounded-full bg-primary hover:bg-primary-container text-on-primary shadow-xl flex items-center gap-2 font-bold text-sm active:scale-95 transition-all"
      >
        <Plus size={22} />
        <span className="hidden sm:inline">{t(lang, 'quick_add')}</span>
      </button>

      {/* Mobile BottomNavBar */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 w-full z-50 flex justify-around items-center px-1.5 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] bg-surface/95 backdrop-blur-lg rounded-t-2xl shadow-lg border-t border-outline-variant/30"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          const NavIcon = item.Icon;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onSelectTab(item.id)}
              className={`flex-1 flex flex-col items-center justify-center px-1.5 py-1.5 rounded-xl active:scale-95 transition-all min-w-[56px] min-h-[52px] ${
                isActive
                  ? 'bg-primary-container text-on-primary-container'
                  : 'text-on-surface-variant hover:bg-surface-container/60'
              }`}
            >
              <NavIcon size={19} />
              <span className="text-[11px] font-medium whitespace-nowrap mt-0.5">
                {t(lang, item.key)}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
