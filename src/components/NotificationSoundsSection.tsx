import React, { useMemo, useRef, useState } from 'react';
import {
  BellRing,
  Check,
  Download,
  Music,
  Play,
  Square,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  NotificationChannelKey,
  NotificationSoundPreferences,
  SoundCategoryId,
} from '../types';
import {
  BUILT_IN_SOUNDS,
  downloadBuiltInSoundAsWav,
  NOTIFICATION_CHANNELS,
  playSoundPreview,
  SOUND_CATEGORIES,
  stopCurrentPreview,
} from '../utils/soundEngine';
import {
  deleteCustomAudioBlob,
  importAndValidateCustomSound,
} from '../utils/audioStorage';
import { sendLocalNotification } from '../utils/notifications';

interface NotificationSoundsSectionProps {
  soundPreferences: NotificationSoundPreferences;
  onChangeSoundPreferences: (next: NotificationSoundPreferences) => void;
  onShowToast: (msg: string) => void;
}

export const NotificationSoundsSection: React.FC<NotificationSoundsSectionProps> = ({
  soundPreferences,
  onChangeSoundPreferences,
  onShowToast,
}) => {
  const [selectedChannel, setSelectedChannel] = useState<NotificationChannelKey>('metas');
  const [activeCategory, setActiveCategory] = useState<SoundCategoryId>('suaves');
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [importError, setImportError] = useState<string>('');
  const [importing, setImporting] = useState(false);

  const audioInputRef = useRef<HTMLInputElement>(null);

  const currentChannelSoundId =
    soundPreferences.channelSounds[selectedChannel] || soundPreferences.defaultSoundId;

  const getSoundLabel = (soundId: string): string => {
    if (soundId === 'silencioso') return 'Silencioso';
    const builtIn = BUILT_IN_SOUNDS.find((s) => s.id === soundId);
    if (builtIn) return builtIn.name;
    const custom = soundPreferences.customSounds.find((c) => c.id === soundId);
    if (custom) return custom.name;
    return 'Brisa Celeste';
  };

  const handleToggleSoundsEnabled = () => {
    const nextEnabled = !soundPreferences.soundsEnabled;
    if (!nextEnabled) stopCurrentPreview();
    onChangeSoundPreferences({
      ...soundPreferences,
      soundsEnabled: nextEnabled,
      silentMode: nextEnabled ? soundPreferences.silentMode : true,
    });
    onShowToast(
      nextEnabled
        ? 'Sons das notificações ativados e salvos automaticamente.'
        : 'Sons das notificações desativados.'
    );
  };

  const handleToggleSilentMode = () => {
    const nextSilent = !soundPreferences.silentMode;
    if (nextSilent) stopCurrentPreview();
    onChangeSoundPreferences({
      ...soundPreferences,
      silentMode: nextSilent,
      soundsEnabled: nextSilent ? false : true,
    });
    onShowToast(
      nextSilent
        ? 'Modo silencioso ativado: notificações aparecerão sem som.'
        : 'Modo silencioso desativado.'
    );
  };

  const handlePreviewSound = async (soundId: string) => {
    if (playingId === soundId) {
      stopCurrentPreview();
      setPlayingId(null);
      return;
    }
    if (soundId === 'silencioso') {
      stopCurrentPreview();
      setPlayingId(null);
      onShowToast('Este alerta está configurado como silencioso.');
      return;
    }
    setPlayingId(soundId);
    const played = await playSoundPreview(soundId);
    if (!played) {
      setPlayingId(null);
      onShowToast('Não foi possível reproduzir este áudio no navegador.');
      return;
    }
    const builtIn = BUILT_IN_SOUNDS.find((s) => s.id === soundId);
    const custom = soundPreferences.customSounds.find((c) => c.id === soundId);
    const ms = Math.min(30000, Math.max(1200, ((builtIn?.durationSec ?? custom?.durationSec ?? 2) + 0.3) * 1000));
    window.setTimeout(() => {
      setPlayingId((prev) => (prev === soundId ? null : prev));
    }, ms);
  };

  const handleSelectSoundForChannel = async (soundId: string) => {
    onChangeSoundPreferences({
      ...soundPreferences,
      soundsEnabled: soundId === 'silencioso' ? soundPreferences.soundsEnabled : true,
      silentMode: soundId === 'silencioso' ? soundPreferences.silentMode : false,
      channelSounds: {
        ...soundPreferences.channelSounds,
        [selectedChannel]: soundId,
      },
    });
    const channelMeta = NOTIFICATION_CHANNELS.find((c) => c.key === selectedChannel);
    if (soundId !== 'silencioso') {
      await handlePreviewSound(soundId);
    }
    onShowToast(
      `Som "${getSoundLabel(soundId)}" salvo para ${channelMeta?.label.toLowerCase()}.`
    );
  };

  const handleApplyToAllChannels = (soundId: string) => {
    const updated: Record<NotificationChannelKey, string> = {
      metas: soundId,
      atividades: soundId,
      prazos: soundId,
      versiculo: soundId,
      resumoSemanal: soundId,
      outros: soundId,
    };
    onChangeSoundPreferences({
      ...soundPreferences,
      defaultSoundId: soundId,
      channelSounds: updated,
    });
    onShowToast(`"${getSoundLabel(soundId)}" aplicado a todas as notificações.`);
  };

  const handleImportAudio = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError('');
    setImporting(true);
    try {
      const result = await importAndValidateCustomSound(file);
      if (result.error || !result.meta) {
        setImportError(result.error || 'Não foi possível importar o arquivo.');
        return;
      }
      const nextCustom = [result.meta, ...soundPreferences.customSounds];
      onChangeSoundPreferences({
        ...soundPreferences,
        soundsEnabled: true,
        silentMode: false,
        customSounds: nextCustom,
        channelSounds: {
          ...soundPreferences.channelSounds,
          [selectedChannel]: result.meta.id,
        },
      });
      setActiveCategory('personalizados');
      await handlePreviewSound(result.meta.id);
      onShowToast(`Áudio "${result.meta.name}" importado e aplicado!`);
    } finally {
      setImporting(false);
      e.target.value = '';
    }
  };

  const handleDeleteCustomSound = async (soundId: string) => {
    stopCurrentPreview();
    await deleteCustomAudioBlob(soundId);
    const nextCustom = soundPreferences.customSounds.filter((c) => c.id !== soundId);
    const nextChannels = { ...soundPreferences.channelSounds };
    (Object.keys(nextChannels) as NotificationChannelKey[]).forEach((k) => {
      if (nextChannels[k] === soundId) {
        nextChannels[k] = 'brisa-celeste';
      }
    });
    onChangeSoundPreferences({
      ...soundPreferences,
      customSounds: nextCustom,
      channelSounds: nextChannels,
    });
    onShowToast('Som personalizado removido.');
  };

  const handleTestChannelNotification = async (channelKey: NotificationChannelKey) => {
    const ch = NOTIFICATION_CHANNELS.find((c) => c.key === channelKey);
    const assignedSoundId = soundPreferences.channelSounds[channelKey];
    const isSilent =
      soundPreferences.silentMode ||
      !soundPreferences.soundsEnabled ||
      assignedSoundId === 'silencioso';

    if (!isSilent) {
      await handlePreviewSound(assignedSoundId);
    }

    const sent = await sendLocalNotification(
      `${ch?.label || 'Lembrete'} · 27 METAS PARA 2027`,
      isSilent
        ? 'Notificação silenciosa de teste.'
        : `Som configurado: ${getSoundLabel(assignedSoundId)}.`,
      { tag: `test-${channelKey}`, silent: isSilent }
    );

    if (sent) {
      onShowToast(
        isSilent
          ? `Teste silencioso enviado para ${ch?.label}.`
          : `Teste enviado com "${getSoundLabel(assignedSoundId)}".`
      );
    } else if (!isSilent) {
      onShowToast(`Prévia reproduzida: "${getSoundLabel(assignedSoundId)}".`);
    } else {
      onShowToast('Modo silencioso ativo para esta categoria.');
    }
  };

  const visibleBuiltInSounds = useMemo(
    () => BUILT_IN_SOUNDS.filter((s) => s.category === activeCategory),
    [activeCategory]
  );

  const activeChannelObj = NOTIFICATION_CHANNELS.find((c) => c.key === selectedChannel)!;

  return (
    <section
      aria-label="Sons das notificações"
      className="sky-glass rounded-3xl p-5 sm:p-6 space-y-5"
    >
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="w-10 h-10 rounded-2xl bg-sky-100 text-[#0E7490] flex items-center justify-center shrink-0">
            <Music className="w-5 h-5" />
          </span>
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#0F2D3E] leading-tight">
              Sons das notificações 🔔
            </h2>
            <p className="text-xs text-[#4C7083] mt-0.5">
              Escolha, ouça prévias e personalize o som de cada categoria · Salvo automaticamente
            </p>
          </div>
        </div>
      </div>

      {/* Global Sound & Silent Switches */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="p-4 rounded-2xl bg-sky-50/75 border border-sky-200/70 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Volume2 className="w-4 h-4 text-[#0E7490] shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#0F2D3E]">Ativar sons</p>
              <p className="text-[11px] text-[#547A8E]">Reproduzir áudio nos lembretes</p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={soundPreferences.soundsEnabled && !soundPreferences.silentMode}
            onClick={handleToggleSoundsEnabled}
            className={`w-12 h-7 rounded-full transition-colors relative shrink-0 ${
              soundPreferences.soundsEnabled && !soundPreferences.silentMode
                ? 'bg-[#0E7490]'
                : 'bg-sky-200'
            }`}
          >
            <span
              className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                soundPreferences.soundsEnabled && !soundPreferences.silentMode
                  ? 'translate-x-5'
                  : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <div className="p-4 rounded-2xl bg-sky-50/75 border border-sky-200/70 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <VolumeX className="w-4 h-4 text-[#4C7083] shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#0F2D3E]">Notificações silenciosas</p>
              <p className="text-[11px] text-[#547A8E]">Exibir avisos sem emitir som</p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={soundPreferences.silentMode}
            onClick={handleToggleSilentMode}
            className={`w-12 h-7 rounded-full transition-colors relative shrink-0 ${
              soundPreferences.silentMode ? 'bg-[#0E7490]' : 'bg-sky-200'
            }`}
          >
            <span
              className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                soundPreferences.silentMode ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Step 1: Select Notification Channel */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-[#0F2D3E]">
            1. Escolha o tipo de notificação para personalizar
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {NOTIFICATION_CHANNELS.map((channel) => {
            const isSelected = selectedChannel === channel.key;
            const assignedId = soundPreferences.channelSounds[channel.key] || 'brisa-celeste';
            const assignedName =
              soundPreferences.silentMode || !soundPreferences.soundsEnabled
                ? 'Silencioso'
                : getSoundLabel(assignedId);

            return (
              <div
                key={channel.key}
                className={`rounded-2xl p-3.5 border transition-all flex flex-col justify-between gap-2 ${
                  isSelected
                    ? 'bg-white border-[#0E7490] ring-2 ring-[#0E7490]/15'
                    : 'bg-white/65 border-sky-200/70 hover:bg-white/90'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedChannel(channel.key)}
                  className="text-left w-full"
                >
                  <p className="text-sm font-semibold text-[#0F2D3E] leading-snug">
                    {channel.label}
                  </p>
                  <p className="text-[11px] text-[#547A8E] mt-0.5">{channel.description}</p>
                </button>

                <div className="pt-2 border-t border-sky-900/8 flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#0E7490] truncate">
                    {assignedName}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleTestChannelNotification(channel.key)}
                    aria-label={`Testar som de ${channel.label}`}
                    className="min-h-[34px] px-2.5 py-1 rounded-xl bg-sky-50 text-[11px] font-semibold text-[#0E7490] hover:bg-sky-100 inline-flex items-center gap-1 shrink-0"
                  >
                    <BellRing className="w-3.5 h-3.5" />
                    Testar
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Step 2: Sound Library + Custom Audio Import */}
      <div className="space-y-3 pt-2 border-t border-sky-900/8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[#0F2D3E]">
              2. Som selecionado para: <span className="text-[#0E7490]">{activeChannelObj.label}</span>
            </h3>
            <p className="text-xs text-[#547A8E] mt-0.5">
              Atual: <strong className="text-[#0F2D3E]">{getSoundLabel(currentChannelSoundId)}</strong>
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleSelectSoundForChannel('silencioso')}
              className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                currentChannelSoundId === 'silencioso'
                  ? 'bg-[#0F2D3E] text-white'
                  : 'bg-sky-50 text-[#3B6073] hover:bg-sky-100'
              }`}
            >
              <VolumeX className="w-3.5 h-3.5" />
              Silenciar este tipo
            </button>

            <button
              type="button"
              onClick={() => handleApplyToAllChannels(currentChannelSoundId)}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-sky-50 text-[#0E7490] text-xs font-semibold hover:bg-sky-100 transition-colors"
            >
              Usar em todos
            </button>
          </div>
        </div>

        {/* Sound Category Selector */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {SOUND_CATEGORIES.map((cat) => {
            const active = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#0E7490] text-white shadow-sm'
                    : 'bg-sky-50/85 text-[#3B6073] hover:bg-sky-100'
                }`}
              >
                {cat.label}
                {cat.id === 'personalizados' && soundPreferences.customSounds.length > 0
                  ? ` (${soundPreferences.customSounds.length})`
                  : ''}
              </button>
            );
          })}
        </div>

        {/* Built-in Sound List */}
        {activeCategory !== 'personalizados' && (
          <div className="divide-y divide-sky-900/8 rounded-2xl bg-white/75 border border-sky-200/70 px-3.5">
            {visibleBuiltInSounds.map((sound) => {
              const isSelected = currentChannelSoundId === sound.id;
              const isPlaying = playingId === sound.id;
              return (
                <div
                  key={sound.id}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => handlePreviewSound(sound.id)}
                      aria-label={isPlaying ? `Parar prévia de ${sound.name}` : `Ouvir prévia de ${sound.name}`}
                      className={`min-h-[44px] min-w-[44px] rounded-2xl flex items-center justify-center shrink-0 transition-colors ${
                        isPlaying
                          ? 'bg-[#0E7490] text-white'
                          : 'bg-sky-50 text-[#0E7490] hover:bg-sky-100'
                      }`}
                    >
                      {isPlaying ? <Square className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
                    </button>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0F2D3E] truncate">
                        {sound.name}
                      </p>
                      <p className="text-xs text-[#547A8E] tabular-nums">
                        {sound.description} · {sound.durationSec.toFixed(1)}s
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={async () => {
                        await downloadBuiltInSoundAsWav(sound.id, sound.id);
                        onShowToast(`Arquivo ${sound.id}.wav (compatível com iOS) baixado.`);
                      }}
                      title="Baixar arquivo .wav compatível com iOS"
                      aria-label={`Baixar ${sound.name} em formato WAV para iOS`}
                      className="min-h-[40px] min-w-[40px] rounded-xl text-[#547A8E] hover:bg-sky-50 hover:text-[#0E7490] flex items-center justify-center"
                    >
                      <Download className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSelectSoundForChannel(sound.id)}
                      className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                        isSelected
                          ? 'bg-[#0E7490] text-white'
                          : 'bg-sky-50 text-[#0F2D3E] hover:bg-sky-100'
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5" />}
                      {isSelected ? 'Selecionado' : 'Selecionar'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Custom Imported Audio Tab */}
        {activeCategory === 'personalizados' && (
          <div className="space-y-3">
            <div className="p-4 rounded-2xl bg-sky-50/80 border border-sky-200/70 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-[#0F2D3E]">
                    Importar arquivo de áudio do iPhone
                  </p>
                  <p className="text-xs text-[#4C7083] mt-0.5 leading-relaxed">
                    Formatos aceitos: .wav, .aiff, .caf (nativos do iOS), .m4a e .mp3. Duração
                    máxima de 30 segundos conforme os requisitos da Apple para notificações locais.
                  </p>
                </div>

                <button
                  type="button"
                  disabled={importing}
                  onClick={() => audioInputRef.current?.click()}
                  className="min-h-[44px] px-4 py-2 rounded-2xl bg-[#0E7490] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#0B5F76] shrink-0 disabled:opacity-60"
                >
                  <Upload className="w-4 h-4" />
                  {importing ? 'Validando áudio...' : 'Importar áudio'}
                </button>
                <input
                  ref={audioInputRef}
                  type="file"
                  accept="audio/*,.caf,.aiff,.aif,.wav,.m4a,.mp3"
                  onChange={handleImportAudio}
                  className="hidden"
                />
              </div>

              {importError && (
                <p className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                  {importError}
                </p>
              )}
            </div>

            {soundPreferences.customSounds.length === 0 ? (
              <div className="py-7 px-4 text-center rounded-2xl bg-white/70 border border-sky-200/70">
                <p className="text-sm font-medium text-[#2E5266]">
                  Nenhum som personalizado importado ainda
                </p>
                <p className="text-xs text-[#547A8E] mt-1">
                  Toque em “Importar áudio” para escolher um toque curto salvo nos Arquivos do seu
                  iPhone.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-sky-900/8 rounded-2xl bg-white/75 border border-sky-200/70 px-3.5">
                {soundPreferences.customSounds.map((custom) => {
                  const isSelected = currentChannelSoundId === custom.id;
                  const isPlaying = playingId === custom.id;
                  return (
                    <div
                      key={custom.id}
                      className="py-3 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <button
                          type="button"
                          onClick={() => handlePreviewSound(custom.id)}
                          aria-label={isPlaying ? `Parar ${custom.name}` : `Ouvir ${custom.name}`}
                          className={`min-h-[44px] min-w-[44px] rounded-2xl flex items-center justify-center shrink-0 transition-colors ${
                            isPlaying
                              ? 'bg-[#0E7490] text-white'
                              : 'bg-sky-50 text-[#0E7490] hover:bg-sky-100'
                          }`}
                        >
                          {isPlaying ? (
                            <Square className="w-4 h-4 fill-current" />
                          ) : (
                            <Play className="w-4 h-4 fill-current ml-0.5" />
                          )}
                        </button>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#0F2D3E] truncate">
                            {custom.name}
                          </p>
                          <p className="text-xs text-[#547A8E] tabular-nums">
                            {custom.durationSec}s ·{' '}
                            {custom.iosNativeFormat
                              ? 'Formato nativo iOS'
                              : 'Áudio importado'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleSelectSoundForChannel(custom.id)}
                          className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                            isSelected
                              ? 'bg-[#0E7490] text-white'
                              : 'bg-sky-50 text-[#0F2D3E] hover:bg-sky-100'
                          }`}
                        >
                          {isSelected && <Check className="w-3.5 h-3.5" />}
                          {isSelected ? 'Selecionado' : 'Selecionar'}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteCustomSound(custom.id)}
                          aria-label={`Remover som ${custom.name}`}
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#7BA0B2] hover:text-rose-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
