import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CheckCircle2, Circle } from 'lucide-react';
import { AppState, GOAL_CATEGORIES } from '../types';
import { MONTHS_PT, MONTHS_SHORT_PT } from '../data/initialData';
import { getGoalProgress, getMonthlySummary, getOverallMetrics } from '../utils/storage';
import { formatShortDateBR } from '../utils/notifications';

interface ReportsViewProps {
  state: AppState;
  onSelectGoal: (goalId: string) => void;
}

export const ReportsView: React.FC<ReportsViewProps> = ({ state, onSelectGoal }) => {
  const [reportMonth, setReportMonth] = useState(0);
  const [historyFilter, setHistoryFilter] = useState<'todas' | 'concluidas' | 'pendentes'>('todas');

  const overall = useMemo(
    () => getOverallMetrics(state.goals, state.activities),
    [state.goals, state.activities]
  );

  const monthSummary = useMemo(
    () => getMonthlySummary(state.goals, state.activities, reportMonth),
    [state.goals, state.activities, reportMonth]
  );

  const annualCurve = useMemo(() => {
    return MONTHS_SHORT_PT.map((label, idx) => {
      const s = getMonthlySummary(state.goals, state.activities, idx);
      return {
        mes: label,
        conclusao: s.percent,
        concluidas: s.completedActivities,
        total: s.totalActivities,
      };
    });
  }, [state.goals, state.activities]);

  const categoryData = useMemo(() => {
    const allCats = Array.from(
      new Set([
        ...GOAL_CATEGORIES,
        ...state.customCategories,
        ...state.goals.map((g) => g.category),
      ])
    );
    return allCats
      .map((cat) => {
        const catGoals = state.goals.filter((g) => g.category === cat);
        if (catGoals.length === 0) return null;
        const avg = Math.round(
          catGoals.reduce((acc, g) => acc + getGoalProgress(g, state.activities).percent, 0) /
            catGoals.length
        );
        return {
          categoria: cat.length > 13 ? cat.slice(0, 12) + '…' : cat,
          nomeCompleto: cat,
          progresso: avg,
          metas: catGoals.length,
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }, [state.goals, state.activities, state.customCategories]);

  const completedGoalsList = useMemo(
    () =>
      state.goals
        .filter((g) => getGoalProgress(g, state.activities).status === 'concluida')
        .sort((a, b) => a.slotNumber - b.slotNumber),
    [state.goals, state.activities]
  );

  const incompleteGoalsList = useMemo(
    () =>
      state.goals
        .filter((g) => getGoalProgress(g, state.activities).status !== 'concluida')
        .sort((a, b) => a.slotNumber - b.slotNumber),
    [state.goals, state.activities]
  );

  const filteredActivities = useMemo(() => {
    return state.activities
      .filter((a) => {
        if (historyFilter === 'concluidas') return a.status === 'concluida';
        if (historyFilter === 'pendentes') return a.status === 'pendente';
        return true;
      })
      .slice()
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [state.activities, historyFilter]);

  return (
    <div className="space-y-5 animate-settle">
      {/* Top KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="sky-glass rounded-3xl p-4 sm:p-5">
          <p className="text-xs font-medium text-[#4C7083]">Progresso anual 2027</p>
          <p className="text-3xl font-bold text-[#0E7490] mt-2 tabular-nums">
            {overall.overallPercent}%
          </p>
          <p className="text-[11px] text-[#547A8E] mt-1 tabular-nums">
            {overall.totalRegistered} metas cadastradas
          </p>
        </div>

        <div className="sky-glass rounded-3xl p-4 sm:p-5">
          <p className="text-xs font-medium text-[#4C7083]">
            Progresso de {MONTHS_PT[reportMonth]}
          </p>
          <p className="text-3xl font-bold text-[#0F2D3E] mt-2 tabular-nums">
            {monthSummary.percent}%
          </p>
          <p className="text-[11px] text-[#547A8E] mt-1 tabular-nums">
            {monthSummary.completedActivities}/{monthSummary.totalActivities} atividades
          </p>
        </div>

        <div className="sky-glass rounded-3xl p-4 sm:p-5">
          <p className="text-xs font-medium text-[#4C7083]">Metas concluídas</p>
          <p className="text-3xl font-bold text-teal-700 mt-2 tabular-nums">
            {completedGoalsList.length}
          </p>
          <p className="text-[11px] text-[#547A8E] mt-1">De 27 espaços do ano</p>
        </div>

        <div className="sky-glass rounded-3xl p-4 sm:p-5">
          <p className="text-xs font-medium text-[#4C7083]">Metas não concluídas</p>
          <p className="text-3xl font-bold text-[#2E5266] mt-2 tabular-nums">
            {incompleteGoalsList.length}
          </p>
          <p className="text-[11px] text-[#547A8E] mt-1">Em andamento ou pendentes</p>
        </div>
      </div>

      {/* Month Consultation Selector + Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 sky-glass rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-2xl font-semibold text-[#0F2D3E]">
                Evolução mensal em 2027
              </h3>
              <p className="text-xs text-[#4C7083]">
                Percentual de atividades concluídas mês a mês
              </p>
            </div>
            <select
              aria-label="Consultar mês de 2027"
              value={reportMonth}
              onChange={(e) => setReportMonth(Number(e.target.value))}
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-sky-50 border border-sky-200 text-xs font-semibold text-[#0F2D3E]"
            >
              {MONTHS_PT.map((m, idx) => (
                <option key={m} value={idx}>
                  {m} 2027
                </option>
              ))}
            </select>
          </div>

          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={annualCurve} margin={{ top: 10, right: 8, left: -24, bottom: 0 }}>
                <defs>
                  <linearGradient id="skyAreaFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0E7490" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#0E7490" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <XAxis
                  dataKey="mes"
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
                  formatter={(val) => [`${val ?? 0}%`, 'Conclusão']}
                  contentStyle={{
                    borderRadius: '14px',
                    border: '1px solid rgba(14,116,144,0.16)',
                    background: 'rgba(255,255,255,0.96)',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="conclusao"
                  stroke="#0E7490"
                  strokeWidth={2.5}
                  fill="url(#skyAreaFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 sky-glass rounded-3xl p-5 sm:p-6 space-y-4">
          <div>
            <h3 className="font-display text-2xl font-semibold text-[#0F2D3E]">
              Evolução por categoria
            </h3>
            <p className="text-xs text-[#4C7083]">Média de progresso das metas cadastradas</p>
          </div>

          {categoryData.length === 0 ? (
            <p className="text-xs text-[#547A8E] py-12 text-center">
              Cadastre metas para visualizar a distribuição por categoria.
            </p>
          ) : (
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={categoryData}
                  layout="vertical"
                  margin={{ top: 4, right: 12, left: 10, bottom: 0 }}
                >
                  <XAxis type="number" domain={[0, 100]} hide />
                  <YAxis
                    type="category"
                    dataKey="categoria"
                    width={96}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: '#2E5266' }}
                  />
                  <Tooltip
                    formatter={(val) => [`${val ?? 0}%`, 'Progresso médio']}
                    contentStyle={{
                      borderRadius: '14px',
                      border: '1px solid rgba(14,116,144,0.16)',
                      background: 'rgba(255,255,255,0.96)',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="progresso" fill="#38A8C8" radius={[0, 8, 8, 0]} barSize={16} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Completed vs Incomplete Goals */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="sky-glass rounded-3xl p-5 space-y-3">
          <h3 className="font-display text-2xl font-semibold text-[#0F2D3E]">
            Metas concluídas ({completedGoalsList.length})
          </h3>
          {completedGoalsList.length === 0 ? (
            <p className="text-xs text-[#547A8E] py-4">
              Suas metas concluídas aparecerão registradas aqui com orgulho.
            </p>
          ) : (
            <div className="divide-y divide-sky-900/8">
              {completedGoalsList.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => onSelectGoal(g.id)}
                  className="w-full py-2.5 text-left flex items-center justify-between gap-2 hover:text-[#0E7490]"
                >
                  <span className="text-sm font-medium text-[#0F2D3E] truncate">
                    #{String(g.slotNumber).padStart(2, '0')} · {g.title}
                  </span>
                  <span className="text-xs text-teal-700 font-semibold shrink-0">100%</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="sky-glass rounded-3xl p-5 space-y-3">
          <h3 className="font-display text-2xl font-semibold text-[#0F2D3E]">
            Metas em evolução ({incompleteGoalsList.length})
          </h3>
          {incompleteGoalsList.length === 0 ? (
            <p className="text-xs text-[#547A8E] py-4">
              Todas as metas cadastradas foram concluídas!
            </p>
          ) : (
            <div className="divide-y divide-sky-900/8">
              {incompleteGoalsList.map((g) => {
                const prog = getGoalProgress(g, state.activities);
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => onSelectGoal(g.id)}
                    className="w-full py-2.5 text-left flex items-center justify-between gap-2 hover:text-[#0E7490]"
                  >
                    <span className="text-sm font-medium text-[#0F2D3E] truncate">
                      #{String(g.slotNumber).padStart(2, '0')} · {g.title}
                    </span>
                    <span className="text-xs text-[#0E7490] font-semibold tabular-nums shrink-0">
                      {prog.percent}%
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Activity History Log */}
      <div className="sky-glass rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-2xl font-semibold text-[#0F2D3E]">
              Histórico de atividades
            </h3>
            <p className="text-xs text-[#4C7083]">
              Registro completo das atividades planejadas e realizadas em 2027
            </p>
          </div>
          <div className="inline-flex p-1 rounded-xl bg-sky-50 border border-sky-200/70">
            {(
              [
                { id: 'todas', label: 'Todas' },
                { id: 'concluidas', label: 'Concluídas' },
                { id: 'pendentes', label: 'Pendentes' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setHistoryFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  historyFilter === tab.id
                    ? 'bg-[#0E7490] text-white'
                    : 'text-[#4C7083] hover:text-[#0F2D3E]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredActivities.length === 0 ? (
          <p className="text-sm text-[#547A8E] text-center py-6">
            Nenhuma atividade encontrada neste filtro.
          </p>
        ) : (
          <div className="divide-y divide-sky-900/8">
            {filteredActivities.map((act) => {
              const goal = state.goals.find((g) => g.id === act.goalId);
              return (
                <div key={act.id} className="py-3 flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5 min-w-0">
                    {act.status === 'concluida' ? (
                      <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                    ) : (
                      <Circle className="w-4 h-4 text-[#7BA6B8] shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#0F2D3E] truncate">{act.title}</p>
                      <p className="text-xs text-[#547A8E] mt-0.5 tabular-nums">
                        {formatShortDateBR(act.date)}
                        {goal ? ` · Meta #${String(goal.slotNumber).padStart(2, '0')} (${goal.title})` : ''}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-xs font-semibold shrink-0 ${
                      act.status === 'concluida' ? 'text-teal-700' : 'text-[#547A8E]'
                    }`}
                  >
                    {act.status === 'concluida' ? 'Concluída' : 'Pendente'}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
