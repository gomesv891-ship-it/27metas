import React, { useRef, useState } from 'react';
import {
  Bell,
  Calendar,
  Download,
  Lock,
  RotateCcw,
  Share,
  ShieldCheck,
  Smartphone,
  Upload,
  User,
} from 'lucide-react';
import { AppState, NotificationSettings, TabId, UserProfile } from '../types';
import { WEEKDAYS_SHORT_PT } from '../data/initialData';
import {
  downloadICSFile,
  getBrowserNotificationPermission,
  requestNotificationPermission,
  sendLocalNotification,
} from '../utils/notifications';
import { exportBackupJSON, parseBackupJSON } from '../utils/storage';
import { playSoundPreview } from '../utils/soundEngine';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { GoalsSubView } from './GoalsView';
import { NotificationSoundsSection } from './NotificationSoundsSection';

interface SettingsViewProps {
  state: AppState;
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
  onUpdateNotifications: (patch: Partial<NotificationSettings>) => void;
  onRestoreBackup: (restored: AppState) => void;
  onResetApp: () => void;
  onShowToast: (message: string) => void;
  onNavigateTab: (tab: TabId, opts?: { goalsSubView?: GoalsSubView }) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  state,
  onUpdateProfile,
  onUpdateNotifications,
  onRestoreBackup,
  onResetApp,
  onShowToast,
  onNavigateTab,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [notifPerm, setNotifPerm] = useState(() => getBrowserNotificationPermission());
  const [nameInput, setNameInput] = useState(state.profile.name);
  const [themeInput, setThemeInput] = useState(state.profile.yearTheme);
  const [pinDraft, setPinDraft] = useState(state.profile.faithPin || '');
  const [confirmReset, setConfirmReset] = useState(false);

  const restoreInputRef = useRef<HTMLInputElement>(null);

  const handleRequestNotifications = async () => {
    const result = await requestNotificationPermission();
    setNotifPerm(result);
    if (result === 'granted') {
      onUpdateNotifications({ masterEnabled: true });
      await sendLocalNotification(
        '27 METAS PARA 2027',
        'Notificações ativadas com sucesso. Seus lembretes diários estão prontos!'
      );
      onShowToast('Notificações autorizadas e ativadas.');
    } else if (result === 'denied') {
      onShowToast('Permissão bloqueada no navegador. Você pode ativá-la nos Ajustes do iPhone.');
    } else {
      onShowToast('Use a exportação para o Calendário do iPhone (.ics) para alertas nativos no iOS.');
    }
  };

  const handleTestNotification = async () => {
    const sp = state.notifications.soundPreferences;
    const metasSound = sp.channelSounds.metas || sp.defaultSoundId;
    const isSilent = sp.silentMode || !sp.soundsEnabled || metasSound === 'silencioso';

    if (!isSilent) {
      await playSoundPreview(metasSound);
    }

    const sent = await sendLocalNotification(
      'Lembrete · 27 METAS PARA 2027',
      state.notifications.dailyMessage || 'Reserve um momento tranquilo para cuidar das suas metas.',
      { silent: isSilent }
    );
    if (sent) {
      onShowToast(
        isSilent
          ? 'Notificação silenciosa de teste enviada.'
          : 'Notificação de teste enviada com seu som escolhido.'
      );
    } else if (!isSilent) {
      onShowToast('Som de notificação reproduzido. Autorize notificações para alertas do sistema.');
    } else {
      onShowToast('Autorize as notificações primeiro ou exporte seus lembretes para o iPhone.');
    }
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({
      name: nameInput.trim() || 'Jhessica',
      yearTheme: themeInput.trim(),
    });
    onShowToast('Suas informações foram atualizadas.');
  };

