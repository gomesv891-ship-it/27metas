import React, { useMemo } from 'react';
import {
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Check,
  ChevronRight,
  Clock,
  Heart,
  Share2,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ActiveReminderAlert, Activity, AppState, DailyVerse, TabId } from '../types';
import { MILESTONES, MONTHS_PT, MONTHS_SHORT_PT } from '../data/initialData';
import { getMonthlySummary, getOverallMetrics } from '../utils/storage';
import { Calendar2027 } from './Calendar2027';
import { GoalsSubView } from './GoalsView';

interface HomeViewProps {
  state: AppState;
  todayVerse: DailyVerse;
  selectedMonth: number;
  onChangeMonth: (month: number) => void;
  activeReminders: ActiveReminderAlert[];
  onToggleFavoriteVerse: (dayOfYear: number) => void;
  onShareVerse: (verse: DailyVerse) => void;
  onToggleActivity: (activityId: string) => void;
  onAddActivity: (activity: Omit<Activity, 'id' | 'createdAt' | 'completionHistory'>) => void;
  onDeleteActivity: (activityId: string) => void;
  onSnoozeReminder: (alertId: string, minutes: number) => void;
  onCompleteFromReminder: (alert: ActiveReminderAlert) => void;
  onNavigateTab: (tab: TabId, opts?: { goalId?: string; goalsSubView?: GoalsSubView }) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  state,
  todayVerse,
  selectedMonth,
  onChangeMonth,
  activeReminders,
  onToggleFavoriteVerse,
  onShareVerse,
  onToggleActivity,
  onAddActivity,
  onDeleteActivity,
  onSnoozeReminder,
  onCompleteFromReminder,
  onNavigateTab,
}) => {
  const metrics = useMemo(
    () => getOverallMetrics(state.goals, state.activities),
    [state.goals, state.activities]
  );

  const monthlySummary = useMemo(
    () => getMonthlySummary(state.goals, state.activities, selectedMonth),
    [state.goals, state.activities, selectedMonth]
  );

  const monthlyComparisonData = useMemo(() => {
    return MONTHS_SHORT_PT.map((label, idx) => {
      const m = getMonthlySummary(state.goals, state.activities, idx);
      return {
        name: label,
        monthIndex: idx,
        percent: m.percent,
        completed: m.completedActivities,
        total: m.totalActivities,
      };
    });
  }, [state.goals, state.activities]);

  const previousMonthSummary = useMemo(() => {
    if (selectedMonth === 0) return null;
    return getMonthlySummary(state.goals, state.activities, selectedMonth - 1);
  }, [state.goals, state.activities, selectedMonth]);

  const isVerseFavorite = state.favoriteVerseDays.includes(todayVerse.dayOfYear);
  const unlockedMilestones = state.achievements.filter((a) => Boolean(a.unlockedAt)).length;

  // Progress ring SVG math
  const ringRadius = 26;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (metrics.overallPercent / 100) * ringCircumference;

  return (
    <div className="space-y-7 sm:space-y-8 animate-settle">
      {/* PRIMEIRO: Saudação exata — sem nenhuma frase complementar embaixo */}
      <header className="pt-2 sm:pt-4">
        <h1 className="font-display text-[34px] sm:text-[44px] font-semibold text-[#0B3B52] sky-heading-light tracking-tight leading-none">
          Olá, {state.profile.name || 'Jhessica'}! 🩵
        </h1>
      </header>

      {/* SEGUNDO: Versículo do dia */}
      <section aria-label="Versículo do dia" className="sky-glass rounded-3xl p-5 sm:p-7">
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="text-xs font-semibold tracking-wide text-[#0E7490]">
            Versículo do dia
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onToggleFavoriteVerse(todayVerse.dayOfYear)}
              aria-label={isVerseFavorite ? 'Remover versículo dos favoritos' : 'Salvar versículo como favorito'}
              className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-2xl transition-colors ${
                isVerseFavorite
                  ? 'text-rose-500 bg-rose-50/90'
                  : 'text-[#4C7083] hover:bg-sky-50'
              }`}
            >
              <Heart className={`w-5 h-5 ${isVerseFavorite ? 'fill-current' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => onShareVerse(todayVerse)}
              aria-label="Compartilhar versículo"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-2xl text-[#4C7083] hover:bg-sky-50 transition-colors"
            >
              <Share2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        <blockquote className="font-verse text-[19px] sm:text-[22px] leading-[1.68] font-normal text-[#0F2D3E]">
          “{todayVerse.text}”
        </blockquote>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-sky-900/8">
          <p className="text-xs font-medium tracking-wide text-[#547A8E]">
            {todayVerse.reference} · {todayVerse.translation}
          </p>
          <button
            type="button"
            onClick={() => onNavigateTab('fe')}
            className="text-xs font-semibold text-[#0E7490] hover:underline inline-flex items-center gap-1 min-h-[36px]"
          >
            <BookOpen className="w-3.5 h-3.5" />
            Abrir Minha Fé
          </button>
        </div>
      </section>

      {/* Active Reminders Alert Strip (only shown if there are due/overdue reminders) */}
      {activeReminders.length > 0 && (
        <section aria-label="Lembretes ativos" className="sky-glass rounded-3xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#0E7490] inline-flex items-center gap-1.5">
              <Bell className="w-4 h-4" />
              Lembretes de hoje e avisos ({activeReminders.length})
            </span>
            <button
              type="button"
              onClick={() => onNavigateTab('configuracoes')}
              className="text-xs font-medium text-[#4C7083] hover:text-[#0E7490]"
            >
              Personalizar
            </button>
          </div>
          <div className="divide-y divide-sky-900/8">
            {activeReminders.slice(0, 3).map((alert) => (
              <div
                key={alert.id}
                className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#0F2D3E]">{alert.title}</p>
                  <p className="text-xs text-[#4C7083] mt-0.5">{alert.subtitle}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {alert.activityId && (
                    <button
                      type="button"
                      onClick={() => onCompleteFromReminder(alert)}
                      className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#0E7490] text-white text-xs font-semibold inline-flex items-center gap-1 hover:bg-[#0B5F76]"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Concluir
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onSnoozeReminder(alert.id, 60)}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-sky-50 text-[#2E5266] text-xs font-medium inline-flex items-center gap-1 hover:bg-sky-100"
                  >
                    <Clock className="w-3.5 h-3.5" />
                    Adiar 1h
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TERCEIRO: 27 metas para 2027. — sem nenhuma frase complementar embaixo */}
      <section aria-label="27 metas para 2027" className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-[28px] sm:text-[34px] font-semibold text-[#0B3B52] sky-heading-light leading-tight">
            27 metas para 2027.
          </h2>
          <button
            type="button"
            onClick={() => onNavigateTab('metas', { goalsSubView: 'lista' })}
            className="min-h-[40px] px-3.5 py-1.5 rounded-2xl sky-glass text-xs font-semibold text-[#0E7490] inline-flex items-center gap-1 hover:bg-white transition-colors whitespace-nowrap shrink-0"
          >
            Ver todas
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* QUARTO: INDICADORES DE PROGRESSO */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <button
            type="button"
            onClick={() => onNavigateTab('metas', { goalsSubView: 'lista' })}
            className="sky-glass rounded-3xl p-4 sm:p-5 text-left hover:bg-white/95 transition-colors"
          >
            <p className="text-xs font-medium text-[#4C7083]">Metas concluídas</p>
            <p className="mt-2 text-3xl font-bold text-[#0F2D3E] tabular-nums">
              {metrics.completedGoals}
              <span className="text-sm font-medium text-[#6C8E9F] ml-1">/ 27</span>
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('metas', { goalsSubView: 'lista' })}
            className="sky-glass rounded-3xl p-4 sm:p-5 text-left hover:bg-white/95 transition-colors"
          >
            <p className="text-xs font-medium text-[#4C7083]">Metas em andamento</p>
            <p className="mt-2 text-3xl font-bold text-[#0E7490] tabular-nums">
              {metrics.inProgressGoals}
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('metas', { goalsSubView: 'lista' })}
            className="sky-glass rounded-3xl p-4 sm:p-5 text-left hover:bg-white/95 transition-colors"
          >
            <p className="text-xs font-medium text-[#4C7083]">Espaços disponíveis</p>
            <p className="mt-2 text-3xl font-bold text-[#2E5266] tabular-nums">
              {metrics.emptySlots}
            </p>
            {metrics.pendingGoals > 0 && (
              <p className="mt-1 text-[11px] text-[#547A8E] tabular-nums">
                {metrics.pendingGoals}{' '}
                {metrics.pendingGoals === 1 ? 'meta pendente' : 'metas pendentes'}
              </p>
            )}
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('metas', { goalsSubView: 'relatorios' })}
            className="sky-glass rounded-3xl p-4 sm:p-5 text-left flex items-center justify-between gap-2 hover:bg-white/95 transition-colors"
          >
            <div>
              <p className="text-xs font-medium text-[#4C7083]">Progresso geral</p>
              <p className="mt-2 text-3xl font-bold text-[#0E7490] tabular-nums">
                {metrics.overallPercent}%
              </p>
            </div>
            <svg width="62" height="62" viewBox="0 0 64 64" className="shrink-0 -rotate-90">
              <circle
                cx="32"
                cy="32"
                r={ringRadius}
                fill="none"
                stroke="#E0F2F7"
                strokeWidth="6"
              />
              <circle
                cx="32"
                cy="32"
                r={ringRadius}
                fill="none"
                stroke="#0E7490"
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
                className="transition-all duration-300"
              />
            </svg>
          </button>
        </div>
      </section>

      {/* QUINTO: PROGRESSO MENSAL — "Meu progresso mensal" */}
      <section aria-label="Meu progresso mensal" className="sky-glass rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#0F2D3E]">
              Meu progresso mensal
            </h2>
            <p className="text-xs text-[#4C7083] mt-0.5">
              Calculado automaticamente pelas atividades vinculadas às suas metas
            </p>
          </div>

          <select
            aria-label="Selecionar mês de 2027"
            value={selectedMonth}
            onChange={(e) => onChangeMonth(Number(e.target.value))}
            className="min-h-[42px] px-3.5 py-2 rounded-2xl bg-sky-50/90 border border-sky-200/80 text-sm font-semibold text-[#0F2D3E] self-start sm:self-auto"
          >
            {MONTHS_PT.map((m, idx) => (
              <option key={m} value={idx}>
                {m} 2027
              </option>
            ))}
          </select>
        </div>

        {/* Monthly Stats Row */}
        <div className="grid grid-cols-3 gap-3 pb-4 border-b border-sky-900/8">
          <div>
            <p className="text-xs text-[#4C7083]">Conclusão do mês</p>
            <p className="text-2xl sm:text-3xl font-bold text-[#0E7490] mt-1 tabular-nums">
              {monthlySummary.percent}%
            </p>
          </div>
          <div>
            <p className="text-xs text-[#4C7083]">Atividades concluídas</p>
            <p className="text-2xl sm:text-3xl font-bold text-[#0F2D3E] mt-1 tabular-nums">
              {monthlySummary.completedActivities}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#4C7083]">Atividades pendentes</p>
            <p className="text-2xl sm:text-3xl font-bold text-[#4C7083] mt-1 tabular-nums">
              {monthlySummary.pendingActivities}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Individual Goal Evolution */}
          <div className="lg:col-span-6 space-y-3">
            <h3 className="text-sm font-semibold text-[#0F2D3E]">
              Evolução individual das metas
            </h3>
            {monthlySummary.goalBreakdowns.length === 0 ? (
              <p className="text-xs text-[#547A8E] py-4">
                Cadastre suas metas na aba Minhas metas para acompanhar a evolução individual.
              </p>
            ) : (
              <div className="space-y-3">
                {monthlySummary.goalBreakdowns.slice(0, 6).map((item) => (
                  <button
                    key={item.goalId}
                    type="button"
                    onClick={() => onNavigateTab('metas', { goalId: item.goalId })}
                    className="w-full text-left group"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs mb-1">
                      <span className="font-medium text-[#0F2D3E] group-hover:text-[#0E7490] truncate">
                        {String(item.slotNumber).padStart(2, '0')}. {item.title}
                      </span>
                      <span className="font-semibold text-[#0E7490] tabular-nums shrink-0">
                        {item.percent}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-sky-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#57B8D3] to-[#0E7490] transition-all duration-300"
                        style={{ width: `${item.percent}%` }}
                      />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Comparison with Previous Months */}
          <div className="lg:col-span-6 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#0F2D3E]">
                Comparação com meses anteriores
              </h3>
              {previousMonthSummary && (
                <span className="text-xs text-[#4C7083] tabular-nums">
                  {MONTHS_SHORT_PT[selectedMonth - 1]}: {previousMonthSummary.percent}%
                </span>
              )}
            </div>

            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={monthlyComparisonData}
                  margin={{ top: 8, right: 4, left: -24, bottom: 0 }}
                >
                  <XAxis
                    dataKey="name"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: '#4C7083' }}
                  />
                  <YAxis
                    domain={[0, 100]}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fill: '#6B8FA2' }}
                  />
                  <Tooltip
                    formatter={(value) => [`${value ?? 0}%`, 'Conclusão']}
                    contentStyle={{
                      borderRadius: '14px',
                      border: '1px solid rgba(14,116,144,0.16)',
                      background: 'rgba(255,255,255,0.96)',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="percent" radius={[8, 8, 4, 4]} maxBarSize={24}>
                    {monthlyComparisonData.map((entry) => (
                      <Cell
                        key={entry.name}
                        fill={entry.monthIndex === selectedMonth ? '#0E7490' : '#9FD7E7'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </section>

      {/* SEXTO: CALENDÁRIO 2027 */}
      <section aria-label="Calendário 2027" className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-[26px] sm:text-3xl font-semibold text-[#0B3B52] sky-heading-light">
            Calendário 2027
          </h2>
          <button
            type="button"
            onClick={() => onNavigateTab('calendario')}
            className="min-h-[40px] px-3.5 py-1.5 rounded-2xl sky-glass text-xs font-semibold text-[#0E7490] inline-flex items-center gap-1 hover:bg-white transition-colors whitespace-nowrap"
          >
            Tela cheia
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <Calendar2027
          goals={state.goals}
          activities={state.activities}
          selectedMonth={selectedMonth}
          onChangeMonth={onChangeMonth}
          onToggleActivity={onToggleActivity}
          onAddActivity={onAddActivity}
          onDeleteActivity={onDeleteActivity}
          onSelectGoal={(goalId) => onNavigateTab('metas', { goalId })}
        />
      </section>

      {/* Serene quick gateways to Conquistas & Relatórios */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <button
          type="button"
          onClick={() => onNavigateTab('metas', { goalsSubView: 'conquistas' })}
          className="sky-glass rounded-3xl p-5 text-left flex items-center justify-between gap-4 hover:bg-white/95 transition-colors"
        >
          <div className="flex items-center gap-3.5">
            <span className="w-11 h-11 rounded-2xl bg-sky-100/80 text-[#0E7490] flex items-center justify-center shrink-0">
              <Award className="w-5 h-5" />
            </span>
            <div>
              <p className="text-sm font-semibold text-[#0F2D3E]">Minhas Conquistas</p>
              <p className="text-xs text-[#4C7083] mt-0.5 tabular-nums">
                {unlockedMilestones} de {MILESTONES.length} marcos especiais alcançados
              </p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-[#547A8E] shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('metas', { goalsSubView: 'relatorios' })}
          className="sky-glass rounded-3xl p-5 text-left flex items-center justify-between gap-4 hover:bg-white/95 transition-colors"
        >
          <div className="flex items-center gap-3.5">
            <span className="w-11 h-11 rounded-2xl bg-sky-100/80 text-[#0E7490] flex items-center justify-center shrink-0">
              <BarChart3 className="w-5 h-5" />
            </span>
            <div>
              <p className="text-sm font-semibold text-[#0F2D3E]">Relatórios e Histórico</p>
              <p className="text-xs text-[#4C7083] mt-0.5 tabular-nums">
                Evolução anual, gráficos e histórico de atividades de 2027
              </p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-[#547A8E] shrink-0" />
        </button>
      </section>
    </div>
  );
};
