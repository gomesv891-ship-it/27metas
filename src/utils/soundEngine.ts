import { NotificationChannelKey, SoundCategoryId } from '../types';
import { getCustomAudioBlob } from './audioStorage';

export interface BuiltInSound {
  id: string;
  name: string;
  description: string;
  category: Exclude<SoundCategoryId, 'personalizados'>;
  durationSec: number;
}

export const SOUND_CATEGORIES: { id: SoundCategoryId; label: string }[] = [
  { id: 'suaves', label: 'Sons suaves e delicados' },
  { id: 'sinos', label: 'Sinos' },
  { id: 'natureza', label: 'Natureza e pássaros' },
  { id: 'melodias', label: 'Melodias tranquilas' },
  { id: 'atividades', label: 'Alertas de atividades' },
  { id: 'personalizados', label: 'Sons personalizados' },
];

export const NOTIFICATION_CHANNELS: {
  key: NotificationChannelKey;
  label: string;
  description: string;
}[] = [
  {
    key: 'metas',
    label: 'Lembrete de metas',
    description: 'Avisos individuais das suas 27 metas',
  },
  {
    key: 'atividades',
    label: 'Lembrete de atividades',
    description: 'Passos e tarefas agendadas no calendário',
  },
  {
    key: 'prazos',
    label: 'Avisos de prazos',
    description: 'Alertas de datas próximas e atrasos',
  },
  {
    key: 'versiculo',
    label: 'Versículo bíblico do dia',
    description: 'Palavra diária NVI para iniciar seu dia',
  },
  {
    key: 'resumoSemanal',
    label: 'Resumo semanal',
    description: 'Revisão de progresso semanal e mensal',
  },
  {
    key: 'outros',
    label: 'Outros lembretes do aplicativo',
    description: 'Conquistas e avisos gerais',
  },
];

export const BUILT_IN_SOUNDS: BuiltInSound[] = [
  // Sons suaves e delicados
  {
    id: 'brisa-celeste',
    name: 'Brisa Celeste',
    description: 'Harmonia suave e luminosa',
    category: 'suaves',
    durationSec: 1.8,
  },
  {
    id: 'gota-de-orvalho',
    name: 'Gota de Orvalho',
    description: 'Toque cristalino e leve',
    category: 'suaves',
    durationSec: 1.2,
  },
  {
    id: 'luz-da-manha',
    name: 'Luz da Manhã',
    description: 'Acorde calmo e delicado',
    category: 'suaves',
    durationSec: 2.1,
  },

  // Sinos
  {
    id: 'sino-de-cristal',
    name: 'Sino de Cristal',
    description: 'Ressonância pura e serena',
    category: 'sinos',
    durationSec: 2.2,
  },
  {
    id: 'sinos-suaves',
    name: 'Sinos Suaves',
    description: 'Dois sinos delicados ao vento',
    category: 'sinos',
    durationSec: 2.0,
  },
  {
    id: 'sino-do-amanhecer',
    name: 'Sino do Amanhecer',
    description: 'Toque acolhedor e profundo',
    category: 'sinos',
    durationSec: 2.4,
  },

  // Natureza e pássaros
  {
    id: 'canto-do-amanhecer',
    name: 'Canto do Amanhecer',
    description: 'Pássaros suaves ao nascer do dia',
    category: 'natureza',
    durationSec: 1.7,
  },
  {
    id: 'passaros-no-ceu',
    name: 'Pássaros no Céu',
    description: 'Trinado leve e natural',
    category: 'natureza',
    durationSec: 1.9,
  },
  {
    id: 'riacho-sereno',
    name: 'Riacho Sereno',
    description: 'Água calma com brilho suave',
    category: 'natureza',
    durationSec: 2.2,
  },

  // Melodias tranquilas
  {
    id: 'harpa-de-paz',
    name: 'Harpa de Paz',
    description: 'Arpejo celestial de harpa',
    category: 'melodias',
    durationSec: 2.4,
  },
  {
    id: 'piano-sereno',
    name: 'Piano Sereno',
    description: 'Notas macias de piano',
    category: 'melodias',
    durationSec: 2.3,
  },
  {
    id: 'melodia-de-esperanca',
    name: 'Melodia de Esperança',
    description: 'Frase musical de paz e fé',
    category: 'melodias',
    durationSec: 2.5,
  },

  // Alertas de atividades
  {
    id: 'toque-objetivo',
    name: 'Toque Objetivo',
    description: 'Duplo pulso limpo e discreto',
    category: 'atividades',
    durationSec: 1.1,
  },
  {
    id: 'alerta-luminoso',
    name: 'Alerta Luminoso',
    description: 'Três notas claras de foco',
    category: 'atividades',
    durationSec: 1.5,
  },
  {
    id: 'foco-e-constancia',
    name: 'Foco e Constância',
    description: 'Marimba clara para tarefas',
    category: 'atividades',
    durationSec: 1.4,
  },
];

