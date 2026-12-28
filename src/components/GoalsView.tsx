import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Bell,
  Calendar as CalendarIcon,
  Check,
  CheckCircle2,
  Clock,
  Edit3,
  History,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { Activity, AppState, Goal, GOAL_CATEGORIES, GoalCategory } from '../types';
import { getGoalProgress, getOverallMetrics } from '../utils/storage';
import { formatShortDateBR } from '../utils/notifications';
import { GoalEditorModal } from './GoalEditorModal';
import { AchievementsView } from './AchievementsView';
import { ReportsView } from './ReportsView';

export type GoalsSubView = 'lista' | 'conquistas' | 'relatorios';

interface GoalsViewProps {
  state: AppState;
  subView: GoalsSubView;
  onChangeSubView: (v: GoalsSubView) => void;
  selectedGoalId: string | null;
  onSelectGoalId: (id: string | null) => void;
  onSaveGoal: (goalData: Omit<Goal, 'id' | 'createdAt'>, existingId?: string) => void;
  onDeleteGoal: (goalId: string) => void;
  onReorderGoalSlot: (goalId: string, direction: 'up' | 'down') => void;
  onToggleManualGoalComplete: (goalId: string) => void;
  onAddActivity: (activity: Omit<Activity, 'id' | 'createdAt' | 'completionHistory'>) => void;
  onToggleActivity: (activityId: string) => void;
  onDeleteActivity: (activityId: string) => void;
  onReplayCelebration: () => void;
}

