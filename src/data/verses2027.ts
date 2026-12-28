import { DailyVerse } from '../types';
import { VERSES_PART_1 } from './versesPart1';
import { VERSES_PART_2 } from './versesPart2';

export const BIBLE_TRANSLATION = 'NVI';
export const BIBLE_TRANSLATION_FULL = 'Nova Versão Internacional (NVI)';
export const BIBLE_COPYRIGHT_NOTICE =
  'Texto bíblico utilizado exclusivamente da Nova Versão Internacional (NVI®), direitos autorais de Biblica, Inc.®';

const RAW_VERSES: [string, string, string][] = [...VERSES_PART_1, ...VERSES_PART_2];

function dayOfYearToDate2027(dayOfYear: number): string {
  // 2027 is not a leap year (365 days)
  const d = new Date(Date.UTC(2027, 0, dayOfYear));
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const VERSES_2027: DailyVerse[] = Array.from({ length: 365 }, (_, index) => {
  const dayOfYear = index + 1;
  const [reference, text, reflection] = RAW_VERSES[index % RAW_VERSES.length];
  return {
    dayOfYear,
    date2027: dayOfYearToDate2027(dayOfYear),
    reference,
    text,
    translation: BIBLE_TRANSLATION,
    reflection,
  };
});

/**
 * Returns the day of year (1..365) mapped to 2027.
 */
export function getCurrent2027DayOfYear(date: Date = new Date()): number {
  const month = date.getMonth();
  const day = date.getDate();
  const clampedDay = month === 1 && day === 29 ? 28 : day;
  const start = Date.UTC(2027, 0, 1);
  const current = Date.UTC(2027, month, clampedDay);
  const diffDays = Math.floor((current - start) / (1000 * 60 * 60 * 24)) + 1;
  return Math.max(1, Math.min(365, diffDays));
}

export function getVerseByDayOfYear(dayOfYear: number): DailyVerse {
  const safe = Math.max(1, Math.min(365, dayOfYear));
  return VERSES_2027[safe - 1];
}

export function getVerseByDate2027(isoDate: string): DailyVerse {
  const found = VERSES_2027.find((v) => v.date2027 === isoDate);
  if (found) return found;
  return VERSES_2027[0];
}

export function getToday2027ISO(date: Date = new Date()): string {
  const dayOfYear = getCurrent2027DayOfYear(date);
  return dayOfYearToDate2027(dayOfYear);
}