let sharedAudioCtx: AudioContext | null = null;
let activeHtmlAudio: HTMLAudioElement | null = null;
let activeObjectUrl: string | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function stopCurrentPreview(): void {
  if (activeHtmlAudio) {
    activeHtmlAudio.pause();
    activeHtmlAudio.currentTime = 0;
    activeHtmlAudio = null;
  }
  if (activeObjectUrl) {
    URL.revokeObjectURL(activeObjectUrl);
    activeObjectUrl = null;
  }
}

function scheduleTone(
  ctx: BaseAudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  volume: number,
  type: OscillatorType = 'sine',
  endFreq?: number
) {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.001, volume), now + Math.min(0.035, duration * 0.2));
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.04);
}

function scheduleWaterNoise(ctx: BaseAudioContext, startOffset: number, duration: number, volume: number) {
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * duration);
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = (Math.random() * 2 - 1) * 0.45;
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(1100, ctx.currentTime + startOffset);
  filter.frequency.exponentialRampToValueAtTime(2200, ctx.currentTime + startOffset + duration * 0.5);
  filter.frequency.exponentialRampToValueAtTime(900, ctx.currentTime + startOffset + duration);
  filter.Q.value = 3.2;

  const gain = ctx.createGain();
  const t0 = ctx.currentTime + startOffset;
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.25);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  source.start(t0);
  source.stop(t0 + duration + 0.05);
}

function renderBuiltInSoundToContext(ctx: BaseAudioContext, soundId: string): void {
  switch (soundId) {
    case 'brisa-celeste':
      scheduleTone(ctx, 523.25, 0.0, 1.4, 0.14, 'sine');
      scheduleTone(ctx, 659.25, 0.14, 1.4, 0.12, 'sine');
      scheduleTone(ctx, 783.99, 0.28, 1.5, 0.11, 'triangle');
      break;
    case 'gota-de-orvalho':
      scheduleTone(ctx, 987.77, 0.0, 0.45, 0.15, 'sine', 1318.5);
      scheduleTone(ctx, 1318.5, 0.18, 0.9, 0.1, 'sine');
      break;
    case 'luz-da-manha':
      scheduleTone(ctx, 440, 0.0, 1.7, 0.11, 'sine');
      scheduleTone(ctx, 554.37, 0.1, 1.7, 0.1, 'sine');
      scheduleTone(ctx, 659.25, 0.2, 1.8, 0.09, 'sine');
      scheduleTone(ctx, 987.77, 0.35, 1.7, 0.07, 'triangle');
      break;
    case 'sino-de-cristal':
      scheduleTone(ctx, 1046.5, 0.0, 2.0, 0.16, 'sine');
      scheduleTone(ctx, 2093.0, 0.0, 1.2, 0.06, 'sine');
      scheduleTone(ctx, 3135.96, 0.0, 0.65, 0.03, 'sine');
      break;
    case 'sinos-suaves':
      scheduleTone(ctx, 880, 0.0, 1.4, 0.14, 'sine');
      scheduleTone(ctx, 1760, 0.0, 0.7, 0.04, 'sine');
      scheduleTone(ctx, 1174.66, 0.36, 1.5, 0.13, 'sine');
      scheduleTone(ctx, 2349.32, 0.36, 0.8, 0.035, 'sine');
      break;
    case 'sino-do-amanhecer':
      scheduleTone(ctx, 587.33, 0.0, 2.2, 0.18, 'sine');
      scheduleTone(ctx, 1174.66, 0.0, 1.4, 0.05, 'triangle');
      scheduleTone(ctx, 880, 0.45, 1.8, 0.1, 'sine');
      break;
    case 'canto-do-amanhecer':
      scheduleTone(ctx, 2100, 0.0, 0.16, 0.1, 'sine', 2850);
      scheduleTone(ctx, 2600, 0.2, 0.18, 0.1, 'sine', 2200);
      scheduleTone(ctx, 2350, 0.48, 0.15, 0.09, 'sine', 3100);
      scheduleTone(ctx, 2900, 0.68, 0.24, 0.08, 'sine', 2450);
      break;
    case 'passaros-no-ceu':
      scheduleTone(ctx, 2400, 0.0, 0.12, 0.09, 'sine', 3000);
      scheduleTone(ctx, 2950, 0.14, 0.12, 0.09, 'sine', 2500);
      scheduleTone(ctx, 2700, 0.3, 0.14, 0.08, 'sine', 3300);
      scheduleTone(ctx, 2200, 0.62, 0.16, 0.09, 'sine', 2900);
      scheduleTone(ctx, 2850, 0.82, 0.25, 0.07, 'sine', 2400);
      break;
    case 'riacho-sereno':
      scheduleWaterNoise(ctx, 0.0, 1.9, 0.12);
      scheduleTone(ctx, 659.25, 0.25, 1.4, 0.09, 'sine');
      scheduleTone(ctx, 987.77, 0.65, 1.3, 0.07, 'sine');
      break;
    case 'harpa-de-paz':
      [523.25, 659.25, 783.99, 987.77, 1174.66].forEach((f, idx) => {
        scheduleTone(ctx, f, idx * 0.14, 1.45, 0.12 - idx * 0.01, 'triangle');
      });
      break;
    case 'piano-sereno':
      scheduleTone(ctx, 392.0, 0.0, 1.8, 0.14, 'triangle');
      scheduleTone(ctx, 493.88, 0.22, 1.6, 0.12, 'sine');
      scheduleTone(ctx, 587.33, 0.44, 1.6, 0.11, 'sine');
      scheduleTone(ctx, 783.99, 0.66, 1.6, 0.1, 'sine');
      break;
    case 'melodia-de-esperanca':
      scheduleTone(ctx, 523.25, 0.0, 0.7, 0.13, 'sine');
      scheduleTone(ctx, 587.33, 0.34, 0.7, 0.12, 'sine');
      scheduleTone(ctx, 659.25, 0.68, 0.9, 0.13, 'sine');
      scheduleTone(ctx, 783.99, 1.1, 1.3, 0.14, 'triangle');
      break;
    case 'toque-objetivo':
      scheduleTone(ctx, 783.99, 0.0, 0.28, 0.16, 'sine');
      scheduleTone(ctx, 1046.5, 0.24, 0.45, 0.16, 'sine');
      break;
    case 'alerta-luminoso':
      scheduleTone(ctx, 659.25, 0.0, 0.26, 0.15, 'triangle');
      scheduleTone(ctx, 880.0, 0.2, 0.28, 0.15, 'triangle');
      scheduleTone(ctx, 1174.66, 0.42, 0.65, 0.14, 'sine');
      break;
    case 'foco-e-constancia':
      scheduleTone(ctx, 587.33, 0.0, 0.25, 0.17, 'triangle');
      scheduleTone(ctx, 880.0, 0.18, 0.25, 0.15, 'triangle');
      scheduleTone(ctx, 1174.66, 0.38, 0.55, 0.14, 'triangle');
      break;
    default:
      scheduleTone(ctx, 659.25, 0.0, 1.0, 0.13, 'sine');
      break;
  }
}

