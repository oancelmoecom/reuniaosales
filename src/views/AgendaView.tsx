import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Plus,
  Upload,
  XCircle,
} from 'lucide-react';
import {
  AVAILABLE_YEARS,
  MEETING_STATUS_LABELS,
  type CalendarViewMode,
  type Meeting,
} from '../types';
import {
  MONTH_NAMES_PT,
  MONTH_SHORT_PT,
  WEEKDAY_SHORT_PT,
  addDays,
  buildMonthGrid,
  buildWeekDays,
  formatDateBR,
  formatDateISO,
  formatDateLongBR,
  getTodayBR,
  isLeapYear,
  parseDateParts,
} from '../utils/dateUtils';
import { formatBRL } from '../utils/financeUtils';
import { downloadICS, generateICS, parseICS, type ParsedICSEvent } from '../utils/icsUtils';

interface AgendaViewProps {
  meetings: Meeting[];
  onNewMeeting: (date: string, startTime?: string) => void;
  onEditMeeting: (meeting: Meeting) => void;
  onOpenSaleOutcome: (meeting: Meeting) => void;
  onQuickCancelMeeting: (meeting: Meeting) => void;
  onImportICS: (events: ParsedICSEvent[]) => { added: number; skipped: number };
  onNotify: (text: string, tone?: 'success' | 'error' | 'info') => void;
}

const HOUR_SLOTS = Array.from({ length: 15 }, (_, i) => `${String(i + 7).padStart(2, '0')}:00`);

