import React, { useMemo, useState } from 'react';
import {
  Bell,
  Calendar as CalendarIcon,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Plus,
  Trash2,
} from 'lucide-react';
import { Activity, Goal } from '../types';
import { MONTHS_PT, MONTHS_SHORT_PT, WEEKDAYS_SHORT_PT } from '../data/initialData';
import { formatShortDateBR } from '../utils/notifications';

interface Calendar2027Props {
  goals: Goal[];
  activities: Activity[];
  selectedMonth: number; // 0..11
  onChangeMonth: (month: number) => void;
  onToggleActivity: (activityId: string) => void;
  onAddActivity: (activity: Omit<Activity, 'id' | 'createdAt' | 'completionHistory'>) => void;
  onDeleteActivity: (activityId: string) => void;
  onSelectGoal?: (goalId: string) => void;
  compact?: boolean;
}

export const Calendar2027: React.FC<Calendar2027Props> = ({
  goals,
  activities,
  selectedMonth,
  onChangeMonth,
  onToggleActivity,
  onAddActivity,
  onDeleteActivity,
  onSelectGoal,
  compact = false,
}) => {
  const defaultDay = `2027-${String(selectedMonth + 1).padStart(2, '0')}-01`;
  const [selectedDate, setSelectedDate] = useState<string>(defaultDay);
  const [showAddForm, setShowAddForm] = useState(false);

  // Add activity form state
  const [newTitle, setNewTitle] = useState('');
  const [newGoalId, setNewGoalId] = useState<string>(goals[0]?.id || '');
  const [newTime, setNewTime] = useState('09:00');
  const [newReminder, setNewReminder] = useState(true);

  const activeDate = useMemo(() => {
    const prefix = `2027-${String(selectedMonth + 1).padStart(2, '0')}-`;
    if (selectedDate.startsWith(prefix)) return selectedDate;
    return `${prefix}01`;
  }, [selectedDate, selectedMonth]);

  const calendarDays = useMemo(() => {
    const firstDay = new Date(2027, selectedMonth, 1).getDay();
    const daysInMonth = new Date(2027, selectedMonth + 1, 0).getDate();
    const cells: (number | null)[] = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    return cells;
  }, [selectedMonth]);

  const activitiesByDate = useMemo(() => {
    const map: Record<string, Activity[]> = {};
    activities.forEach((act) => {
      if (!map[act.date]) map[act.date] = [];
      map[act.date].push(act);
    });
    return map;
  }, [activities]);

  const deadlinesByDate = useMemo(() => {
    const map: Record<string, Goal[]> = {};
    goals.forEach((g) => {
      if (!g.deadline) return;
      if (!map[g.deadline]) map[g.deadline] = [];
      map[g.deadline].push(g);
    });
    return map;
  }, [goals]);

  const selectedDayActivities = activitiesByDate[activeDate] || [];
  const selectedDayDeadlines = deadlinesByDate[activeDate] || [];

  const handleSubmitActivity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    onAddActivity({
      goalId: newGoalId || null,
      title: newTitle.trim(),
      date: activeDate,
      time: newTime || undefined,
      status: 'pendente',
      reminderEnabled: newReminder,
      reminderTime: newReminder ? newTime || '09:00' : undefined,
    });
    setNewTitle('');
    setShowAddForm(false);
  };

  return (
    <div className="sky-glass rounded-3xl p-4 sm:p-6">
      {/* Header & Month Navigation */}
      <div className="flex items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="font-display text-2xl sm:text-[26px] font-semibold text-[#0F2D3E] leading-tight">
            {MONTHS_PT[selectedMonth]} 2027
          </h3>
          <p className="text-xs text-[#456B7E] mt-0.5 tabular-nums">
            {
              activities.filter((a) =>
                a.date.startsWith(`2027-${String(selectedMonth + 1).padStart(2, '0')}`)
              ).length
            }{' '}
            atividades neste mês
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onChangeMonth(selectedMonth === 0 ? 11 : selectedMonth - 1)}
            aria-label="Mês anterior"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-2xl bg-sky-50/90 text-[#0E6482] hover:bg-sky-100 transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => onChangeMonth(selectedMonth === 11 ? 0 : selectedMonth + 1)}
            aria-label="Próximo mês"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-2xl bg-sky-50/90 text-[#0E6482] hover:bg-sky-100 transition-colors"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Horizontal 12-month quick selector */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-4 -mx-1 px-1">
        {MONTHS_SHORT_PT.map((label, idx) => {
          const isCurrent = idx === selectedMonth;
          return (
            <button
              key={label}
              type="button"
              onClick={() => onChangeMonth(idx)}
              className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                isCurrent
                  ? 'bg-[#0E7490] text-white shadow-sm'
                  : 'bg-sky-50/70 text-[#3B6073] hover:bg-sky-100/80'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      <div className={compact ? 'space-y-5' : 'grid grid-cols-1 lg:grid-cols-12 gap-6 items-start'}>
        {/* Calendar Grid */}
        <div className={compact ? '' : 'lg:col-span-7'}>
          <div className="grid grid-cols-7 gap-1 mb-2 text-center">
            {WEEKDAYS_SHORT_PT.map((wd) => (
              <div key={wd} className="text-[11px] font-semibold text-[#547A8E] py-1">
                {wd}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {calendarDays.map((day, idx) => {
              if (day === null) {
                return <div key={`empty-${idx}`} className="h-11" />;
              }
              const dateISO = `2027-${String(selectedMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const dayActs = activitiesByDate[dateISO] || [];
              const dayDeadlines = deadlinesByDate[dateISO] || [];
              const hasPending = dayActs.some((a) => a.status === 'pendente');
              const hasCompleted = dayActs.some((a) => a.status === 'concluida');
              const hasDeadline = dayDeadlines.length > 0;
              const isSelected = activeDate === dateISO;

              return (
                <button
                  key={dateISO}
                  type="button"
                  onClick={() => {
                    setSelectedDate(dateISO);
                    setShowAddForm(false);
                  }}
                  className={`min-h-[44px] rounded-2xl flex flex-col items-center justify-center relative transition-all tabular-nums ${
                    isSelected
                      ? 'bg-[#0E7490] text-white shadow-md shadow-sky-900/15'
                      : 'hover:bg-sky-50 text-[#0F2D3E]'
                  }`}
                >
                  <span className="text-sm font-medium leading-none">{day}</span>
                  {(hasPending || hasCompleted || hasDeadline) && (
                    <span className="flex items-center gap-0.5 mt-1.5">
                      {hasPending && (
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isSelected ? 'bg-white' : 'bg-[#0284C7]'
                          }`}
                        />
                      )}
                      {hasCompleted && (
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isSelected ? 'bg-sky-200' : 'bg-teal-500'
                          }`}
                        />
                      )}
                      {hasDeadline && (
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isSelected ? 'bg-amber-200' : 'bg-amber-500'
                          }`}
                        />
                      )}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Unboxed clean legend */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-4 pt-3 border-t border-sky-900/8 text-xs text-[#4C7083]">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#0284C7]" />
              Atividade pendente
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-teal-500" />
              Concluída
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-500" />
              Prazo de meta
            </span>
          </div>
        </div>

        {/* Day Agenda Panel */}
        <div
          className={`${
            compact ? 'pt-4 border-t border-sky-900/10' : 'lg:col-span-5 lg:border-l lg:border-sky-900/10 lg:pl-6'
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <p className="text-xs font-medium text-[#4C7083]">Dia selecionado</p>
              <h4 className="text-base font-semibold text-[#0F2D3E] tabular-nums">
                {formatShortDateBR(activeDate)}
              </h4>
            </div>
            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="min-h-[44px] px-3.5 py-2 rounded-2xl bg-[#0E7490] text-white text-xs font-semibold flex items-center gap-1.5 hover:bg-[#0B5F76] transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              Adicionar atividade
            </button>
          </div>

          {showAddForm && (
            <form
              onSubmit={handleSubmitActivity}
              className="mb-4 p-4 rounded-2xl bg-sky-50/80 border border-sky-200/70 space-y-3 animate-settle"
            >
              <div>
                <label className="block text-xs font-medium text-[#2E5266] mb-1">
                  Nome da atividade
                </label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Digite o nome da atividade"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-sky-200 text-sm text-[#0F2D3E] focus:outline-none focus:ring-2 focus:ring-[#0E7490]/30"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-medium text-[#2E5266] mb-1">
                    Vincular à meta
                  </label>
                  <select
                    value={newGoalId}
                    onChange={(e) => setNewGoalId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-white border border-sky-200 text-sm text-[#0F2D3E] focus:outline-none focus:ring-2 focus:ring-[#0E7490]/30"
                  >
                    <option value="">Sem meta vinculada</option>
                    {goals
                      .slice()
                      .sort((a, b) => a.slotNumber - b.slotNumber)
                      .map((g) => (
                        <option key={g.id} value={g.id}>
                          #{String(g.slotNumber).padStart(2, '0')} · {g.title}
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#2E5266] mb-1">
                    Horário opcional
                  </label>
                  <input
                    type="time"
                    value={newTime}
                    onChange={(e) => setNewTime(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-white border border-sky-200 text-sm text-[#0F2D3E] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0E7490]/30"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2.5 text-xs text-[#2E5266] min-h-[36px] cursor-pointer">
                <input
                  type="checkbox"
                  checked={newReminder}
                  onChange={(e) => setNewReminder(e.target.checked)}
                  className="w-4 h-4 rounded accent-[#0E7490]"
                />
                Ativar lembrete para esta atividade
              </label>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="min-h-[40px] px-4 py-2 rounded-xl text-xs font-medium text-[#3B6073] hover:bg-white/70"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-[#0E7490] text-white text-xs font-semibold hover:bg-[#0B5F76]"
                >
                  Salvar atividade
                </button>
              </div>
            </form>
          )}

          {/* Deadlines on selected day */}
          {selectedDayDeadlines.length > 0 && (
            <div className="mb-3 space-y-2">
              {selectedDayDeadlines.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => onSelectGoal?.(g.id)}
                  className="w-full text-left p-3 rounded-2xl bg-amber-50/85 border border-amber-200/70 flex items-start gap-2.5 hover:bg-amber-50 transition-colors"
                >
                  <Flag className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-amber-900">
                      Prazo final · Meta #{String(g.slotNumber).padStart(2, '0')}
                    </p>
                    <p className="text-sm font-medium text-[#0F2D3E] truncate">{g.title}</p>
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Activities list on selected day */}
          {selectedDayActivities.length === 0 && selectedDayDeadlines.length === 0 ? (
            <div className="py-8 px-4 text-center rounded-2xl bg-sky-50/45 border border-sky-900/6">
              <CalendarIcon className="w-6 h-6 text-[#5B8BA1] mx-auto mb-2 opacity-75" />
              <p className="text-sm font-medium text-[#2E5266]">Nenhuma atividade para este dia</p>
              <p className="text-xs text-[#547A8E] mt-1">
                Toque em “Adicionar atividade” para planejar um passo de uma das suas metas.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-sky-900/8">
              {selectedDayActivities.map((act) => {
                const parentGoal = goals.find((g) => g.id === act.goalId);
                const isDone = act.status === 'concluida';
                return (
                  <div
                    key={act.id}
                    className="py-3 flex items-start justify-between gap-2.5 group"
                  >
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
                          className={`text-sm font-medium leading-snug ${
                            isDone ? 'line-through text-[#6E8F9F]' : 'text-[#0F2D3E]'
                          }`}
                        >
                          {act.title}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1 text-xs text-[#547A8E]">
                          {parentGoal && (
                            <span className="truncate max-w-[180px]">
                              Meta #{String(parentGoal.slotNumber).padStart(2, '0')} ·{' '}
                              {parentGoal.title}
                            </span>
                          )}
                          {act.time && (
                            <span className="inline-flex items-center gap-1 tabular-nums">
                              <Clock className="w-3 h-3" />
                              {act.time}
                            </span>
                          )}
                          {act.reminderEnabled && (
                            <span className="inline-flex items-center gap-1 text-[#0E7490]">
                              <Bell className="w-3 h-3" />
                              Lembrete
                            </span>
                          )}
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteActivity(act.id)}
                      aria-label="Excluir atividade"
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#7BA0B2] hover:text-rose-600 rounded-xl transition-colors shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
