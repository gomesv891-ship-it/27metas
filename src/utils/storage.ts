import { Activity, AppState, Goal } from '../types';
import { createInitialAppState, MILESTONES } from '../data/initialData';

const STORAGE_KEY = 'metas_27_para_2027_state_v2';

export function loadAppState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createInitialAppState();
      saveAppState(initial);
      return initial;
    }
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const defaults = createInitialAppState();
    return {
      ...defaults,
      ...parsed,
      profile: { ...defaults.profile, ...(parsed.profile || {}) },
      notifications: {
        ...defaults.notifications,
        ...(parsed.notifications || {}),
        soundPreferences: {
          ...defaults.notifications.soundPreferences,
          ...(parsed.notifications?.soundPreferences || {}),
          channelSounds: {
            ...defaults.notifications.soundPreferences.channelSounds,
            ...(parsed.notifications?.soundPreferences?.channelSounds || {}),
          },
          customSounds: Array.isArray(parsed.notifications?.soundPreferences?.customSounds)
            ? parsed.notifications.soundPreferences.customSounds
            : [],
        },
      },
      goals: Array.isArray(parsed.goals) ? parsed.goals : defaults.goals,
      customCategories: Array.isArray(parsed.customCategories)
        ? parsed.customCategories
        : defaults.customCategories,
      activities: Array.isArray(parsed.activities) ? parsed.activities : defaults.activities,
      favoriteVerseDays: Array.isArray(parsed.favoriteVerseDays)
        ? parsed.favoriteVerseDays
        : defaults.favoriteVerseDays,
      viewedVerseDays: Array.isArray(parsed.viewedVerseDays)
        ? parsed.viewedVerseDays
        : defaults.viewedVerseDays,
      faithEntries: Array.isArray(parsed.faithEntries) ? parsed.faithEntries : defaults.faithEntries,
      achievements: Array.isArray(parsed.achievements) ? parsed.achievements : defaults.achievements,
      dismissedReminderIds: Array.isArray(parsed.dismissedReminderIds)
        ? parsed.dismissedReminderIds
        : [],
      snoozedReminders: parsed.snoozedReminders || {},
    };
  } catch {
    return createInitialAppState();
  }
}

export function saveAppState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Handle storage quota gracefully
  }
}

export function getGoalProgress(goal: Goal, activities: Activity[]): {
  percent: number;
  completedCount: number;
  totalCount: number;
  status: 'concluida' | 'em_andamento' | 'pendente';
} {
  const goalActivities = activities.filter((a) => a.goalId === goal.id);
  const totalCount = goalActivities.length;
  const completedCount = goalActivities.filter((a) => a.status === 'concluida').length;

  if (totalCount === 0) {
    if (goal.manualCompleted) {
      return { percent: 100, completedCount: 0, totalCount: 0, status: 'concluida' };
    }
    return { percent: 0, completedCount: 0, totalCount: 0, status: 'pendente' };
  }

  const percent = Math.round((completedCount / totalCount) * 100);
  if (percent === 100 || goal.manualCompleted) {
    return { percent: 100, completedCount, totalCount, status: 'concluida' };
  }
  if (completedCount > 0) {
    return { percent, completedCount, totalCount, status: 'em_andamento' };
  }
  return { percent: 0, completedCount, totalCount, status: 'pendente' };
}

export function getOverallMetrics(goals: Goal[], activities: Activity[]) {
  let completedGoals = 0;
  let inProgressGoals = 0;
  let pendingGoals = 0;
  let progressSum = 0;

  goals.forEach((goal) => {
    const info = getGoalProgress(goal, activities);
    progressSum += info.percent;
    if (info.status === 'concluida') completedGoals += 1;
    else if (info.status === 'em_andamento') inProgressGoals += 1;
    else pendingGoals += 1;
  });

  // Unfilled slots among the 27 count toward the 27-goal target context,
  // while overall progress percentage reflects real progress across registered goals
  // (or across 27 if user has filled all 27). Let's calculate based on active goals
  // when > 0 so Jhessica sees immediate, encouraging feedback as she completes activities!
  const overallPercent = goals.length > 0 ? Math.round(progressSum / goals.length) : 0;
  const annual27Percent = Math.round(progressSum / 27);

  return {
    totalRegistered: goals.length,
    emptySlots: Math.max(0, 27 - goals.length),
    completedGoals,
    inProgressGoals,
    pendingGoals,
    overallPercent,
    annual27Percent,
  };
}

export interface MonthlySummary {
  monthIndex: number; // 0..11
  totalActivities: number;
  completedActivities: number;
  pendingActivities: number;
  percent: number;
  goalBreakdowns: {
    goalId: string;
    slotNumber: number;
    title: string;
    category: string;
    completed: number;
    total: number;
    percent: number;
  }[];
}

