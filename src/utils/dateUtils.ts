import type { DateRange, Meeting, PeriodPreset } from '../types';

export const BRAZIL_TZ = 'America/Sao_Paulo';

export const MONTH_NAMES_PT = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
] as const;

export const MONTH_SHORT_PT = [
  'Jan',
  'Fev',
  'Mar',
  'Abr',
  'Mai',
  'Jun',
  'Jul',
  'Ago',
  'Set',
  'Out',
  'Nov',
  'Dez',
] as const;

export const WEEKDAY_NAMES_PT = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
] as const;

export const WEEKDAY_SHORT_PT = [
  'Dom',
  'Seg',
  'Ter',
  'Qua',
  'Qui',
  'Sex',
  'Sáb',
] as const;

/**
 * Returns today's date string (YYYY-MM-DD) in America/Sao_Paulo timezone.
 */
export function getTodayBR(referenceDate: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: BRAZIL_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(referenceDate);

  const year = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  const day = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${year}-${month}-${day}`;
}

/**
 * Returns true if the given Gregorian year is a leap year.
 */
export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * Exact number of days in a month (1-indexed: month = 1..12).
 */
export function getDaysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/**
 * Exact weekday index (0 = Domingo, 1 = Segunda, ..., 6 = Sábado)
 * computed purely in UTC from calendar components so timezone offsets never shift dates.
 */
export function getWeekdayIndex(dateStr: string): number {
  const { year, month, day } = parseDateParts(dateStr);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

export function getWeekdayName(dateStr: string): string {
  return WEEKDAY_NAMES_PT[getWeekdayIndex(dateStr)];
}

export function parseDateParts(dateStr: string): { year: number; month: number; day: number } {
  const [y, m, d] = dateStr.split('-').map(Number);
  return { year: y, month: m, day: d };
}

export function formatDateISO(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/**
 * Formats YYYY-MM-DD to dd/MM/yyyy.
 */
export function formatDateBR(dateStr: string): string {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr || '';
  const [y, m, d] = dateStr.split('-');
  return `${d}/${m}/${y}`;
}

/**
 * Formats YYYY-MM-DD to "20 de dezembro de 2026 (Domingo)".
 */
export function formatDateLongBR(dateStr: string): string {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr || '';
  const { year, month, day } = parseDateParts(dateStr);
  const weekday = getWeekdayName(dateStr);
  return `${day} de ${MONTH_NAMES_PT[month - 1].toLowerCase()} de ${year} (${weekday})`;
}

/**
 * Adds (or subtracts) whole days from a YYYY-MM-DD string safely in UTC.
 */
export function addDays(dateStr: string, days: number): string {
  const { year, month, day } = parseDateParts(dateStr);
  const dt = new Date(Date.UTC(year, month - 1, day + days));
  return formatDateISO(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

/**
 * Generates an array of YYYY-MM-DD strings from start to end inclusive.
 */
export function enumerateDays(start: string, end: string): string[] {
  const result: string[] = [];
  let cursor = start;
  let safety = 0;
  while (cursor <= end && safety < 2000) {
    result.push(cursor);
    cursor = addDays(cursor, 1);
    safety += 1;
  }
  return result;
}

export interface CalendarGridCell {
  date: string;
  day: number;
  month: number;
  year: number;
  isCurrentMonth: boolean;
  weekdayIndex: number; // 0 = Dom .. 6 = Sáb
}

/**
 * Generates the exact calendar grid (rows of 7 days, Sunday–Saturday) for a given year & month (1..12).
 */
export function buildMonthGrid(year: number, month: number): CalendarGridCell[] {
  const daysInMonth = getDaysInMonth(year, month);
  const firstDayStr = formatDateISO(year, month, 1);
  const firstWeekday = getWeekdayIndex(firstDayStr); // 0..6

  const cells: CalendarGridCell[] = [];

  // Leading days from previous month
  for (let i = firstWeekday - 1; i >= 0; i--) {
    const prevDate = addDays(firstDayStr, -(i + 1));
    const parts = parseDateParts(prevDate);
    cells.push({
      date: prevDate,
      day: parts.day,
      month: parts.month,
      year: parts.year,
      isCurrentMonth: false,
      weekdayIndex: getWeekdayIndex(prevDate),
    });
  }

  // Current month days
  for (let day = 1; day <= daysInMonth; day++) {
    const date = formatDateISO(year, month, day);
    cells.push({
      date,
      day,
      month,
      year,
      isCurrentMonth: true,
      weekdayIndex: getWeekdayIndex(date),
    });
  }

  // Trailing days from next month to complete the final week (always multiple of 7)
  const remainder = cells.length % 7;
  if (remainder !== 0) {
    const needed = 7 - remainder;
    const lastDayStr = formatDateISO(year, month, daysInMonth);
    for (let i = 1; i <= needed; i++) {
      const nextDate = addDays(lastDayStr, i);
      const parts = parseDateParts(nextDate);
      cells.push({
        date: nextDate,
        day: parts.day,
        month: parts.month,
        year: parts.year,
        isCurrentMonth: false,
        weekdayIndex: getWeekdayIndex(nextDate),
      });
    }
  }

  return cells;
}

/**
 * Returns the Sunday–Saturday week containing the given date string.
 */
export function buildWeekDays(dateStr: string): string[] {
  const weekday = getWeekdayIndex(dateStr); // 0 = Domingo
  const sunday = addDays(dateStr, -weekday);
  return Array.from({ length: 7 }, (_, i) => addDays(sunday, i));
}

/**
 * Resolves a PeriodPreset into an exact inclusive YYYY-MM-DD DateRange.
 */
export function getDateRangeForPreset(
  preset: PeriodPreset,
  todayStr: string = getTodayBR(),
  customRange?: DateRange
): DateRange {
  const { year, month } = parseDateParts(todayStr);

  switch (preset) {
    case 'hoje':
      return { start: todayStr, end: todayStr };
    case 'semana': {
      const week = buildWeekDays(todayStr);
      return { start: week[0], end: week[6] };
    }
    case 'mes': {
      const lastDay = getDaysInMonth(year, month);
      return {
        start: formatDateISO(year, month, 1),
        end: formatDateISO(year, month, lastDay),
      };
    }
    case 'ano':
      return {
        start: formatDateISO(year, 1, 1),
        end: formatDateISO(year, 12, 31),
      };
    case 'personalizado':
      if (customRange && customRange.start && customRange.end) {
        return customRange.start <= customRange.end
          ? customRange
          : { start: customRange.end, end: customRange.start };
      }
      return {
        start: formatDateISO(year, month, 1),
        end: formatDateISO(year, month, getDaysInMonth(year, month)),
      };
  }
}

export function isDateInRange(dateStr: string, range: DateRange): boolean {
  return dateStr >= range.start && dateStr <= range.end;
}

/**
 * Parses HH:MM into minutes since midnight. Returns NaN on invalid input.
 */
export function timeToMinutes(time: string): number {
  if (!/^\d{2}:\d{2}$/.test(time)) return NaN;
  const [h, m] = time.split(':').map(Number);
  if (h < 0 || h > 23 || m < 0 || m > 59) return NaN;
  return h * 60 + m;
}

export function minutesToTime(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, totalMinutes));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * Detects time slot conflicts among active meetings on the same date.
 * Cancelled and no-show meetings do NOT block slots.
 * Back-to-back meetings (e.g. 14:00-15:00 and 15:00-16:00) are ALLOWED.
 */
export function detectMeetingConflict(
  candidate: { id?: string; date: string; startTime: string; endTime: string },
  existingMeetings: Meeting[]
): Meeting | null {
  const startA = timeToMinutes(candidate.startTime);
  const endA = timeToMinutes(candidate.endTime);
  if (Number.isNaN(startA) || Number.isNaN(endA) || endA <= startA) {
    return null;
  }

  for (const m of existingMeetings) {
    if (candidate.id && m.id === candidate.id) continue;
    if (m.date !== candidate.date) continue;
    if (m.status === 'cancelada' || m.status === 'nao_compareceu') continue;

    const startB = timeToMinutes(m.startTime);
    const endB = timeToMinutes(m.endTime);
    if (Number.isNaN(startB) || Number.isNaN(endB)) continue;

    // Overlap iff startA < endB && endA > startB
    if (startA < endB && endA > startB) {
      return m;
    }
  }

  return null;
}
