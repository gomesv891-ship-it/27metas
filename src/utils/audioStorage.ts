import { CustomSoundMeta } from '../types';

const DB_NAME = 'metas27_custom_sounds_db';
const STORE_NAME = 'audio_files';
const DB_VERSION = 1;

export const MAX_IOS_NOTIFICATION_DURATION_SEC = 30;
export const MAX_CUSTOM_AUDIO_BYTES = 5 * 1024 * 1024; // 5 MB

const IOS_NATIVE_EXTENSIONS = ['.caf', '.wav', '.aiff', '.aif'];
const ACCEPTED_EXTENSIONS = ['.caf', '.wav', '.aiff', '.aif', '.m4a', '.mp3', '.aac', '.ogg'];

function openSoundDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB indisponível neste navegador.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Erro ao abrir armazenamento de áudio.'));
  });
}

export async function saveCustomAudioBlob(id: string, blob: Blob): Promise<void> {
  const db = await openSoundDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put({ id, blob });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Erro ao salvar áudio.'));
  });
}

export async function getCustomAudioBlob(id: string): Promise<Blob | null> {
  try {
    const db = await openSoundDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => resolve(req.result?.blob ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function deleteCustomAudioBlob(id: string): Promise<void> {
  try {
    const db = await openSoundDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore cleanup errors
  }
}

function measureAudioDuration(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const audio = new Audio();
    audio.preload = 'metadata';
    audio.onloadedmetadata = () => {
      const dur = Number.isFinite(audio.duration) ? audio.duration : 0;
      URL.revokeObjectURL(url);
      resolve(dur);
    };
    audio.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Não foi possível decodificar este arquivo de áudio.'));
    };
    audio.src = url;
  });
}

export interface ImportedAudioValidationResult {
  meta?: CustomSoundMeta;
  error?: string;
}

export async function importAndValidateCustomSound(
  file: File
): Promise<ImportedAudioValidationResult> {
  const lowerName = file.name.toLowerCase();
  const hasValidExt = ACCEPTED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  const isAudioMime = file.type.startsWith('audio/') || hasValidExt;

  if (!isAudioMime) {
    return {
      error:
        'Formato não suportado. Escolha um arquivo de áudio (.wav, .aiff, .caf, .m4a ou .mp3).',
    };
  }

  if (file.size > MAX_CUSTOM_AUDIO_BYTES) {
    return {
      error: 'O arquivo ultrapassa o limite de 5 MB para sons de notificação.',
    };
  }

  let durationSec = 0;
  try {
    durationSec = await measureAudioDuration(file);
  } catch {
    // .caf files on non-Safari browsers might not decode via HTMLAudioElement;
    // still allow storing if extension is .caf with a fallback duration estimate
    if (!lowerName.endsWith('.caf')) {
      return {
        error: 'Não foi possível ler este áudio. Tente importar um arquivo .wav, .m4a ou .mp3.',
      };
    }
    durationSec = 3;
  }

  if (durationSec > MAX_IOS_NOTIFICATION_DURATION_SEC) {
    return {
      error: `Este áudio tem ${Math.ceil(
        durationSec
      )}s. O limite da Apple para sons de notificações locais no iOS é de até 30 segundos.`,
    };
  }

  const id = `custom-sound-${Date.now()}`;
  const cleanLabel = file.name.replace(/\.[^/.]+$/, '').slice(0, 40) || 'Som personalizado';
  const iosNativeFormat = IOS_NATIVE_EXTENSIONS.some((ext) => lowerName.endsWith(ext));

  await saveCustomAudioBlob(id, file);

  const meta: CustomSoundMeta = {
    id,
    name: cleanLabel,
    fileName: file.name,
    mimeType: file.type || 'audio/mpeg',
    durationSec: Math.max(1, Math.round(durationSec * 10) / 10),
    sizeBytes: file.size,
    iosNativeFormat,
    createdAt: new Date().toISOString(),
  };

  return { meta };
}