export const GoalsView: React.FC<GoalsViewProps> = ({
  state,
  subView,
  onChangeSubView,
  selectedGoalId,
  onSelectGoalId,
  onSaveGoal,
  onDeleteGoal,
  onReorderGoalSlot,
  onToggleManualGoalComplete,
  onAddActivity,
  onToggleActivity,
  onDeleteActivity,
  onReplayCelebration,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<'Todas' | GoalCategory>('Todas');
  const [statusFilter, setStatusFilter] = useState<
    'todos' | 'preenchidos' | 'vazios' | 'concluidas' | 'em_andamento' | 'pendentes'
  >('todos');
  const [searchQuery, setSearchQuery] = useState('');
  const [editorTarget, setEditorTarget] = useState<{
    slotNumber: number;
    goal?: Goal | null;
  } | null>(null);

  // Activity form inside goal detail
  const [newActTitle, setNewActTitle] = useState('');
  const [newActDate, setNewActDate] = useState('2027-02-15');
  const [newActTime, setNewActTime] = useState('09:00');
  const [newActReminder, setNewActReminder] = useState(true);
  const [showHistory, setShowHistory] = useState(false);

  const allCategories = useMemo(
    () =>
      Array.from(
        new Set([
          ...GOAL_CATEGORIES,
          ...state.customCategories,
          ...state.goals.map((g) => g.category),
        ])
      ),
    [state.customCategories, state.goals]
  );

  const firstEmptySlot = useMemo(() => {
    for (let i = 1; i <= 27; i++) {
      if (!state.goals.some((g) => g.slotNumber === i)) return i;
    }
    return null;
  }, [state.goals]);

  const metrics = useMemo(
    () => getOverallMetrics(state.goals, state.activities),
    [state.goals, state.activities]
  );

  // Build exact 27 numbered slots (1..27)
  const all27Slots = useMemo(() => {
    return Array.from({ length: 27 }, (_, idx) => {
      const slotNumber = idx + 1;
      const goal = state.goals.find((g) => g.slotNumber === slotNumber) || null;
      return { slotNumber, goal };
    });
  }, [state.goals]);

  const filteredSlots = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return all27Slots.filter(({ goal }) => {
      if (statusFilter === 'vazios') return !goal;
      if (!goal) {
        return statusFilter === 'todos' && categoryFilter === 'Todas' && !q;
      }
      if (categoryFilter !== 'Todas' && goal.category !== categoryFilter) return false;
      if (q) {
        const hay = `${goal.title} ${goal.description} ${goal.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (statusFilter === 'preenchidos') return true;
      if (statusFilter === 'todos') return true;
      const progress = getGoalProgress(goal, state.activities);
      if (statusFilter === 'concluidas') return progress.status === 'concluida';
      if (statusFilter === 'em_andamento') return progress.status === 'em_andamento';
      if (statusFilter === 'pendentes') return progress.status === 'pendente';
      return true;
    });
  }, [all27Slots, categoryFilter, statusFilter, searchQuery, state.activities]);

  const selectedGoal = useMemo(
    () => state.goals.find((g) => g.id === selectedGoalId) || null,
    [state.goals, selectedGoalId]
  );

  // Detailed Goal Screen
  if (selectedGoal) {
    const goalProgress = getGoalProgress(selectedGoal, state.activities);
    const goalActivities = state.activities
      .filter((a) => a.goalId === selectedGoal.id)
      .sort((a, b) => a.date.localeCompare(b.date));

    const handleCreateActivity = (e: React.FormEvent) => {
      e.preventDefault();
      if (!newActTitle.trim()) return;
      onAddActivity({
        goalId: selectedGoal.id,
        title: newActTitle.trim(),
        date: newActDate,
        time: newActTime || undefined,
        status: 'pendente',
        reminderEnabled: newActReminder,
        reminderTime: newActReminder ? newActTime || '09:00' : undefined,
      });
      setNewActTitle('');
    };

    return (
      <div className="space-y-5 animate-settle">
        {/* Back bar */}
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onSelectGoalId(null)}
            className="min-h-[44px] px-3.5 py-2 rounded-2xl sky-glass text-sm font-semibold text-[#0F2D3E] flex items-center gap-2 hover:bg-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar às 27 metas
          </button>

          <button
            type="button"
            onClick={() =>
              setEditorTarget({ slotNumber: selectedGoal.slotNumber, goal: selectedGoal })
            }
            className="min-h-[44px] px-4 py-2 rounded-2xl sky-glass text-sm font-semibold text-[#0E7490] flex items-center gap-1.5 hover:bg-white transition-colors"
          >
            <Edit3 className="w-4 h-4" />
            Editar meta
          </button>
        </div>

        {/* Hero Card with Inspiration Photo */}
        <div className="sky-glass rounded-3xl overflow-hidden">
          <div className="relative h-48 sm:h-60 bg-gradient-to-br from-[#62B8D0] to-[#B8E5F2]">
            {selectedGoal.inspirationImage && (
              <img
                src={selectedGoal.inspirationImage}
                alt={`Inspiração para ${selectedGoal.title}`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#0A2C3E]/80 via-[#0A2C3E]/25 to-transparent" />
            <div className="absolute bottom-4 left-5 right-5 text-white">
              <p className="text-xs font-medium text-sky-100 tabular-nums">
                Meta {String(selectedGoal.slotNumber).padStart(2, '0')} de 27 ·{' '}
                {selectedGoal.category} · Prioridade {selectedGoal.priority}
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold leading-tight mt-1">
                {selectedGoal.title}
              </h2>
            </div>
          </div>

          <div className="p-5 sm:p-6 space-y-5">
            {selectedGoal.description && (
              <p className="text-sm sm:text-[15px] leading-relaxed text-[#2C4F62]">
                {selectedGoal.description}
              </p>
            )}

            {/* Clean unboxed metadata row */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#4C7083] pt-1">
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <CalendarIcon className="w-3.5 h-3.5 text-[#0E7490]" />
                Início: {formatShortDateBR(selectedGoal.startDate)}
              </span>
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <CalendarIcon className="w-3.5 h-3.5 text-[#0E7490]" />
                Prazo: {formatShortDateBR(selectedGoal.deadline)}
              </span>
              {selectedGoal.reminder.enabled && (
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Bell className="w-3.5 h-3.5 text-[#0E7490]" />
                  Lembrete {selectedGoal.reminder.frequency} às {selectedGoal.reminder.time}
                </span>
              )}
            </div>

            {/* Automatic Progress Bar */}
            <div className="pt-3 border-t border-sky-900/8">
              <div className="flex items-end justify-between gap-3 mb-2">
                <div>
                  <p className="text-xs font-medium text-[#4C7083]">Progresso automático</p>
                  <p className="text-xs text-[#5B7F91] mt-0.5 tabular-nums">
                    {goalProgress.totalCount > 0
                      ? `${goalProgress.completedCount} de ${goalProgress.totalCount} atividades concluídas`
                      : 'Cadastre atividades abaixo ou conclua diretamente'}
                  </p>
                </div>
                <span className="text-2xl font-bold text-[#0E7490] tabular-nums">
                  {goalProgress.percent}%
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-sky-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#38A8C8] to-[#0E7490] transition-all duration-300"
                  style={{ width: `${goalProgress.percent}%` }}
                />
              </div>

              {goalProgress.totalCount === 0 && (
                <button
                  type="button"
                  onClick={() => onToggleManualGoalComplete(selectedGoal.id)}
                  className={`mt-4 min-h-[44px] px-4 py-2 rounded-2xl text-xs font-semibold inline-flex items-center gap-2 transition-colors ${
                    selectedGoal.manualCompleted
                      ? 'bg-teal-50 text-teal-800 border border-teal-200'
                      : 'bg-[#0E7490] text-white hover:bg-[#0B5F76]'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {selectedGoal.manualCompleted
                    ? 'Meta concluída (tocar para reabrir)'
                    : 'Marcar meta como concluída'}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Activities & Checklist Section */}
        <div className="sky-glass rounded-3xl p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-2xl font-semibold text-[#0F2D3E]">
                Atividades desta meta
              </h3>
              <p className="text-xs text-[#4C7083]">
                Cada atividade concluída atualiza automaticamente o progresso da meta, do mês e do ano.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowHistory((prev) => !prev)}
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-sky-50 text-xs font-semibold text-[#0E7490] flex items-center gap-1.5 hover:bg-sky-100 shrink-0"
            >
              <History className="w-3.5 h-3.5" />
              {showHistory ? 'Ocultar histórico' : 'Histórico'}
            </button>
          </div>

          {/* Add Activity Inline Form */}
          <form
            onSubmit={handleCreateActivity}
            className="p-4 rounded-2xl bg-sky-50/75 border border-sky-200/70 space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <input
                type="text"
                required
                value={newActTitle}
                onChange={(e) => setNewActTitle(e.target.value)}
                placeholder="Digite o nome da atividade"
                className="sm:col-span-6 px-3.5 py-2.5 rounded-xl bg-white border border-sky-200 text-sm text-[#0F2D3E] focus:outline-none focus:ring-2 focus:ring-[#0E7490]/30"
              />
              <input
                type="date"
                min="2027-01-01"
                max="2027-12-31"
                value={newActDate}
                onChange={(e) => setNewActDate(e.target.value)}
                className="sm:col-span-3 px-3 py-2.5 rounded-xl bg-white border border-sky-200 text-sm text-[#0F2D3E] tabular-nums"
              />
              <input
                type="time"
                value={newActTime}
                onChange={(e) => setNewActTime(e.target.value)}
                className="sm:col-span-3 px-3 py-2.5 rounded-xl bg-white border border-sky-200 text-sm text-[#0F2D3E] tabular-nums"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-2 text-xs text-[#2E5266] cursor-pointer min-h-[36px]">
                <input
                  type="checkbox"
                  checked={newActReminder}
                  onChange={(e) => setNewActReminder(e.target.checked)}
                  className="w-4 h-4 rounded accent-[#0E7490]"
                />
                Incluir lembrete nesta atividade
              </label>
              <button
                type="submit"
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#0E7490] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#0B5F76] transition-colors"
              >
                <Plus className="w-4 h-4" />
                Adicionar atividade
              </button>
            </div>
          </form>

          {/* List of activities */}
          {goalActivities.length === 0 ? (
            <p className="text-sm text-[#547A8E] text-center py-6">
              Nenhuma atividade cadastrada ainda. Divida esta meta em pequenos passos práticos.
            </p>
          ) : (
            <div className="divide-y divide-sky-900/8">
              {goalActivities.map((act) => {
                const isDone = act.status === 'concluida';
                return (
                  <div key={act.id} className="py-3.5 flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onToggleActivity(act.id)}
                      className="flex items-start gap-3 text-left flex-1 min-w-0 min-h-[44px]"
                    >
                      <span
                        className={`mt-0.5 w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-colors border ${
                          isDone
                            ? 'bg-[#0E7490] border-[#0E7490] text-white'
                            : 'border-[#7BA6B8] bg-white'
                        }`}
                      >
                        {isDone && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                      </span>
                      <div className="min-w-0">
                        <p
                          className={`text-sm font-medium ${
                            isDone ? 'line-through text-[#6E8F9F]' : 'text-[#0F2D3E]'
                          }`}
                        >
                          {act.title}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-xs text-[#547A8E] tabular-nums">
                          <span>{formatShortDateBR(act.date)}</span>
                          {act.time && (
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {act.time}
                            </span>
                          )}
                          {act.reminderEnabled && (
                            <span className="inline-flex items-center gap-1 text-[#0E7490]">
                              <Bell className="w-3 h-3" />
                              Lembrete ativo
                            </span>
                          )}
                        </div>
                        {showHistory && act.completionHistory.length > 0 && (
                          <p className="text-[11px] text-teal-700 mt-1 tabular-nums">
                            Concluída em{' '}
                            {new Date(
                              act.completionHistory[act.completionHistory.length - 1].completedAt
                            ).toLocaleDateString('pt-BR')}
                          </p>
                        )}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteActivity(act.id)}
                      aria-label="Excluir atividade"
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#7BA0B2] hover:text-rose-600 rounded-xl"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {editorTarget && (
          <GoalEditorModal
            slotNumber={editorTarget.slotNumber}
            existingGoal={editorTarget.goal}
            customCategories={state.customCategories}
            onSave={(data, id) => {
              onSaveGoal(data, id);
              setEditorTarget(null);
            }}
            onDelete={(id) => {
              onDeleteGoal(id);
              setEditorTarget(null);
              onSelectGoalId(null);
            }}
            onClose={() => setEditorTarget(null)}
          />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-settle">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-4xl sm:text-[42px] font-semibold text-[#0B3B52] sky-heading-light leading-tight">
            Minhas metas
          </h1>
          <p className="text-sm text-[#144B65] sky-heading-light mt-0.5 tabular-nums">
            {metrics.totalRegistered} de 27 espaços preenchidos · {metrics.completedGoals}{' '}
            concluídas
          </p>
        </div>

        {/* Sub-view segmented switcher: 27 Metas | Conquistas | Relatórios */}
        <div className="inline-flex items-center p-1 rounded-2xl sky-glass self-start">
          {(
            [
              { id: 'lista', label: '27 Metas' },
              { id: 'conquistas', label: 'Conquistas' },
              { id: 'relatorios', label: 'Relatórios' },
            ] as { id: GoalsSubView; label: string }[]
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeSubView(item.id)}
              className={`min-h-[40px] px-4 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                subView === item.id
                  ? 'bg-[#0E7490] text-white shadow-sm'
                  : 'text-[#2E5266] hover:bg-sky-50'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {subView === 'conquistas' && (
        <AchievementsView
          state={state}
          onReplayCelebration={onReplayCelebration}
          onGoToGoals={() => onChangeSubView('lista')}
        />
      )}

      {subView === 'relatorios' && (
        <ReportsView state={state} onSelectGoal={(id) => onSelectGoalId(id)} />
      )}

      {subView === 'lista' && (
        <>
          {/* Filter, Search & Add New Goal Bar */}
          <div className="sky-glass rounded-3xl p-4 space-y-3">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#5B8498] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar entre suas 27 metas..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white/85 border border-sky-200/80 text-sm text-[#0F2D3E] focus:outline-none focus:ring-2 focus:ring-[#0E7490]/30"
                />
              </div>

              {firstEmptySlot !== null && (
                <button
                  type="button"
                  onClick={() => setEditorTarget({ slotNumber: firstEmptySlot, goal: null })}
                  className="min-h-[44px] px-4 py-2 rounded-2xl bg-[#0E7490] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#0B5F76] transition-colors whitespace-nowrap shrink-0 shadow-sm"
                >
                  <Plus className="w-4 h-4" />
                  Adicionar nova meta
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'todos', label: 'Todos os 27 espaços' },
                  { id: 'preenchidos', label: 'Cadastradas' },
                  { id: 'em_andamento', label: 'Em andamento' },
                  { id: 'concluidas', label: 'Concluídas' },
                  { id: 'pendentes', label: 'Pendentes' },
                  { id: 'vazios', label: 'Disponíveis' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setStatusFilter(f.id)}
                  className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-colors ${
                    statusFilter === f.id
                      ? 'bg-[#0E7490] text-white'
                      : 'bg-sky-50/80 text-[#3B6073] hover:bg-sky-100'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setCategoryFilter('Todas')}
                className={`min-h-[34px] px-3 py-1 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  categoryFilter === 'Todas'
                    ? 'bg-[#0F2D3E] text-white'
                    : 'text-[#4C7083] hover:bg-sky-50'
                }`}
              >
                Todas as categorias
              </button>
              {allCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`min-h-[34px] px-3 py-1 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    categoryFilter === cat
                      ? 'bg-[#0F2D3E] text-white'
                      : 'text-[#4C7083] hover:bg-sky-50'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* 27 Slots Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredSlots.map(({ slotNumber, goal }) => {
              if (!goal) {
                return (
                  <button
                    key={`slot-${slotNumber}`}
                    type="button"
                    onClick={() => setEditorTarget({ slotNumber, goal: null })}
                    className="sky-glass-soft rounded-3xl p-5 text-left flex flex-col justify-between min-h-[168px] border border-dashed border-sky-700/20 hover:bg-white/90 transition-all group"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#4C7083] tabular-nums">
                        Espaço {String(slotNumber).padStart(2, '0')} de 27
                      </span>
                      <span className="w-9 h-9 rounded-2xl bg-sky-100/80 text-[#0E7490] flex items-center justify-center group-hover:bg-[#0E7490] group-hover:text-white transition-colors">
                        <Plus className="w-4 h-4" />
                      </span>
                    </div>
                    <div className="mt-6">
                      <p className="font-display text-xl font-semibold text-[#1A4358]">
                        Cadastrar meta #{String(slotNumber).padStart(2, '0')}
                      </p>
                      <p className="text-xs text-[#547A8E] mt-1">
                        Toque para definir objetivo, prazo, foto e lembretes.
                      </p>
                    </div>
                  </button>
                );
              }

              const progress = getGoalProgress(goal, state.activities);
              const statusLabel =
                progress.status === 'concluida'
                  ? 'Concluída'
                  : progress.status === 'em_andamento'
                  ? 'Em andamento'
                  : 'Pendente';

              return (
                <div
                  key={goal.id}
                  className="sky-glass rounded-3xl overflow-hidden flex flex-col justify-between"
                >
                  {/* Clickable top section opens goal details & activities */}
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => onSelectGoalId(goal.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectGoalId(goal.id);
                      }
                    }}
                    className="cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E7490]"
                  >
                    <div className="relative h-28 bg-gradient-to-br from-[#6FC1D8] to-[#CBEBF4]">
                      {goal.inspirationImage && (
                        <img
                          src={goal.inspirationImage}
                          alt={goal.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0A2C3E]/65 via-transparent to-transparent" />
                      <div className="absolute bottom-2.5 left-4 right-4 flex items-center justify-between text-white">
                        <span className="text-xs font-semibold tabular-nums">
                          Meta {String(goal.slotNumber).padStart(2, '0')}
                        </span>
                        <span className="text-xs font-semibold tabular-nums">
                          {progress.percent}%
                        </span>
                      </div>
                    </div>

                    <div className="p-4 pb-3 space-y-2.5">
                      <div>
                        <p className="text-xs text-[#4C7083]">
                          {goal.category} · Prioridade {goal.priority} · {statusLabel}
                        </p>
                        <h3 className="font-display text-2xl font-semibold text-[#0F2D3E] leading-snug mt-0.5 line-clamp-2">
                          {goal.title}
                        </h3>
                      </div>

                      {goal.description && (
                        <p className="text-xs text-[#4C7083] line-clamp-2 leading-relaxed">
                          {goal.description}
                        </p>
                      )}

                      <div className="pt-1">
                        <div className="h-2 rounded-full bg-sky-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#3BA9C8] to-[#0E7490] transition-all duration-300"
                            style={{ width: `${progress.percent}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between mt-2 text-[11px] text-[#547A8E] tabular-nums">
                          <span>
                            {progress.completedCount}/{progress.totalCount} atividades
                          </span>
                          <span>Prazo {formatShortDateBR(goal.deadline)}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Action Footer: Reorder, Edit, Open Activities */}
                  <div className="px-4 py-2.5 border-t border-sky-900/8 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        disabled={goal.slotNumber <= 1}
                        onClick={() => onReorderGoalSlot(goal.id, 'up')}
                        aria-label="Mover meta para posição anterior"
                        className="min-h-[40px] min-w-[36px] flex items-center justify-center rounded-xl text-[#4C7083] hover:bg-sky-50 disabled:opacity-30"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={goal.slotNumber >= 27}
                        onClick={() => onReorderGoalSlot(goal.id, 'down')}
                        aria-label="Mover meta para próxima posição"
                        className="min-h-[40px] min-w-[36px] flex items-center justify-center rounded-xl text-[#4C7083] hover:bg-sky-50 disabled:opacity-30"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setEditorTarget({ slotNumber: goal.slotNumber, goal })
                        }
                        aria-label="Editar meta"
                        className="min-h-[40px] min-w-[36px] flex items-center justify-center rounded-xl text-[#4C7083] hover:bg-sky-50 hover:text-[#0E7490]"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectGoalId(goal.id)}
                      className="min-h-[40px] px-3 rounded-xl text-xs font-semibold text-[#0E7490] hover:bg-sky-50 transition-colors whitespace-nowrap"
                    >
                      Abrir atividades
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {editorTarget && (
        <GoalEditorModal
          slotNumber={editorTarget.slotNumber}
          existingGoal={editorTarget.goal}
          customCategories={state.customCategories}
          onSave={(data, id) => {
            onSaveGoal(data, id);
            setEditorTarget(null);
          }}
          onDelete={(id) => {
            onDeleteGoal(id);
            setEditorTarget(null);
          }}
          onClose={() => setEditorTarget(null)}
        />
      )}
    </div>
  );
};
