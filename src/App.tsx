import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookHeart,
  Calendar as CalendarIcon,
  Home,
  Settings,
  Target,
  WifiOff,
} from 'lucide-react';
import {
  ActiveReminderAlert,
  Activity,
  AppState,
  DailyVerse,
  FaithEntry,
  Goal,
  GOAL_CATEGORIES,
  NotificationSettings,
  TabId,
  UserProfile,
} from './types';
import {
  createInitialAppState,
  OFFICIAL_SKY_BG,
} from './data/initialData';
import {
  getCurrent2027DayOfYear,
  getToday2027ISO,
  getVerseByDayOfYear,
} from './data/verses2027';
import { loadAppState, saveAppState, syncAchievements } from './utils/storage';
import { computeActiveReminders } from './utils/notifications';
import { useOnlineStatus } from './hooks/usePWAInstall';
import { HomeView } from './components/HomeView';
import { GoalsSubView, GoalsView } from './components/GoalsView';
import { Calendar2027 } from './components/Calendar2027';
import { FaithView } from './components/FaithView';
import { SettingsView } from './components/SettingsView';
import { CelebrationModal } from './components/CelebrationModal';

const NAV_TABS: { id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }[] =
  [
    { id: 'inicio', label: 'Início', icon: Home },
    { id: 'metas', label: 'Minhas metas', icon: Target },
    { id: 'calendario', label: 'Calendário', icon: CalendarIcon },
    { id: 'fe', label: 'Minha fé', icon: BookHeart },
    { id: 'configuracoes', label: 'Configurações', icon: Settings },
  ];

