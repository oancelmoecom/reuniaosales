import type { Meeting } from '../types';
import { formatBRL } from './financeUtils';
import { addDays, parseDateParts } from './dateUtils';

function escapeICS(text: string): string {
  return (text || '')
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function unescapeICS(text: string): string {
  return (text || '')
    .replace(/\\n/gi, '\n')
    .replace(/\\,/g, ',')
    .replace(/\\;/g, ';')
    .replace(/\\\\/g, '\\');
}

function toICSLocalDateTime(dateStr: string, timeStr: string): string {
  const [y, m, d] = dateStr.split('-');
  const [hh, mm] = timeStr.split(':');
  return `${y}${m}${d}T${hh}${mm}00`;
}

function toICSStamp(date: Date = new Date()): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

/**
 * Generates an RFC 5545 VCALENDAR string compatible with Google Calendar, Apple Calendar (iPhone),
 * Android Calendar, and Outlook, using America/Sao_Paulo timezone.
 */
export function generateICS(meetings: Meeting[], calendarName = 'Reunião de Sales'): string {
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Reunião de Sales//Agenda Comercial//PT-BR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeICS(calendarName)}`,
    'X-WR-TIMEZONE:America/Sao_Paulo',
    'BEGIN:VTIMEZONE',
    'TZID:America/Sao_Paulo',
    'BEGIN:STANDARD',
    'DTSTART:19700101T000000',
    'TZOFFSETFROM:-0300',
    'TZOFFSETTO:-0300',
    'TZNAME:BRT',
    'END:STANDARD',
    'END:VTIMEZONE',
  ];

  const stamp = toICSStamp();

  for (const m of meetings) {
    if (m.status === 'cancelada') continue;
    const uid = m.externalUid || `${m.id}@salescontrol.local`;
    const summary = `${m.clientName} — ${m.product || 'Reunião Comercial'}`;
    const descParts = [
      `Cliente: ${m.clientName}`,
      m.clientPhone ? `Telefone/WhatsApp: ${m.clientPhone}` : '',
      m.product ? `Produto/Serviço: ${m.product}` : '',
      `Valor previsto: ${formatBRL(m.expectedValue)}`,
      m.actualValue !== undefined ? `Valor realizado: ${formatBRL(m.actualValue)}` : '',
      m.notes ? `Observações: ${m.notes}` : '',
    ].filter(Boolean);

    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${uid}`);
    lines.push(`DTSTAMP:${stamp}`);
    lines.push(`DTSTART;TZID=America/Sao_Paulo:${toICSLocalDateTime(m.date, m.startTime)}`);
    lines.push(`DTEND;TZID=America/Sao_Paulo:${toICSLocalDateTime(m.date, m.endTime)}`);
    lines.push(`SUMMARY:${escapeICS(summary)}`);
    lines.push(`DESCRIPTION:${escapeICS(descParts.join('\n'))}`);
    lines.push(`STATUS:${m.status === 'confirmada' || m.status === 'realizada' ? 'CONFIRMED' : 'TENTATIVE'}`);
    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export interface ParsedICSEvent {
  uid: string;
  summary: string;
  description: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  endTime: string; // HH:MM
}

/**
 * Unfolds RFC 5545 folded lines and parses VEVENT blocks safely.
 */
export function parseICS(icsContent: string): ParsedICSEvent[] {
  if (!icsContent || typeof icsContent !== 'string') return [];

  // Unfold continuation lines (CRLF or LF followed by space/tab)
  const unfolded = icsContent.replace(/\r?\n[ \t]/g, '');
  const lines = unfolded.split(/\r?\n/);

  const events: ParsedICSEvent[] = [];
  let inEvent = false;
  let current: Partial<ParsedICSEvent> = {};

  const parseDT = (raw: string): { date: string; time: string } | null => {
    const clean = raw.trim();
    // YYYYMMDDTHHMMSS(Z?)
    const dtMatch = clean.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})/);
    if (dtMatch) {
      const [, y, m, d, hh, mm] = dtMatch;
      if (clean.endsWith('Z')) {
        // Convert UTC to America/Sao_Paulo (-03:00)
        const utcDate = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d), Number(hh), Number(mm)));
        const brDateStr = new Intl.DateTimeFormat('en-CA', {
          timeZone: 'America/Sao_Paulo',
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
        }).format(utcDate);
        const brTimeParts = new Intl.DateTimeFormat('pt-BR', {
          timeZone: 'America/Sao_Paulo',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        }).formatToParts(utcDate);
        const brH = brTimeParts.find((p) => p.type === 'hour')?.value ?? '09';
        const brM = brTimeParts.find((p) => p.type === 'minute')?.value ?? '00';
        return { date: brDateStr, time: `${brH === '24' ? '00' : brH}:${brM}` };
      }
      return { date: `${y}-${m}-${d}`, time: `${hh}:${mm}` };
    }
    // All-day YYYYMMDD
    const dMatch = clean.match(/^(\d{4})(\d{2})(\d{2})$/);
    if (dMatch) {
      const [, y, m, d] = dMatch;
      return { date: `${y}-${m}-${d}`, time: '09:00' };
    }
    return null;
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed === 'BEGIN:VEVENT') {
      inEvent = true;
      current = {};
      continue;
    }
    if (trimmed === 'END:VEVENT') {
      if (inEvent && current.date && current.startTime) {
        events.push({
          uid: current.uid || `${current.date}-${current.startTime}-${current.summary || 'evento'}`,
          summary: current.summary || 'Compromisso importado',
          description: current.description || '',
          date: current.date,
          startTime: current.startTime,
          endTime: current.endTime || addOneHour(current.startTime),
        });
      }
      inEvent = false;
      current = {};
      continue;
    }
    if (!inEvent) continue;

    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) continue;
    const keyPart = line.slice(0, colonIdx).toUpperCase();
    const valuePart = line.slice(colonIdx + 1);
    const baseKey = keyPart.split(';')[0];

    if (baseKey === 'UID') {
      current.uid = valuePart.trim();
    } else if (baseKey === 'SUMMARY') {
      current.summary = unescapeICS(valuePart.trim());
    } else if (baseKey === 'DESCRIPTION') {
      current.description = unescapeICS(valuePart.trim());
    } else if (baseKey === 'DTSTART') {
      const parsed = parseDT(valuePart);
      if (parsed) {
        current.date = parsed.date;
        current.startTime = parsed.time;
      }
    } else if (baseKey === 'DTEND') {
      const parsed = parseDT(valuePart);
      if (parsed) {
        current.endTime = parsed.time;
      }
    }
  }

  return events;
}

function addOneHour(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number);
  const nextH = Math.min(23, h + 1);
  return `${String(nextH).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * Triggers a browser file download for an .ics calendar file.
 */
export function downloadICS(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.ics') ? filename : `${filename}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Builds a Google Calendar web quick-add URL (works without OAuth).
 */
export function buildGoogleCalendarTemplateUrl(meeting: Meeting): string {
  const { year, month, day } = parseDateParts(meeting.date);
  const [sh, sm] = meeting.startTime.split(':').map(Number);
  const [eh, em] = meeting.endTime.split(':').map(Number);
  const startDt = `${String(year).padStart(4, '0')}${String(month).padStart(2, '0')}${String(day).padStart(2, '0')}T${String(sh).padStart(2, '0')}${String(sm).padStart(2, '0')}00`;
  const endDateStr = eh < sh || (eh === sh && em <= sm) ? addDays(meeting.date, 1) : meeting.date;
  const endParts = parseDateParts(endDateStr);
  const endDt = `${String(endParts.year).padStart(4, '0')}${String(endParts.month).padStart(2, '0')}${String(endParts.day).padStart(2, '0')}T${String(eh).padStart(2, '0')}${String(em).padStart(2, '0')}00`;

  const title = `${meeting.clientName} — ${meeting.product || 'Reunião Comercial'}`;
  const details = [
    `Cliente: ${meeting.clientName}`,
    meeting.clientPhone ? `WhatsApp: ${meeting.clientPhone}` : '',
    `Valor previsto: ${formatBRL(meeting.expectedValue)}`,
    meeting.notes ? `Observações: ${meeting.notes}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: `${startDt}/${endDt}`,
    ctz: 'America/Sao_Paulo',
    details,
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
