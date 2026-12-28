import React, { useMemo } from 'react';
import { Award, CheckCircle2, Lock, Sparkles } from 'lucide-react';
import { AppState } from '../types';
import { MILESTONES } from '../data/initialData';
import { getOverallMetrics } from '../utils/storage';

interface AchievementsViewProps {
  state: AppState;
  onReplayCelebration: () => void;
  onGoToGoals: () => void;
}

export const AchievementsView: React.FC<AchievementsViewProps> = ({
  state,
  onReplayCelebration,
  onGoToGoals,
}) => {
  const metrics = useMemo(
    () => getOverallMetrics(state.goals, state.activities),
    [state.goals, state.activities]
  );

  const nextMilestone = MILESTONES.find((m) => metrics.completedGoals < m.count);

  return (
    <div className="space-y-5 animate-settle">
      {/* Summary Header Card */}
      <div className="sky-glass rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#0E7490]">Marcos de 2027</p>
          <h2 className="font-display text-3xl font-semibold text-[#0F2D3E] mt-0.5">
            Suas Conquistas
          </h2>
          <p className="text-sm text-[#4C7083] mt-1 tabular-nums">
            {metrics.completedGoals} de 27 metas concluídas até agora.{' '}
            {nextMilestone
              ? `Faltam ${nextMilestone.count - metrics.completedGoals} para alcançar "${nextMilestone.title}".`
              : 'Você alcançou todos os 27 propósitos de 2027!'}
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {metrics.completedGoals >= 27 ? (
            <button
              type="button"
              onClick={onReplayCelebration}
              className="min-h-[44px] px-4 py-2 rounded-2xl bg-[#0E7490] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#0B5F76] shadow-md"
            >
              <Sparkles className="w-4 h-4" />
              Celebrar 27 metas
            </button>
          ) : (
            <button
              type="button"
              onClick={onGoToGoals}
              className="min-h-[44px] px-4 py-2 rounded-2xl bg-sky-50 text-[#0E7490] text-xs font-semibold hover:bg-sky-100 transition-colors"
            >
              Avançar nas metas
            </button>
          )}
        </div>
      </div>

      {/* 6 Milestones Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {MILESTONES.map((milestone) => {
          const record = state.achievements.find((a) => a.milestone === milestone.count);
          const unlocked = metrics.completedGoals >= milestone.count || Boolean(record?.unlockedAt);
          const progressPct = Math.min(
            100,
            Math.round((metrics.completedGoals / milestone.count) * 100)
          );

          return (
            <div
              key={milestone.count}
              className={`rounded-3xl p-5 flex flex-col justify-between transition-all ${
                unlocked ? 'sky-glass' : 'sky-glass-soft opacity-90'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                    unlocked
                      ? 'bg-[#0E7490] text-white shadow-md shadow-sky-900/15'
                      : 'bg-sky-100/80 text-[#6990A4]'
                  }`}
                >
                  {unlocked ? <Award className="w-6 h-6" /> : <Lock className="w-5 h-5" />}
                </div>
                <span className="text-xs font-semibold text-[#4C7083] tabular-nums">
                  {Math.min(metrics.completedGoals, milestone.count)}/{milestone.count}
                </span>
              </div>

              <div className="mt-4">
                <h3 className="font-display text-2xl font-semibold text-[#0F2D3E] leading-snug">
                  {milestone.title}
                </h3>
                <p className="text-xs text-[#4C7083] mt-1 leading-relaxed">
                  {milestone.subtitle}
                </p>
              </div>

              <div className="mt-5 pt-3 border-t border-sky-900/8">
                {unlocked ? (
                  <p className="text-xs font-semibold text-teal-700 inline-flex items-center gap-1.5 tabular-nums">
                    <CheckCircle2 className="w-4 h-4" />
                    Conquistada
                    {record?.unlockedAt
                      ? ` em ${new Date(record.unlockedAt).toLocaleDateString('pt-BR')}`
                      : ''}
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    <div className="h-2 rounded-full bg-sky-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#4CAEC9] transition-all duration-300"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-[#547A8E] tabular-nums">
                      {progressPct}% do caminho percorrido
                    </p>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
