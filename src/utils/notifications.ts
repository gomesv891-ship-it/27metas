import { ActiveReminderAlert, Activity, AppState, Goal } from '../types';

export function getBrowserNotificationPermission(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export async function sendLocalNotification(
  title: string,
  body: string,
  options?: { tag?: string; silent?: boolean }
): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;

  const tag = options?.tag || 'metas-2027';
  const silent = Boolean(options?.silent);

  try {
    if ('serviceWorker' in navigator) {
      const registration = await navigator.serviceWorker.ready;
      if (registration && 'showNotification' in registration) {
        await registration.showNotification(title, {
          body,
          icon: '/pwa-192x192.png',
          badge: '/pwa-192x192.png',
          tag,
          lang: 'pt-BR',
          silent,
        });
        return true;
      }
    }
    new Notification(title, {
      body,
      icon: '/pwa-192x192.png',
      tag,
      silent,
    });
    return true;
  } catch {
    return false;
  }
}

/**
 * Generates an iCalendar (.ics) file with native VALARM reminders so iPhone
 * users can import their 2027 goals, deadlines, and activity reminders directly
 * into Apple Calendar / iOS Reminders for guaranteed native background alerts.
 */
export function buildICSExport(goals: Goal[], activities: Activity[]): string {
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//27 Metas para 2027//Planner Pessoal//PT-BR',
    'CALSCALE:GREGORIAN',
    'X-WR-CALNAME:27 Metas para 2027',
    'X-WR-TIMEZONE:America/Sao_Paulo',
  ];

  const sanitize = (str: string) =>
    str.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');

  const formatDateCompact = (dateStr: string) => dateStr.replace(/-/g, '');
  const nowStamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

  goals.forEach((goal) => {
    if (!goal.deadline) return;
    const dt = formatDateCompact(goal.deadline);
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:goal-${goal.id}@27metas2027.app`);
    lines.push(`DTSTAMP:${nowStamp}`);
    lines.push(`DTSTART;VALUE=DATE:${dt}`);
    lines.push(`SUMMARY:${sanitize(`Prazo da Meta #${goal.slotNumber}: ${goal.title}`)}`);
    lines.push(
      `DESCRIPTION:${sanitize(
        `${goal.description || 'Meta cadastrada no planner 27 Metas para 2027.'}\nCategoria: ${goal.category} | Prioridade: ${goal.priority}`
      )}`
    );
    if (goal.reminder.enabled) {
      lines.push('BEGIN:VALARM');
      lines.push('ACTION:DISPLAY');
      lines.push(`DESCRIPTION:${sanitize(`Lembrete da meta: ${goal.title}`)}`);
      lines.push('TRIGGER:-P1D');
      lines.push('END:VALARM');
    }
    lines.push('END:VEVENT');
  });

  activities
    .filter((a) => a.status === 'pendente')
    .forEach((act) => {
      const parentGoal = goals.find((g) => g.id === act.goalId);
      const dt = formatDateCompact(act.date);
      lines.push('BEGIN:VEVENT');
      lines.push(`UID:activity-${act.id}@27metas2027.app`);
      lines.push(`DTSTAMP:${nowStamp}`);
      if (act.time) {
        const tm = act.time.replace(':', '') + '00';
        lines.push(`DTSTART:${dt}T${tm}`);
        lines.push('DURATION:PT30M');
      } else {
        lines.push(`DTSTART;VALUE=DATE:${dt}`);
      }
      lines.push(`SUMMARY:${sanitize(act.title)}`);
      lines.push(
        `DESCRIPTION:${sanitize(
          parentGoal ? `Atividade vinculada à meta: ${parentGoal.title}` : 'Atividade do Calendário 2027'
        )}`
      );
      if (act.reminderEnabled) {
        lines.push('BEGIN:VALARM');
        lines.push('ACTION:DISPLAY');
        lines.push(`DESCRIPTION:${sanitize(`Hora da atividade: ${act.title}`)}`);
        lines.push(act.time ? 'TRIGGER:-PT15M' : 'TRIGGER:-PT0M');
        lines.push('END:VALARM');
      }
      lines.push('END:VEVENT');
    });

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function downloadICSFile(goals: Goal[], activities: Activity[]): void {
  const ics = buildICSExport(goals, activities);
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = '27-metas-para-2027-lembretes.ics';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Evaluates due activities, overdue activities, upcoming goal deadlines, and daily routine reminders.
 */
export function computeActiveReminders(
  state: AppState,
  referenceDateISO: string // YYYY-MM-DD in 2027 or today
): ActiveReminderAlert[] {
  if (!state.notifications.masterEnabled) return [];

  const alerts: ActiveReminderAlert[] = [];
  const now = new Date();
  const refTime = new Date(referenceDateISO + 'T12:00:00').getTime();

  const isSnoozed = (key: string) => {
    const until = state.snoozedReminders[key];
    if (!until) return false;
    return new Date(until).getTime() > now.getTime();
  };

  // 1. Overdue activities
  if (state.notifications.overdueAlertsEnabled) {
    state.activities
      .filter((a) => a.status === 'pendente' && a.date < referenceDateISO)
      .slice(0, 4)
      .forEach((act) => {
        const key = `overdue-${act.id}`;
        if (state.dismissedReminderIds.includes(key) || isSnoozed(key)) return;
        const goal = state.goals.find((g) => g.id === act.goalId);
        alerts.push({
          id: key,
          kind: 'overdue',
          title: `Atividade atrasada: ${act.title}`,
          subtitle: goal
            ? `Meta #${goal.slotNumber} · ${goal.title} · prevista para ${formatShortDateBR(act.date)}`
            : `Prevista para ${formatShortDateBR(act.date)}`,
          timeLabel: act.time,
          activityId: act.id,
          goalId: act.goalId || undefined,
        });
      });
  }

  // 2. Activities scheduled for referenceDateISO with reminder enabled
  state.activities
    .filter((a) => a.status === 'pendente' && a.date === referenceDateISO && a.reminderEnabled)
    .forEach((act) => {
      const key = `act-${act.id}`;
      if (state.dismissedReminderIds.includes(key) || isSnoozed(key)) return;
      const goal = state.goals.find((g) => g.id === act.goalId);
      alerts.push({
        id: key,
        kind: 'activity',
        title: act.title,
        subtitle: goal ? `Lembrete · Meta #${goal.slotNumber} (${goal.title})` : 'Lembrete de atividade',
        timeLabel: act.reminderTime || act.time || state.notifications.dailyTime,
        activityId: act.id,
        goalId: act.goalId || undefined,
      });
    });

  // 3. Upcoming goal deadlines
  if (state.notifications.deadlineAlertsEnabled) {
    const windowMs = state.notifications.deadlineDaysBefore * 24 * 60 * 60 * 1000;
    state.goals.forEach((goal) => {
      if (!goal.deadline || goal.completedAt) return;
      const deadlineTime = new Date(goal.deadline + 'T12:00:00').getTime();
      const diff = deadlineTime - refTime;
      if (diff >= 0 && diff <= windowMs) {
        const key = `deadline-${goal.id}-${goal.deadline}`;
        if (state.dismissedReminderIds.includes(key) || isSnoozed(key)) return;
        const daysLeft = Math.round(diff / (24 * 60 * 60 * 1000));
        alerts.push({
          id: key,
          kind: 'deadline',
          title: `Prazo próximo: ${goal.title}`,
          subtitle:
            daysLeft === 0
              ? `Vence hoje (${formatShortDateBR(goal.deadline)})`
              : `Faltam ${daysLeft} ${daysLeft === 1 ? 'dia' : 'dias'} (${formatShortDateBR(goal.deadline)})`,
          goalId: goal.id,
        });
      }
    });
  }

  return alerts;
}

export function formatShortDateBR(isoDate: string): string {
  if (!isoDate || !isoDate.includes('-')) return isoDate;
  const [y, m, d] = isoDate.split('-');
  return `${d}/${m}/${y}`;
}