export function getMonthlySummary(
  goals: Goal[],
  activities: Activity[],
  monthIndex: number // 0..11 for 2027
): MonthlySummary {
  const monthPrefix = `2027-${String(monthIndex + 1).padStart(2, '0')}`;
  const monthActivities = activities.filter((a) => a.date.startsWith(monthPrefix));
  const totalActivities = monthActivities.length;
  const completedActivities = monthActivities.filter((a) => a.status === 'concluida').length;
  const pendingActivities = totalActivities - completedActivities;
  const percent = totalActivities > 0 ? Math.round((completedActivities / totalActivities) * 100) : 0;

  const goalBreakdowns = goals
    .map((goal) => {
      const gActs = monthActivities.filter((a) => a.goalId === goal.id);
      const completed = gActs.filter((a) => a.status === 'concluida').length;
      const total = gActs.length;
      return {
        goalId: goal.id,
        slotNumber: goal.slotNumber,
        title: goal.title,
        category: goal.category,
        completed,
        total,
        percent: total > 0 ? Math.round((completed / total) * 100) : getGoalProgress(goal, activities).percent,
      };
    })
    .sort((a, b) => a.slotNumber - b.slotNumber);

  return {
    monthIndex,
    totalActivities,
    completedActivities,
    pendingActivities,
    percent,
    goalBreakdowns,
  };
}

export function syncAchievements(state: AppState): { nextState: AppState; newlyUnlocked27: boolean } {
  const { completedGoals } = getOverallMetrics(state.goals, state.activities);
  const nowISO = new Date().toISOString();
  let newlyUnlocked27 = false;

  const updatedAchievements = MILESTONES.map((m) => {
    const existing = state.achievements.find((a) => a.milestone === m.count);
    if (completedGoals >= m.count) {
      if (!existing?.unlockedAt && m.count === 27 && !state.celebrated27) {
        newlyUnlocked27 = true;
      }
      return {
        milestone: m.count,
        unlockedAt: existing?.unlockedAt || nowISO,
      };
    }
    return {
      milestone: m.count,
      unlockedAt: existing?.unlockedAt,
    };
  });

  // Also keep completedAt synced on goals
  const updatedGoals = state.goals.map((g) => {
    const p = getGoalProgress(g, state.activities);
    if (p.status === 'concluida' && !g.completedAt) {
      return { ...g, completedAt: nowISO };
    }
    if (p.status !== 'concluida' && g.completedAt) {
      return { ...g, completedAt: undefined };
    }
    return g;
  });

  return {
    nextState: {
      ...state,
      goals: updatedGoals,
      achievements: updatedAchievements,
      celebrated27: newlyUnlocked27 ? true : state.celebrated27,
    },
    newlyUnlocked27,
  };
}

export function exportBackupJSON(state: AppState): void {
  const payload = JSON.stringify(
    {
      app: '27 METAS PARA 2027',
      exportedAt: new Date().toISOString(),
      data: state,
    },
    null,
    2
  );
  const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `backup-27-metas-2027-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseBackupJSON(rawText: string): AppState | null {
  try {
    const parsed = JSON.parse(rawText);
    const candidate = parsed?.data ? parsed.data : parsed;
    if (!candidate || !Array.isArray(candidate.goals) || !Array.isArray(candidate.activities)) {
      return null;
    }
    const defaults = createInitialAppState();
    return {
      ...defaults,
      ...candidate,
      customCategories: Array.isArray(candidate.customCategories)
        ? candidate.customCategories
        : [],
      profile: { ...defaults.profile, ...(candidate.profile || {}) },
      notifications: {
        ...defaults.notifications,
        ...(candidate.notifications || {}),
        soundPreferences: {
          ...defaults.notifications.soundPreferences,
          ...(candidate.notifications?.soundPreferences || {}),
          channelSounds: {
            ...defaults.notifications.soundPreferences.channelSounds,
            ...(candidate.notifications?.soundPreferences?.channelSounds || {}),
          },
          customSounds: Array.isArray(candidate.notifications?.soundPreferences?.customSounds)
            ? candidate.notifications.soundPreferences.customSounds
            : [],
        },
      },
    };
  } catch {
    return null;
  }
}

export function resizeUploadedImageToDataUrl(file: File, maxSize = 720): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let { width, height } = img;
        if (width > height && width > maxSize) {
          height = Math.round((height * maxSize) / width);
          width = maxSize;
        } else if (height > maxSize) {
          width = Math.round((width * maxSize) / height);
          height = maxSize;
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.onerror = reject;
      img.src = String(reader.result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