export async function playSoundPreview(soundId: string): Promise<boolean> {
  stopCurrentPreview();
  if (!soundId || soundId === 'silencioso') return false;

  if (soundId.startsWith('custom-sound-')) {
    const blob = await getCustomAudioBlob(soundId);
    if (!blob) return false;
    const url = URL.createObjectURL(blob);
    activeObjectUrl = url;
    const audio = new Audio(url);
    activeHtmlAudio = audio;
    audio.onended = () => {
      if (activeObjectUrl === url) {
        URL.revokeObjectURL(url);
        activeObjectUrl = null;
      }
      if (activeHtmlAudio === audio) activeHtmlAudio = null;
    };
    try {
      await audio.play();
      return true;
    } catch {
      return false;
    }
  }

  const ctx = getAudioContext();
  if (!ctx) return false;
  renderBuiltInSoundToContext(ctx, soundId);
  return true;
}

/**
 * Exports a built-in sound as an iOS-compatible 16-bit PCM WAV file (<= 3s),
 * matching Apple's UNNotificationSound technical requirements.
 */
export async function downloadBuiltInSoundAsWav(soundId: string, fileNameBase: string): Promise<void> {
  const sound = BUILT_IN_SOUNDS.find((s) => s.id === soundId);
  const duration = (sound?.durationSec ?? 2) + 0.35;
  const sampleRate = 44100;
  const offlineCtx = new OfflineAudioContext(1, Math.ceil(sampleRate * duration), sampleRate);
  renderBuiltInSoundToContext(offlineCtx, soundId);
  const rendered = await offlineCtx.startRendering();
  const samples = rendered.getChannelData(0);

  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);

  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, samples.length * 2, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }

  const blob = new Blob([buffer], { type: 'audio/wav' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${fileNameBase}.wav`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
