export type TabId = 'inicio' | 'metas' | 'calendario' | 'fe' | 'configuracoes';

export type GoalCategory = string;

export const GOAL_CATEGORIES: string[] = [
  'Espiritualidade',
  'Saúde',
  'Financeiro',
  'Família',
  'Relacionamento',
  'Trabalho',
  'Estudos',
  'Desenvolvimento pessoal',
  'Viagens',
  'Lazer',
];

export type PriorityLevel = 'Baixa' | 'Média' | 'Alta';

export type ReminderFrequency = 'diario' | 'semanal' | 'mensal' | 'unico';

export interface GoalReminder {
  enabled: boolean;
  frequency: ReminderFrequency;
  time: string; // HH:mm
  dayOfWeek?: number; // 0-6
  dayOfMonth?: number; // 1-31
  customNote?: string;
}

export interface Goal {
  id: string;
  slotNumber: number; // 1 to 27
  title: string;
  description: string;
  category: GoalCategory;
  startDate: string; // YYYY-MM-DD
  deadline: string; // YYYY-MM-DD
  priority: PriorityLevel;
  inspirationImage: string;
  reminder: GoalReminder;
  manualCompleted: boolean;
  createdAt: string;
  completedAt?: string;
}

export interface ActivityCompletionRecord {
  completedAt: string;
  note?: string;
}

export interface Activity {
  id: string;
  goalId: string | null;
  title: string;
  date: string; // YYYY-MM-DD (in 2027)
  time?: string; // HH:mm
  status: 'pendente' | 'concluida';
  reminderEnabled: boolean;
  reminderTime?: string; // HH:mm
  snoozedUntil?: string; // ISO string
  completionHistory: ActivityCompletionRecord[];
  createdAt: string;
}

export interface DailyVerse {
  dayOfYear: number; // 1..365
  date2027: string; // 2027-MM-DD
  text: string;
  reference: string;
  translation: string;
  reflection: string;
}

export type FaithEntryType = 'oracao' | 'agradecimento' | 'pedido' | 'reflexao';

export interface FaithEntry {
  id: string;
  type: FaithEntryType;
  title: string;
  content: string;
  date: string; // YYYY-MM-DD
  answered?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type NotificationChannelKey =
  | 'metas'
  | 'atividades'
  | 'prazos'
  | 'versiculo'
  | 'resumoSemanal'
  | 'outros';

export type SoundCategoryId =
  | 'suaves'
  | 'sinos'
  | 'natureza'
  | 'melodias'
  | 'atividades'
  | 'personalizados';

export interface CustomSoundMeta {
  id: string;
  name: string;
  fileName: string;
  mimeType: string;
  durationSec: number;
  sizeBytes: number;
  iosNativeFormat: boolean; // .caf, .wav, .aiff
  createdAt: string;
}

export interface NotificationSoundPreferences {
  soundsEnabled: boolean;
  silentMode: boolean;
  defaultSoundId: string;
  channelSounds: Record<NotificationChannelKey, string>; // soundId or 'silencioso'
  customSounds: CustomSoundMeta[];
}

export interface NotificationSettings {
  masterEnabled: boolean;
  dailyEnabled: boolean;
  dailyTime: string; // HH:mm
  dailyMessage: string;
  weeklyEnabled: boolean;
  weeklyDay: number; // 0 = Domingo ... 6 = Sábado
  weeklyTime: string;
  monthlyEnabled: boolean;
  monthlyDay: number; // 1..28
  monthlyTime: string;
  deadlineAlertsEnabled: boolean;
  deadlineDaysBefore: number; // 1, 3, 7
  overdueAlertsEnabled: boolean;
  soundPreferences: NotificationSoundPreferences;
}

export interface UserProfile {
  name: string;
  yearTheme: string;
  faithPinEnabled: boolean;
  faithPin: string; // 4-digit optional privacy lock
}

export interface AchievementRecord {
  milestone: number; // 1, 5, 10, 15, 20, 27
  unlockedAt?: string;
}

export interface AppState {
  version: number;
  profile: UserProfile;
  goals: Goal[];
  customCategories: string[];
  activities: Activity[];
  favoriteVerseDays: number[]; // dayOfYear 1..365
  viewedVerseDays: number[]; // dayOfYear history
  faithEntries: FaithEntry[];
  notifications: NotificationSettings;
  achievements: AchievementRecord[];
  celebrated27: boolean;
  dismissedReminderIds: string[];
  snoozedReminders: Record<string, string>; // key -> ISO time
}

export interface ActiveReminderAlert {
  id: string;
  kind: 'activity' | 'deadline' | 'overdue' | 'goal' | 'routine';
  title: string;
  subtitle: string;
  timeLabel?: string;
  activityId?: string;
  goalId?: string;
}