  const handleSavePin = () => {
    if (state.profile.faithPinEnabled) {
      onUpdateProfile({ faithPinEnabled: false, faithPin: '' });
      setPinDraft('');
      onShowToast('Bloqueio por código da área Minha Fé desativado.');
      return;
    }
    if (pinDraft.length !== 4) {
      onShowToast('Digite exatamente 4 números para ativar o bloqueio privado.');
      return;
    }
    onUpdateProfile({ faithPinEnabled: true, faithPin: pinDraft });
    onShowToast('Código de privacidade da área Minha Fé ativado.');
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseBackupJSON(text);
      if (!parsed) {
        onShowToast('Arquivo de backup inválido. Verifique se é um backup do 27 Metas.');
        return;
      }
      onRestoreBackup(parsed);
      onShowToast('Backup restaurado com sucesso!');
    } catch {
      onShowToast('Não foi possível ler este arquivo de backup.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-5 animate-settle">
      <header>
        <h1 className="font-display text-4xl sm:text-[42px] font-semibold text-[#0B3B52] sky-heading-light leading-tight">
          Configurações
        </h1>
        <p className="text-sm text-[#144B65] sky-heading-light mt-0.5">
          Personalize notificações, sons, perfil, privacidade e backup das suas metas
        </p>
      </header>

      {/* iPhone / PWA Install Section */}
      {!isInstalled && (
        <section className="sky-glass rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <span className="w-11 h-11 rounded-2xl bg-sky-100/90 text-[#0E7490] flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-[#0F2D3E]">
                Instalar na Tela de Início do iPhone
              </h2>
              <p className="text-xs text-[#4C7083] mt-0.5 leading-relaxed">
                Use o 27 METAS PARA 2027 em tela cheia como aplicativo no seu iPhone, com acesso
                offline e ícone na tela inicial.
              </p>
            </div>
          </div>

          <div className="shrink-0">
            {isInstallable ? (
              <button
                type="button"
                onClick={async () => {
                  const ok = await install();
                  if (ok) onShowToast('Aplicativo instalado com sucesso!');
                }}
                className="min-h-[44px] px-4 py-2 rounded-2xl bg-[#0E7490] text-white text-xs font-semibold hover:bg-[#0B5F76] whitespace-nowrap"
              >
                Instalar aplicativo
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowIOSGuide((v) => !v)}
                className="min-h-[44px] px-4 py-2 rounded-2xl bg-[#0E7490] text-white text-xs font-semibold hover:bg-[#0B5F76] whitespace-nowrap"
              >
                {isIOS ? 'Como instalar no iPhone' : 'Instruções para iPhone'}
              </button>
            )}
          </div>
        </section>
      )}

      {showIOSGuide && (
        <div className="sky-glass rounded-3xl p-5 space-y-2.5 text-sm text-[#2C4F62] animate-settle">
          <p className="font-semibold text-[#0F2D3E] flex items-center gap-2">
            <Share className="w-4 h-4 text-[#0E7490]" />
            Passo a passo para instalar no iPhone (Safari)
          </p>
          <ol className="list-decimal list-inside space-y-1.5 text-xs leading-relaxed">
            <li>Abra este aplicativo no navegador Safari do seu iPhone.</li>
            <li>Toque no ícone de Compartilhar na barra inferior do Safari.</li>
            <li>Role para baixo e toque em “Adicionar à Tela de Início”.</li>
            <li>
              Confirme o nome “27 Metas” e toque em “Adicionar”. Depois abra pelo ícone na tela
              inicial para ativar notificações e uso em tela cheia.
            </li>
          </ol>
        </div>
      )}

      {/* Exclusive Section: Sons das notificações 🔔 */}
      <NotificationSoundsSection
        soundPreferences={state.notifications.soundPreferences}
        onChangeSoundPreferences={(soundPreferences) =>
          onUpdateNotifications({ soundPreferences })
        }
        onShowToast={onShowToast}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Notifications & Reminders */}
        <section className="lg:col-span-7 sky-glass rounded-3xl p-5 sm:p-6 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="w-10 h-10 rounded-2xl bg-sky-100 text-[#0E7490] flex items-center justify-center shrink-0">
                <Bell className="w-5 h-5" />
              </span>
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#0F2D3E] leading-tight">
                  Notificações e Lembretes
                </h2>
                <p className="text-xs text-[#4C7083] mt-0.5">
                  Configure horários diários, semanais, mensais e avisos de prazos
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={state.notifications.masterEnabled}
              onClick={() =>
                onUpdateNotifications({ masterEnabled: !state.notifications.masterEnabled })
              }
              className={`w-12 h-7 rounded-full transition-colors relative shrink-0 ${
                state.notifications.masterEnabled ? 'bg-[#0E7490]' : 'bg-sky-200'
              }`}
            >
              <span
                className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                  state.notifications.masterEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Permission + Native iOS Calendar Export */}
          <div className="p-4 rounded-2xl bg-sky-50/80 border border-sky-200/70 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-[#2E5266]">
                Permissão do dispositivo:{' '}
                <strong className="text-[#0F2D3E]">
                  {notifPerm === 'granted'
                    ? 'Autorizada'
                    : notifPerm === 'denied'
                    ? 'Bloqueada'
                    : notifPerm === 'default'
                    ? 'Pendente'
                    : 'Indisponível neste navegador'}
                </strong>
              </p>
              <div className="flex items-center gap-2">
                {notifPerm !== 'granted' && notifPerm !== 'unsupported' && (
                  <button
                    type="button"
                    onClick={handleRequestNotifications}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#0E7490] text-white text-xs font-semibold hover:bg-[#0B5F76]"
                  >
                    Autorizar notificações
                  </button>
                )}
                {notifPerm === 'granted' && (
                  <button
                    type="button"
                    onClick={handleTestNotification}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-white border border-sky-200 text-[#0E7490] text-xs font-semibold hover:bg-sky-50"
                  >
                    Enviar teste
                  </button>
                )}
              </div>
            </div>

            <div className="pt-2.5 border-t border-sky-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <p className="text-xs text-[#4C7083]">
                Para receber alertas nativos do iOS mesmo com o app fechado, sincronize seus prazos
                e atividades com o Calendário do iPhone:
              </p>
              <button
                type="button"
                onClick={() => {
                  downloadICSFile(state.goals, state.activities);
                  onShowToast('Arquivo .ics gerado! Abra-o no iPhone para adicionar os alertas.');
                }}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white border border-sky-200 text-[#0F2D3E] text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-sky-100/60 shrink-0"
              >
                <Calendar className="w-4 h-4 text-[#0E7490]" />
                Sincronizar com iOS (.ics)
              </button>
            </div>
          </div>

          {/* Daily Reminder */}
          <div className="space-y-2.5 pt-1">
            <div className="flex items-center justify-between">
              <label className="text-sm font-semibold text-[#0F2D3E]">Lembrete diário</label>
              <input
                type="checkbox"
                checked={state.notifications.dailyEnabled}
                onChange={(e) => onUpdateNotifications({ dailyEnabled: e.target.checked })}
                className="w-5 h-5 accent-[#0E7490] rounded"
              />
            </div>
            {state.notifications.dailyEnabled && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  type="time"
                  value={state.notifications.dailyTime}
                  onChange={(e) => onUpdateNotifications({ dailyTime: e.target.value })}
                  className="px-3 py-2.5 rounded-xl bg-white border border-sky-200 text-sm text-[#0F2D3E] tabular-nums"
                />
                <input
                  type="text"
                  value={state.notifications.dailyMessage}
                  onChange={(e) => onUpdateNotifications({ dailyMessage: e.target.value })}
                  placeholder="Mensagem diária"
                  className="sm:col-span-2 px-3.5 py-2.5 rounded-xl bg-white border border-sky-200 text-sm text-[#0F2D3E]"
                />
              </div>
            )}
          </div>

          {/* Weekly Reminder */}
          <div className="space-y-2.5 pt-3 border-t border-sky-900/8">
            <div className="flex items-center justify-between">
              <label className="text-sm font-semibold text-[#0F2D3E]">
                Revisão semanal das metas
              </label>
              <input
                type="checkbox"
                checked={state.notifications.weeklyEnabled}
                onChange={(e) => onUpdateNotifications({ weeklyEnabled: e.target.checked })}
                className="w-5 h-5 accent-[#0E7490] rounded"
              />
            </div>
            {state.notifications.weeklyEnabled && (
              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={state.notifications.weeklyDay}
                  onChange={(e) => onUpdateNotifications({ weeklyDay: Number(e.target.value) })}
                  className="px-3 py-2.5 rounded-xl bg-white border border-sky-200 text-sm text-[#0F2D3E]"
                >
                  {WEEKDAYS_SHORT_PT.map((wd, idx) => (
                    <option key={wd} value={idx}>
                      Todo {wd}
                    </option>
                  ))}
                </select>
                <input
                  type="time"
                  value={state.notifications.weeklyTime}
                  onChange={(e) => onUpdateNotifications({ weeklyTime: e.target.value })}
                  className="px-3 py-2.5 rounded-xl bg-white border border-sky-200 text-sm text-[#0F2D3E] tabular-nums"
                />
              </div>
            )}
          </div>

          {/* Monthly Reminder */}
          <div className="space-y-2.5 pt-3 border-t border-sky-900/8">
            <div className="flex items-center justify-between">
              <label className="text-sm font-semibold text-[#0F2D3E]">
                Balanço mensal de progresso
              </label>
              <input
                type="checkbox"
                checked={state.notifications.monthlyEnabled}
                onChange={(e) => onUpdateNotifications({ monthlyEnabled: e.target.checked })}
                className="w-5 h-5 accent-[#0E7490] rounded"
              />
            </div>
            {state.notifications.monthlyEnabled && (
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="number"
                  min={1}
                  max={28}
                  value={state.notifications.monthlyDay}
                  onChange={(e) =>
                    onUpdateNotifications({
                      monthlyDay: Math.max(1, Math.min(28, Number(e.target.value) || 1)),
                    })
                  }
                  className="px-3 py-2.5 rounded-xl bg-white border border-sky-200 text-sm text-[#0F2D3E] tabular-nums"
                  aria-label="Dia do mês para balanço mensal"
                />
                <input
                  type="time"
                  value={state.notifications.monthlyTime}
                  onChange={(e) => onUpdateNotifications({ monthlyTime: e.target.value })}
                  className="px-3 py-2.5 rounded-xl bg-white border border-sky-200 text-sm text-[#0F2D3E] tabular-nums"
                />
              </div>
            )}
          </div>

          {/* Deadlines & Overdue Alerts */}
          <div className="space-y-3 pt-3 border-t border-sky-900/8">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-[#0F2D3E]">Avisos de prazos próximos</p>
                <p className="text-xs text-[#547A8E]">
                  Alertar antes do prazo final das suas metas
                </p>
              </div>
              <select
                value={state.notifications.deadlineDaysBefore}
                onChange={(e) =>
                  onUpdateNotifications({ deadlineDaysBefore: Number(e.target.value) })
                }
                className="px-3 py-2 rounded-xl bg-white border border-sky-200 text-xs font-semibold text-[#0F2D3E]"
              >
                <option value={1}>1 dia antes</option>
                <option value={3}>3 dias antes</option>
                <option value={7}>7 dias antes</option>
              </select>
            </div>

            <label className="flex items-center justify-between gap-2 cursor-pointer">
              <div>
                <p className="text-sm font-semibold text-[#0F2D3E]">
                  Alertas de atividades atrasadas
                </p>
                <p className="text-xs text-[#547A8E]">
                  Destacar atividades pendentes com opção de concluir ou adiar
                </p>
              </div>
              <input
                type="checkbox"
                checked={state.notifications.overdueAlertsEnabled}
                onChange={(e) =>
                  onUpdateNotifications({ overdueAlertsEnabled: e.target.checked })
                }
                className="w-5 h-5 accent-[#0E7490] rounded"
              />
            </label>
          </div>
        </section>

        {/* Right Column: Profile, Privacy, Goals Management, Backup */}
        <div className="lg:col-span-5 space-y-5">
          {/* Edit Personal Information */}
          <section className="sky-glass rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-2xl bg-sky-100 text-[#0E7490] flex items-center justify-center">
                <User className="w-5 h-5" />
              </span>
              <h2 className="font-display text-2xl font-semibold text-[#0F2D3E]">
                Minhas informações
              </h2>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#2E5266] mb-1">
                  Nome exibido na saudação
                </label>
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-sky-200 text-sm text-[#0F2D3E]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#2E5266] mb-1">
                  Propósito pessoal para 2027
                </label>
                <input
                  type="text"
                  value={themeInput}
                  onChange={(e) => setThemeInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-sky-200 text-sm text-[#0F2D3E]"
                />
              </div>
              <button
                type="submit"
                className="w-full min-h-[44px] rounded-2xl bg-[#0E7490] text-white text-xs font-semibold hover:bg-[#0B5F76] transition-colors"
              >
                Salvar informações
              </button>
            </form>
          </section>

          {/* Privacy & Faith Lock */}
          <section className="sky-glass rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-2xl bg-sky-100 text-[#0E7490] flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </span>
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#0F2D3E] leading-tight">
                  Privacidade
                </h2>
                <p className="text-xs text-[#547A8E]">
                  Seus dados ficam armazenados apenas neste dispositivo
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-sky-50/75 border border-sky-200/70 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#0F2D3E] inline-flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-[#0E7490]" />
                  Código privado para “Minha Fé”
                </span>
                <span className="text-xs font-semibold text-[#0E7490]">
                  {state.profile.faithPinEnabled ? 'Ativo' : 'Desativado'}
                </span>
              </div>

              {!state.profile.faithPinEnabled && (
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={pinDraft}
                  onChange={(e) => setPinDraft(e.target.value.replace(/\D/g, ''))}
                  placeholder="Escolha 4 números (ex.: 2027)"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-sky-200 text-sm text-[#0F2D3E] tabular-nums"
                />
              )}

              <button
                type="button"
                onClick={handleSavePin}
                className="w-full min-h-[40px] rounded-xl bg-white border border-sky-200 text-xs font-semibold text-[#0E7490] hover:bg-sky-50"
              >
                {state.profile.faithPinEnabled
                  ? 'Desativar código da área Minha Fé'
                  : 'Ativar código privado'}
              </button>
            </div>
          </section>

          {/* Manage Goals + Backup & Restore */}
          <section className="sky-glass rounded-3xl p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-2xl font-semibold text-[#0F2D3E]">
              Backup e Restauração
            </h2>
            <p className="text-xs text-[#4C7083] leading-relaxed">
              Salve uma cópia de segurança das suas 27 metas, atividades, calendário e anotações de
              fé para restaurar quando quiser.
            </p>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  exportBackupJSON(state);
                  onShowToast('Arquivo de backup baixado com sucesso!');
                }}
                className="min-h-[44px] px-3 py-2 rounded-2xl bg-[#0E7490] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#0B5F76]"
              >
                <Download className="w-4 h-4" />
                Fazer backup
              </button>

              <button
                type="button"
                onClick={() => restoreInputRef.current?.click()}
                className="min-h-[44px] px-3 py-2 rounded-2xl bg-sky-50 text-[#0F2D3E] text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-sky-100"
              >
                <Upload className="w-4 h-4 text-[#0E7490]" />
                Restaurar dados
              </button>
              <input
                ref={restoreInputRef}
                type="file"
                accept="application/json"
                onChange={handleRestoreFile}
                className="hidden"
              />
            </div>

            <div className="pt-3 border-t border-sky-900/8 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => onNavigateTab('metas', { goalsSubView: 'lista' })}
                className="text-xs font-semibold text-[#0E7490] hover:underline min-h-[36px]"
              >
                Gerenciar minhas 27 metas
              </button>

              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="text-xs font-medium text-rose-600 hover:underline inline-flex items-center gap-1 min-h-[36px]"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reiniciar planner
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="px-2.5 py-1 rounded-lg bg-sky-50 text-xs text-[#2E5266]"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onResetApp();
                      setConfirmReset(false);
                      onShowToast('Planner restaurado para o estado inicial.');
                    }}
                    className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-xs font-semibold"
                  >
                    Confirmar
                  </button>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