export function AgendaView({
  meetings,
  onNewMeeting,
  onEditMeeting,
  onOpenSaleOutcome,
  onQuickCancelMeeting,
  onImportICS,
  onNotify,
}: AgendaViewProps) {
  const today = getTodayBR();
  const initialParts = parseDateParts(today);
  const clampedInitialYear =
    initialParts.year >= 2026 && initialParts.year <= 2030 ? initialParts.year : 2026;

  const [selectedYear, setSelectedYear] = useState<number>(clampedInitialYear);
  const [selectedMonth, setSelectedMonth] = useState<number>(initialParts.month);
  const [selectedDate, setSelectedDate] = useState<string>(today);
  const [viewMode, setViewMode] = useState<CalendarViewMode>('mes');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const meetingsByDate = useMemo(() => {
    const map = new Map<string, Meeting[]>();
    for (const m of meetings) {
      const list = map.get(m.date) || [];
      list.push(m);
      map.set(m.date, list);
    }
    for (const [k, list] of map.entries()) {
      list.sort((a, b) => a.startTime.localeCompare(b.startTime));
      map.set(k, list);
    }
    return map;
  }, [meetings]);

  const monthCounts = useMemo(() => {
    const counts = Array(12).fill(0);
    for (const m of meetings) {
      if (m.status === 'cancelada') continue;
      const p = parseDateParts(m.date);
      if (p.year === selectedYear && p.month >= 1 && p.month <= 12) {
        counts[p.month - 1] += 1;
      }
    }
    return counts;
  }, [meetings, selectedYear]);

  const monthGrid = useMemo(
    () => buildMonthGrid(selectedYear, selectedMonth),
    [selectedYear, selectedMonth]
  );

  const weekDays = useMemo(() => buildWeekDays(selectedDate), [selectedDate]);

  const dayMeetings = useMemo(
    () => meetingsByDate.get(selectedDate) || [],
    [meetingsByDate, selectedDate]
  );

  const handleSelectYear = (year: number) => {
    setSelectedYear(year);
    setSelectedDate(formatDateISO(year, selectedMonth, 1));
  };

  const handleSelectMonth = (month: number) => {
    setSelectedMonth(month);
    setSelectedDate(formatDateISO(selectedYear, month, 1));
  };

  const handleStep = (direction: -1 | 1) => {
    if (viewMode === 'mes') {
      let nextM = selectedMonth + direction;
      let nextY = selectedYear;
      if (nextM < 1) {
        nextM = 12;
        nextY = Math.max(2026, selectedYear - 1);
      } else if (nextM > 12) {
        nextM = 1;
        nextY = Math.min(2030, selectedYear + 1);
      }
      setSelectedYear(nextY);
      setSelectedMonth(nextM);
      setSelectedDate(formatDateISO(nextY, nextM, 1));
    } else if (viewMode === 'semana') {
      const next = addDays(selectedDate, direction * 7);
      const p = parseDateParts(next);
      if (p.year >= 2026 && p.year <= 2030) {
        setSelectedDate(next);
        setSelectedYear(p.year);
        setSelectedMonth(p.month);
      }
    } else {
      const next = addDays(selectedDate, direction);
      const p = parseDateParts(next);
      if (p.year >= 2026 && p.year <= 2030) {
        setSelectedDate(next);
        setSelectedYear(p.year);
        setSelectedMonth(p.month);
      }
    }
  };

  const handleJumpToday = () => {
    const p = parseDateParts(today);
    const yr = p.year >= 2026 && p.year <= 2030 ? p.year : 2026;
    setSelectedYear(yr);
    setSelectedMonth(p.month);
    setSelectedDate(today);
  };

  const handleExportMonthICS = () => {
    const monthMeetings = meetings.filter((m) => {
      const p = parseDateParts(m.date);
      return p.year === selectedYear && p.month === selectedMonth && m.status !== 'cancelada';
    });
    if (monthMeetings.length === 0) {
      onNotify('Nenhuma reunião ativa neste mês para exportar.', 'info');
      return;
    }
    const content = generateICS(
      monthMeetings,
      `Reunião de Sales ${MONTH_NAMES_PT[selectedMonth - 1]} ${selectedYear}`
    );
    downloadICS(`reuniao-de-sales-${selectedYear}-${String(selectedMonth).padStart(2, '0')}.ics`, content);
    onNotify(`${monthMeetings.length} reunião(ões) exportada(s) em .ICS.`, 'success');
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseICS(text);
      if (parsed.length === 0) {
        onNotify('Nenhum evento válido encontrado neste arquivo .ICS.', 'error');
        return;
      }
      const { added, skipped } = onImportICS(parsed);
      onNotify(
        `Importação concluída: ${added} adicionado(s)${skipped > 0 ? `, ${skipped} duplicado(s) ignorado(s)` : ''}.`,
        'success'
      );
    } catch {
      onNotify('Erro ao ler o arquivo .ICS.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const statusColorClass = (m: Meeting) => {
    if (m.status === 'cancelada') return 'text-[#71717A] line-through';
    if (m.saleOutcome === 'realizada' || m.saleOutcome === 'realizada_diferente') {
      return 'text-[#2FF383]';
    }
    if (m.saleOutcome === 'nao_realizada' || m.status === 'nao_compareceu') {
      return 'text-[#FF5F6E]';
    }
    return 'text-[#F4D88D]';
  };

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-[0.14em] text-[#F0CF7E]">
            Calendário Comercial · 2026–2030
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-white">
            Agenda
          </h1>
          <p className="mt-1 text-xs text-[#8E8E99]">
            {MONTH_NAMES_PT[selectedMonth - 1]} de {selectedYear}
            {isLeapYear(selectedYear) ? ' · Ano bissexto' : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".ics,text/calendar"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="btn-glow-glass flex items-center gap-1.5 px-4 py-2 text-xs font-semibold whitespace-nowrap"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Importar .ICS</span>
          </button>
          <button
            type="button"
            onClick={handleExportMonthICS}
            className="btn-glow-glass flex items-center gap-1.5 px-4 py-2 text-xs font-semibold whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Exportar mês</span>
          </button>
          <button
            type="button"
            onClick={() => onNewMeeting(selectedDate)}
            className="btn-glow-gold flex items-center gap-1.5 px-5 py-2 text-xs font-bold whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Nova reunião</span>
          </button>
        </div>
      </div>

      {/* Year Selector + View Mode */}
      <div className="card-tech flex flex-col gap-3 p-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {AVAILABLE_YEARS.map((yr) => (
            <button
              key={yr}
              type="button"
              onClick={() => handleSelectYear(yr)}
              className={`rounded-full px-4 py-1.5 font-mono text-xs font-bold transition-all tabular-nums ${
                selectedYear === yr ? 'btn-glow-gold' : 'btn-glow-glass'
              }`}
            >
              {yr}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleStep(-1)}
              aria-label="Período anterior"
              className="btn-glow-glass flex h-8 w-8 items-center justify-center"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleJumpToday}
              className="btn-glow-glass px-3.5 py-1.5 text-xs font-semibold"
            >
              Hoje
            </button>
            <button
              type="button"
              onClick={() => handleStep(1)}
              aria-label="Próximo período"
              className="btn-glow-glass flex h-8 w-8 items-center justify-center"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center gap-1 rounded-full border border-white/10 bg-[#060608] p-1">
            {(
              [
                { id: 'mes', label: 'Mensal' },
                { id: 'semana', label: 'Semanal' },
                { id: 'dia', label: 'Diário' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setViewMode(opt.id)}
                className={`rounded-full px-3.5 py-1 text-xs font-semibold transition-all whitespace-nowrap ${
                  viewMode === opt.id ? 'bg-[#C8A45D]/20 text-[#F4D88D]' : 'text-[#8E8E99] hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Month Pills */}
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-12">
        {MONTH_SHORT_PT.map((label, idx) => {
          const mNum = idx + 1;
          const active = selectedMonth === mNum;
          const count = monthCounts[idx];
          return (
            <button
              key={label}
              type="button"
              onClick={() => handleSelectMonth(mNum)}
              className={`flex items-center justify-between rounded-full border px-3 py-2 text-xs font-semibold transition-all ${
                active
                  ? 'border-[#F0CF7E]/70 bg-[#C8A45D]/18 text-[#FFF0BF] shadow-[0_0_16px_rgba(200,164,93,0.22)]'
                  : 'border-white/8 bg-[#0c0c10]/80 text-[#A1A1AA] hover:border-white/25 hover:text-white'
              }`}
            >
              <span>{label}</span>
              {count > 0 && (
                <span className="font-mono text-[10px] text-[#2FF383] tabular-nums">{count}</span>
              )}
            </button>
          );
        })}
      </div>

      {/* MENSAL */}
      {viewMode === 'mes' && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-4">
          <div className="card-tech overflow-hidden xl:col-span-3">
            <div className="grid grid-cols-7 border-b border-white/10 bg-white/[0.02]">
              {WEEKDAY_SHORT_PT.map((w) => (
                <div
                  key={w}
                  className="py-3 text-center text-[11px] font-semibold text-[#8E8E99]"
                >
                  {w}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 divide-x divide-y divide-white/[0.06]">
              {monthGrid.map((cell) => {
                const items = meetingsByDate.get(cell.date) || [];
                const isSelected = cell.date === selectedDate;
                const isToday = cell.date === today;
                return (
                  <button
                    key={cell.date}
                    type="button"
                    onClick={() => {
                      setSelectedDate(cell.date);
                      if (items.length === 0 && cell.isCurrentMonth) {
                        onNewMeeting(cell.date);
                      }
                    }}
                    className={`flex min-h-[82px] flex-col items-start p-1.5 text-left transition-all sm:min-h-[104px] sm:p-2 ${
                      !cell.isCurrentMonth ? 'bg-black/30 opacity-35' : 'hover:bg-white/[0.04]'
                    } ${isSelected ? 'ring-1 ring-inset ring-[#F0CF7E]/80 bg-[#C8A45D]/[0.06]' : ''}`}
                    aria-label={`${cell.day} de ${MONTH_NAMES_PT[cell.month - 1]} de ${cell.year}, ${WEEKDAY_SHORT_PT[cell.weekdayIndex]}${items.length > 0 ? `, ${items.length} reunião(ões)` : ''}`}
                  >
                    <div className="flex w-full items-center justify-between">
                      <span
                        className={`inline-flex h-7 w-7 items-center justify-center rounded-full font-mono text-xs tabular-nums ${
                          isToday
                            ? 'bg-gradient-to-br from-[#F4D88D] to-[#C8A45D] font-bold text-[#080808] shadow-[0_0_14px_rgba(244,216,141,0.5)]'
                            : cell.isCurrentMonth
                            ? 'text-white'
                            : 'text-[#52525B]'
                        }`}
                      >
                        {cell.day}
                      </span>
                      {items.length > 0 && (
                        <span className="hidden rounded-full bg-[#C8A45D]/18 px-1.5 font-mono text-[10px] text-[#F4D88D] tabular-nums sm:inline">
                          {items.length}
                        </span>
                      )}
                    </div>

                    <div className="mt-1.5 w-full space-y-1">
                      {items.slice(0, 2).map((m) => (
                        <div
                          key={m.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedDate(cell.date);
                            onEditMeeting(m);
                          }}
                          className="truncate rounded-full bg-white/[0.07] px-2 py-0.5 text-[10px] leading-tight hover:bg-white/[0.14] sm:text-[11px]"
                        >
                          <span className={`font-mono ${statusColorClass(m)}`}>{m.startTime}</span>{' '}
                          <span className="text-[#E4E4E7]">{m.clientName}</span>
                        </div>
                      ))}
                      {items.length > 2 && (
                        <p className="px-1.5 text-[10px] text-[#8E8E99]">
                          +{items.length - 2} mais
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Day Inspector */}
          <aside className="card-tech flex flex-col p-5">
            <div className="border-b border-white/10 pb-3.5">
              <p className="text-[11px] font-semibold tracking-wider text-[#F0CF7E]">
                Dia selecionado
              </p>
              <h2 className="mt-1 text-sm font-bold text-white">
                {formatDateLongBR(selectedDate)}
              </h2>
            </div>

            <div className="mt-4 flex-1 space-y-3 overflow-y-auto">
              {dayMeetings.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#8E8E99]">
                  Nenhuma reunião neste dia.
                </p>
              ) : (
                dayMeetings.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-2xl border border-white/10 bg-white/[0.03] p-3.5 transition-all hover:border-[#E2BD6B]/45"
                  >
                    <button
                      type="button"
                      onClick={() => onEditMeeting(m)}
                      className="w-full text-left"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-mono font-semibold text-[#F4D88D] tabular-nums">
                          às {m.startTime}
                        </span>
                        <span className={`text-[11px] font-semibold ${statusColorClass(m)}`}>
                          {MEETING_STATUS_LABELS[m.status]}
                        </span>
                      </div>
                      <p className="mt-1 text-sm font-semibold text-white">{m.clientName}</p>
                      <div className="mt-1 flex items-center justify-between text-xs">
                        <span className="truncate text-[#8E8E99]">{m.product || 'Reunião'}</span>
                        <span className="font-mono font-semibold text-white tabular-nums">
                          {formatBRL(
                            m.saleOutcome === 'realizada' || m.saleOutcome === 'realizada_diferente'
                              ? m.actualValue ?? 0
                              : m.expectedValue
                          )}
                        </span>
                      </div>
                    </button>

                    <div className="mt-3 flex items-center gap-1.5 border-t border-white/8 pt-2.5">
                      <button
                        type="button"
                        onClick={() => onOpenSaleOutcome(m)}
                        className="btn-glow-green flex flex-1 items-center justify-center gap-1 py-1.5 text-[11px] font-bold"
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        <span>Aprovar</span>
                      </button>
                      {m.status !== 'cancelada' && (
                        <button
                          type="button"
                          onClick={() => onQuickCancelMeeting(m)}
                          className="btn-glow-red flex flex-1 items-center justify-center gap-1 py-1.5 text-[11px] font-bold"
                        >
                          <XCircle className="h-3 w-3" />
                          <span>Cancelar</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            <button
              type="button"
              onClick={() => onNewMeeting(selectedDate)}
              className="btn-glow-gold mt-4 flex w-full items-center justify-center gap-1.5 py-2.5 text-xs font-bold"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Agendar neste dia</span>
            </button>
          </aside>
        </div>
      )}

      {/* SEMANAL */}
      {viewMode === 'semana' && (
        <div className="card-tech overflow-x-auto">
          <div className="grid min-w-[820px] grid-cols-7 divide-x divide-white/8">
            {weekDays.map((dayStr) => {
              const parts = parseDateParts(dayStr);
              const items = meetingsByDate.get(dayStr) || [];
              const isToday = dayStr === today;
              const isSelected = dayStr === selectedDate;
              return (
                <div
                  key={dayStr}
                  className={`flex min-h-[380px] flex-col ${isSelected ? 'bg-[#C8A45D]/[0.05]' : ''}`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedDate(dayStr)}
                    className="border-b border-white/8 p-3 text-center hover:bg-white/[0.04]"
                  >
                    <p className="text-[11px] text-[#8E8E99]">
                      {WEEKDAY_SHORT_PT[new Date(Date.UTC(parts.year, parts.month - 1, parts.day)).getUTCDay()]}
                    </p>
                    <p
                      className={`mx-auto mt-1 flex h-8 w-8 items-center justify-center rounded-full font-mono text-sm font-bold tabular-nums ${
                        isToday
                          ? 'bg-gradient-to-br from-[#F4D88D] to-[#C8A45D] text-[#080808] shadow-[0_0_16px_rgba(244,216,141,0.45)]'
                          : 'text-white'
                      }`}
                    >
                      {parts.day}
                    </p>
                    <p className="mt-0.5 text-[10px] text-[#71717A]">
                      {MONTH_SHORT_PT[parts.month - 1]}
                    </p>
                  </button>

                  <div className="flex-1 space-y-2 p-2">
                    {items.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => onEditMeeting(m)}
                        className="w-full rounded-2xl border border-white/10 bg-white/[0.03] p-2.5 text-left hover:border-[#E2BD6B]/55"
                      >
                        <p className={`font-mono text-[11px] font-semibold tabular-nums ${statusColorClass(m)}`}>
                          às {m.startTime}
                        </p>
                        <p className="mt-0.5 truncate text-xs font-semibold text-white">
                          {m.clientName}
                        </p>
                        <p className="mt-1 font-mono text-[11px] text-[#A1A1AA] tabular-nums">
                          {formatBRL(m.expectedValue)}
                        </p>
                      </button>
                    ))}
                  </div>

                  <div className="border-t border-white/8 p-2">
                    <button
                      type="button"
                      onClick={() => onNewMeeting(dayStr)}
                      className="btn-glow-glass flex w-full items-center justify-center gap-1 py-1.5 text-[11px]"
                    >
                      <Plus className="h-3 w-3" />
                      <span>Adicionar</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* DIÁRIO */}
      {viewMode === 'dia' && (
        <div className="card-tech overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-white/[0.02] px-6 py-4">
            <div>
              <h2 className="text-base font-bold text-white">
                {formatDateLongBR(selectedDate)}
              </h2>
              <p className="text-xs text-[#8E8E99] tabular-nums">
                {dayMeetings.length} reunião(ões) em {formatDateBR(selectedDate)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNewMeeting(selectedDate)}
              className="btn-glow-gold flex items-center gap-1.5 px-4 py-2 text-xs font-bold"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Nova reunião</span>
            </button>
          </div>

          <div className="divide-y divide-white/[0.06]">
            {HOUR_SLOTS.map((slot) => {
              const slotHour = slot.slice(0, 2);
              const matching = dayMeetings.filter((m) => m.startTime.startsWith(slotHour));
              return (
                <div key={slot} className="flex min-h-[60px] items-stretch">
                  <div className="w-20 shrink-0 border-r border-white/[0.06] bg-white/[0.02] px-3 py-4 text-right font-mono text-xs text-[#8E8E99] tabular-nums">
                    {slot}
                  </div>
                  <div className="flex flex-1 flex-wrap items-center gap-2 p-2.5">
                    {matching.length === 0 ? (
                      <button
                        type="button"
                        onClick={() => onNewMeeting(selectedDate, slot)}
                        className="h-full w-full rounded-full px-3 py-1.5 text-left text-xs text-[#52525B] transition-all hover:bg-white/[0.04] hover:text-[#F4D88D]"
                      >
                        + Agendar às {slot}
                      </button>
                    ) : (
                      matching.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => onEditMeeting(m)}
                          className="flex flex-1 min-w-[220px] items-center justify-between gap-4 rounded-2xl border border-white/12 bg-white/[0.04] px-4 py-2.5 text-left hover:border-[#F0CF7E]/60"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-white">{m.clientName}</p>
                            <p className="mt-0.5 text-xs text-[#A1A1AA] tabular-nums">
                              às {m.startTime} · {m.product || 'Reunião'} ·{' '}
                              <span className={statusColorClass(m)}>{MEETING_STATUS_LABELS[m.status]}</span>
                            </p>
                          </div>
                          <span className="shrink-0 font-mono text-sm font-bold text-white tabular-nums">
                            {formatBRL(
                              m.saleOutcome === 'realizada' || m.saleOutcome === 'realizada_diferente'
                                ? m.actualValue ?? 0
                                : m.expectedValue
                            )}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