export default function App() {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [activeTab, setActiveTab] = useState<TabId>('inicio');
  const [selectedMonth, setSelectedMonth] = useState<number>(0); // Janeiro 2027
  const [goalsSubView, setGoalsSubView] = useState<GoalsSubView>('lista');
  const [selectedGoalId, setSelectedGoalId] = useState<string | null>(null);
  const [showCelebration, setShowCelebration] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const isOnline = useOnlineStatus();

  const todayDayOfYear = useMemo(() => getCurrent2027DayOfYear(), []);
  const todayVerse = useMemo(() => getVerseByDayOfYear(todayDayOfYear), [todayDayOfYear]);
  const referenceDate2027 = useMemo(() => getToday2027ISO(), []);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Helper to update state, sync achievements & persist automatically
  const commitState = useCallback((updater: (prev: AppState) => AppState) => {
    setState((prev) => {
      const updated = updater(prev);
      const { nextState, newlyUnlocked27 } = syncAchievements(updated);
      saveAppState(nextState);
      if (newlyUnlocked27) {
        window.setTimeout(() => setShowCelebration(true), 250);
      }
      return nextState;
    });
  }, []);

  const activeReminders = useMemo(
    () => computeActiveReminders(state, referenceDate2027),
    [state, referenceDate2027]
  );

  // Handlers
  const handleNavigateTab = useCallback(
    (tab: TabId, opts?: { goalId?: string; goalsSubView?: GoalsSubView }) => {
      setActiveTab(tab);
      if (opts?.goalsSubView) setGoalsSubView(opts.goalsSubView);
      if (opts?.goalId) {
        setSelectedGoalId(opts.goalId);
        setGoalsSubView('lista');
      } else if (tab !== 'metas') {
        setSelectedGoalId(null);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  const handleSaveGoal = useCallback(
    (goalData: Omit<Goal, 'id' | 'createdAt'>, existingId?: string) => {
      commitState((prev) => {
        const nextCustomCategories =
          !GOAL_CATEGORIES.includes(goalData.category) &&
          !prev.customCategories.includes(goalData.category)
            ? [...prev.customCategories, goalData.category]
            : prev.customCategories;

        if (existingId) {
          return {
            ...prev,
            customCategories: nextCustomCategories,
            goals: prev.goals.map((g) => (g.id === existingId ? { ...g, ...goalData } : g)),
          };
        }
        const newGoal: Goal = {
          ...goalData,
          id: `goal-${Date.now()}`,
          createdAt: new Date().toISOString(),
        };
        return {
          ...prev,
          customCategories: nextCustomCategories,
          goals: [...prev.goals, newGoal],
        };
      });
      showToast(existingId ? 'Meta atualizada com sucesso.' : 'Nova meta cadastrada para 2027!');
    },
    [commitState, showToast]
  );

  const handleDeleteGoal = useCallback(
    (goalId: string) => {
      commitState((prev) => ({
        ...prev,
        goals: prev.goals.filter((g) => g.id !== goalId),
        activities: prev.activities.filter((a) => a.goalId !== goalId),
      }));
      showToast('Meta excluída e espaço liberado.');
    },
    [commitState, showToast]
  );

  const handleReorderGoalSlot = useCallback(
    (goalId: string, direction: 'up' | 'down') => {
      commitState((prev) => {
        const target = prev.goals.find((g) => g.id === goalId);
        if (!target) return prev;
        const desiredSlot = direction === 'up' ? target.slotNumber - 1 : target.slotNumber + 1;
        if (desiredSlot < 1 || desiredSlot > 27) return prev;

        const occupant = prev.goals.find((g) => g.slotNumber === desiredSlot);
        return {
          ...prev,
          goals: prev.goals.map((g) => {
            if (g.id === target.id) return { ...g, slotNumber: desiredSlot };
            if (occupant && g.id === occupant.id) return { ...g, slotNumber: target.slotNumber };
            return g;
          }),
        };
      });
    },
    [commitState]
  );

  const handleToggleManualGoalComplete = useCallback(
    (goalId: string) => {
      commitState((prev) => ({
        ...prev,
        goals: prev.goals.map((g) =>
          g.id === goalId ? { ...g, manualCompleted: !g.manualCompleted } : g
        ),
      }));
    },
    [commitState]
  );

  const handleAddActivity = useCallback(
    (activity: Omit<Activity, 'id' | 'createdAt' | 'completionHistory'>) => {
      commitState((prev) => {
        const newAct: Activity = {
          ...activity,
          id: `act-${Date.now()}`,
          completionHistory: [],
          createdAt: new Date().toISOString(),
        };
        return {
          ...prev,
          activities: [...prev.activities, newAct],
        };
      });
      showToast('Atividade adicionada ao seu planejamento de 2027.');
    },
    [commitState, showToast]
  );

  const handleToggleActivity = useCallback(
    (activityId: string) => {
      commitState((prev) => ({
        ...prev,
        activities: prev.activities.map((a) => {
          if (a.id !== activityId) return a;
          const nextStatus = a.status === 'concluida' ? 'pendente' : 'concluida';
          return {
            ...a,
            status: nextStatus,
            completionHistory:
              nextStatus === 'concluida'
                ? [...a.completionHistory, { completedAt: new Date().toISOString() }]
                : a.completionHistory,
          };
        }),
      }));
    },
    [commitState]
  );

  const handleDeleteActivity = useCallback(
    (activityId: string) => {
      commitState((prev) => ({
        ...prev,
        activities: prev.activities.filter((a) => a.id !== activityId),
      }));
      showToast('Atividade removida.');
    },
    [commitState, showToast]
  );

  const handleSnoozeReminder = useCallback(
    (alertId: string, minutes: number) => {
      const until = new Date(Date.now() + minutes * 60 * 1000).toISOString();
      commitState((prev) => ({
        ...prev,
        snoozedReminders: {
          ...prev.snoozedReminders,
          [alertId]: until,
        },
      }));
      showToast('Lembrete adiado por 1 hora.');
    },
    [commitState, showToast]
  );

  const handleCompleteFromReminder = useCallback(
    (alert: ActiveReminderAlert) => {
      if (alert.activityId) {
        handleToggleActivity(alert.activityId);
        showToast('Atividade concluída pelo lembrete!');
      }
    },
    [handleToggleActivity, showToast]
  );

  const handleToggleFavoriteVerse = useCallback(
    (dayOfYear: number) => {
      commitState((prev) => {
        const exists = prev.favoriteVerseDays.includes(dayOfYear);
        return {
          ...prev,
          favoriteVerseDays: exists
            ? prev.favoriteVerseDays.filter((d) => d !== dayOfYear)
            : [...prev.favoriteVerseDays, dayOfYear],
        };
      });
    },
    [commitState]
  );

  const handleRecordVerseViewed = useCallback(
    (dayOfYear: number) => {
      commitState((prev) => {
        const without = prev.viewedVerseDays.filter((d) => d !== dayOfYear);
        return {
          ...prev,
          viewedVerseDays: [...without, dayOfYear].slice(-40),
        };
      });
    },
    [commitState]
  );

  const handleShareVerse = useCallback(
    async (verse: DailyVerse) => {
      const shareText = `“${verse.text}”\n— ${verse.reference} (${verse.translation})\n\n27 METAS PARA 2027 🩵`;
      try {
        if (navigator.share) {
          await navigator.share({
            title: `Versículo do dia · ${verse.reference}`,
            text: shareText,
          });
          return;
        }
        await navigator.clipboard.writeText(shareText);
        showToast('Versículo copiado para compartilhar!');
      } catch {
        showToast('Versículo pronto para compartilhar.');
      }
    },
    [showToast]
  );

  const handleAddFaithEntry = useCallback(
    (entry: Omit<FaithEntry, 'id' | 'createdAt' | 'updatedAt'>) => {
      const now = new Date().toISOString();
      commitState((prev) => ({
        ...prev,
        faithEntries: [
          {
            ...entry,
            id: `faith-${Date.now()}`,
            createdAt: now,
            updatedAt: now,
          },
          ...prev.faithEntries,
        ],
      }));
      showToast('Anotação salva com privacidade em Minha Fé.');
    },
    [commitState, showToast]
  );

  const handleUpdateFaithEntry = useCallback(
    (entryId: string, patch: Partial<FaithEntry>) => {
      commitState((prev) => ({
        ...prev,
        faithEntries: prev.faithEntries.map((e) =>
          e.id === entryId ? { ...e, ...patch, updatedAt: new Date().toISOString() } : e
        ),
      }));
    },
    [commitState]
  );

  const handleDeleteFaithEntry = useCallback(
    (entryId: string) => {
      commitState((prev) => ({
        ...prev,
        faithEntries: prev.faithEntries.filter((e) => e.id !== entryId),
      }));
      showToast('Anotação removida.');
    },
    [commitState, showToast]
  );

  const handleUpdateProfile = useCallback(
    (patch: Partial<UserProfile>) => {
      commitState((prev) => ({
        ...prev,
        profile: { ...prev.profile, ...patch },
      }));
    },
    [commitState]
  );

  const handleUpdateNotifications = useCallback(
    (patch: Partial<NotificationSettings>) => {
      commitState((prev) => ({
        ...prev,
        notifications: { ...prev.notifications, ...patch },
      }));
    },
    [commitState]
  );

  const handleRestoreBackup = useCallback(
    (restored: AppState) => {
      commitState(() => restored);
    },
    [commitState]
  );

  const handleResetApp = useCallback(() => {
    commitState(() => createInitialAppState());
  }, [commitState]);

  return (
    <div className="relative min-h-dvh w-full text-[#0F2D3E]">
      {/* Official Exclusive Background Photograph — preserved identically with zero filters or color modifications */}
      <div className="fixed inset-0 -z-20 overflow-hidden bg-[#8ACCE0]" aria-hidden="true">
        <img
          src={OFFICIAL_SKY_BG}
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center"
        />
      </div>

      {/* Main Responsive Content Container (mobile-first ergonomic, full spacious desktop presence) */}
      <main className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-safe pt-5 sm:pt-8 pb-28 sm:pb-32">
        {activeTab === 'inicio' && (
          <HomeView
            state={state}
            todayVerse={todayVerse}
            selectedMonth={selectedMonth}
            onChangeMonth={setSelectedMonth}
            activeReminders={activeReminders}
            onToggleFavoriteVerse={handleToggleFavoriteVerse}
            onShareVerse={handleShareVerse}
            onToggleActivity={handleToggleActivity}
            onAddActivity={handleAddActivity}
            onDeleteActivity={handleDeleteActivity}
            onSnoozeReminder={handleSnoozeReminder}
            onCompleteFromReminder={handleCompleteFromReminder}
            onNavigateTab={handleNavigateTab}
          />
        )}

        {activeTab === 'metas' && (
          <GoalsView
            state={state}
            subView={goalsSubView}
            onChangeSubView={setGoalsSubView}
            selectedGoalId={selectedGoalId}
            onSelectGoalId={setSelectedGoalId}
            onSaveGoal={handleSaveGoal}
            onDeleteGoal={handleDeleteGoal}
            onReorderGoalSlot={handleReorderGoalSlot}
            onToggleManualGoalComplete={handleToggleManualGoalComplete}
            onAddActivity={handleAddActivity}
            onToggleActivity={handleToggleActivity}
            onDeleteActivity={handleDeleteActivity}
            onReplayCelebration={() => setShowCelebration(true)}
          />
        )}

        {activeTab === 'calendario' && (
          <div className="space-y-5 animate-settle">
            <header>
              <h1 className="font-display text-4xl sm:text-[42px] font-semibold text-[#0B3B52] sky-heading-light leading-tight">
                Calendário 2027
              </h1>
              <p className="text-sm text-[#144B65] sky-heading-light mt-0.5">
                Organize suas atividades, prazos e lembretes de janeiro a dezembro
              </p>
            </header>

            <Calendar2027
              goals={state.goals}
              activities={state.activities}
              selectedMonth={selectedMonth}
              onChangeMonth={setSelectedMonth}
              onToggleActivity={handleToggleActivity}
              onAddActivity={handleAddActivity}
              onDeleteActivity={handleDeleteActivity}
              onSelectGoal={(goalId) => handleNavigateTab('metas', { goalId })}
            />
          </div>
        )}

        {activeTab === 'fe' && (
          <FaithView
            state={state}
            onAddEntry={handleAddFaithEntry}
            onUpdateEntry={handleUpdateFaithEntry}
            onDeleteEntry={handleDeleteFaithEntry}
            onToggleFavoriteVerse={handleToggleFavoriteVerse}
            onRecordVerseViewed={handleRecordVerseViewed}
            onShareVerse={handleShareVerse}
          />
        )}

        {activeTab === 'configuracoes' && (
          <SettingsView
            state={state}
            onUpdateProfile={handleUpdateProfile}
            onUpdateNotifications={handleUpdateNotifications}
            onRestoreBackup={handleRestoreBackup}
            onResetApp={handleResetApp}
            onShowToast={showToast}
            onNavigateTab={handleNavigateTab}
          />
        )}
      </main>

      {/* Offline Banner (only shown when offline) */}
      {!isOnline && (
        <div
          role="status"
          className="fixed top-4 right-4 z-50 px-3.5 py-2 rounded-2xl bg-[#0F2D3E]/90 text-white text-xs font-medium inline-flex items-center gap-2 shadow-lg backdrop-blur-md"
        >
          <WifiOff className="w-3.5 h-3.5" />
          Modo offline ativo · Dados salvos localmente
        </div>
      )}

      {/* Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl bg-[#0F2D3E]/92 text-white text-xs font-medium shadow-xl backdrop-blur-md whitespace-nowrap max-w-[92vw] truncate animate-settle"
        >
          {toast}
        </div>
      )}

      {/* Fixed 5-Tab Bottom Navigation Bar (iPhone thumb zone & spacious floating bar on desktop) */}
      <nav
        aria-label="Navegação principal"
        className="fixed bottom-0 left-0 right-0 z-40 sky-nav-glass pb-safe lg:bottom-4 lg:left-1/2 lg:right-auto lg:-translate-x-1/2 lg:w-[680px] lg:rounded-3xl lg:border lg:border-white/90 lg:pb-0"
      >
        <div className="grid grid-cols-5 items-center h-16 max-w-6xl mx-auto px-1 sm:px-2">
          {NAV_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleNavigateTab(tab.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-1 rounded-2xl transition-colors ${
                  isActive ? 'text-[#0E7490]' : 'text-[#557B8E] hover:text-[#1D4B61]'
                }`}
              >
                <Icon className={`w-[21px] h-[21px] ${isActive ? 'stroke-[2.2]' : 'stroke-[1.75]'}`} />
                <span
                  className={`text-[10px] sm:text-[11px] leading-none whitespace-nowrap tracking-tight ${
                    isActive ? 'font-bold' : 'font-medium'
                  }`}
                >
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Special Celebration Modal when all 27 goals are completed */}
      {showCelebration && (
        <CelebrationModal
          userName={state.profile.name}
          onClose={() => setShowCelebration(false)}
        />
      )}
    </div>
  );
}
