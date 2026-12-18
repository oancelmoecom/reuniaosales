import { useMemo, useState } from 'react';
import { FileDown, FileSpreadsheet, RotateCcw } from 'lucide-react';
import {
  AVAILABLE_YEARS,
  MEETING_STATUS_LABELS,
  SALE_OUTCOME_LABELS,
  type FinancialTransaction,
  type Meeting,
  type MeetingStatus,
  type SaleOutcome,
} from '../types';
import { MONTH_NAMES_PT, formatDateBR, parseDateParts } from '../utils/dateUtils';
import { formatBRL, parseBRLInput } from '../utils/financeUtils';
import {
  exportMeetingsReportExcel,
  exportMeetingsReportPDF,
} from '../utils/exportUtils';

interface ReportsViewProps {
  meetings: Meeting[];
  transactions: FinancialTransaction[];
  onNotify: (text: string, tone?: 'success' | 'error' | 'info') => void;
}

export function ReportsView({ meetings, transactions, onNotify }: ReportsViewProps) {
  const [clientFilter, setClientFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [monthFilter, setMonthFilter] = useState<string>('todos');
  const [yearFilter, setYearFilter] = useState<string>('todos');
  const [statusFilter, setStatusFilter] = useState<string>('todos');
  const [outcomeFilter, setOutcomeFilter] = useState<string>('todos');
  const [minValueStr, setMinValueStr] = useState('');
  const [maxValueStr, setMaxValueStr] = useState('');

  const filtered = useMemo(() => {
    const q = clientFilter.trim().toLowerCase();
    const minVal = minValueStr.trim() ? parseBRLInput(minValueStr) : null;
    const maxVal = maxValueStr.trim() ? parseBRLInput(maxValueStr) : null;

    return meetings
      .filter((m) => {
        if (q && !m.clientName.toLowerCase().includes(q)) return false;
        if (dateFilter && m.date !== dateFilter) return false;
        const p = parseDateParts(m.date);
        if (monthFilter !== 'todos' && String(p.month) !== monthFilter) return false;
        if (yearFilter !== 'todos' && String(p.year) !== yearFilter) return false;
        if (statusFilter !== 'todos' && m.status !== statusFilter) return false;
        if (outcomeFilter !== 'todos' && m.saleOutcome !== outcomeFilter) return false;

        const refVal =
          m.saleOutcome === 'realizada' || m.saleOutcome === 'realizada_diferente'
            ? m.actualValue ?? 0
            : m.expectedValue;
        if (minVal !== null && refVal < minVal) return false;
        if (maxVal !== null && refVal > maxVal) return false;
        return true;
      })
      .sort((a, b) => (b.date + b.startTime).localeCompare(a.date + a.startTime));
  }, [
    meetings,
    clientFilter,
    dateFilter,
    monthFilter,
    yearFilter,
    statusFilter,
    outcomeFilter,
    minValueStr,
    maxValueStr,
  ]);

  const totals = useMemo(() => {
    let expected = 0;
    let realized = 0;
    for (const m of filtered) {
      if (m.status !== 'cancelada') expected += m.expectedValue;
      if (m.saleOutcome === 'realizada' || m.saleOutcome === 'realizada_diferente') {
        realized += m.actualValue ?? 0;
      }
    }
    return { expected, realized, diff: realized - expected };
  }, [filtered]);

  const handleReset = () => {
    setClientFilter('');
    setDateFilter('');
    setMonthFilter('todos');
    setYearFilter('todos');
    setStatusFilter('todos');
    setOutcomeFilter('todos');
    setMinValueStr('');
    setMaxValueStr('');
  };

  const handleExportPDF = () => {
    if (filtered.length === 0) {
      onNotify('Não há registros filtrados para exportar.', 'info');
      return;
    }
    exportMeetingsReportPDF(filtered);
    onNotify('Relatório PDF gerado com sucesso.', 'success');
  };

  const handleExportExcel = () => {
    if (filtered.length === 0 && transactions.length === 0) {
      onNotify('Não há dados para exportar.', 'info');
      return;
    }
    exportMeetingsReportExcel(filtered, transactions);
    onNotify('Planilha Excel (.xlsx) gerada com sucesso.', 'success');
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#C8A45D]">Histórico &amp; Exportação</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white lg:text-3xl">
            Relatórios e Histórico
          </h1>
          <p className="mt-1 text-xs text-[#71717A] tabular-nums">
            {filtered.length} registro(s) encontrado(s) · Comparação completa de previsto vs. vendido
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportPDF}
            className="btn-glow-glass flex items-center gap-1.5 px-4 py-2 text-xs font-semibold whitespace-nowrap"
          >
            <FileDown className="h-3.5 w-3.5 text-[#FF5F6E]" />
            <span>Exportar PDF</span>
          </button>
          <button
            type="button"
            onClick={handleExportExcel}
            className="btn-glow-gold flex items-center gap-1.5 px-5 py-2 text-xs font-bold whitespace-nowrap"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            <span>Exportar Excel</span>
          </button>
        </div>
      </div>

      {/* Filters Panel */}
      <div className="card-tech space-y-3 p-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input
            type="text"
            aria-label="Filtrar por aluno"
            placeholder="Filtrar por aluno..."
            value={clientFilter}
            onChange={(e) => setClientFilter(e.target.value)}
            className="rounded-lg border border-[#262626] bg-[#0B0B0B] px-3 py-2 text-xs text-white placeholder-[#52525B] outline-none focus:border-[#C8A45D]"
          />
          <input
            type="date"
            aria-label="Filtrar por data exata"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="rounded-lg border border-[#262626] bg-[#0B0B0B] px-3 py-2 text-xs text-white outline-none focus:border-[#C8A45D]"
          />
          <select
            aria-label="Filtrar por mês"
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            className="rounded-lg border border-[#262626] bg-[#0B0B0B] px-3 py-2 text-xs text-white outline-none focus:border-[#C8A45D]"
          >
            <option value="todos">Todos os meses</option>
            {MONTH_NAMES_PT.map((m, i) => (
              <option key={m} value={String(i + 1)}>
                {m}
              </option>
            ))}
          </select>
          <select
            aria-label="Filtrar por ano"
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
            className="rounded-lg border border-[#262626] bg-[#0B0B0B] px-3 py-2 text-xs text-white outline-none focus:border-[#C8A45D]"
          >
            <option value="todos">Todos os anos</option>
            {AVAILABLE_YEARS.map((y) => (
              <option key={y} value={String(y)}>
                {y}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <select
            aria-label="Filtrar por status da reunião"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-[#262626] bg-[#0B0B0B] px-3 py-2 text-xs text-white outline-none focus:border-[#C8A45D]"
          >
            <option value="todos">Status: Todos</option>
            {(Object.keys(MEETING_STATUS_LABELS) as MeetingStatus[]).map((s) => (
              <option key={s} value={s}>
                {MEETING_STATUS_LABELS[s]}
              </option>
            ))}
          </select>
          <select
            aria-label="Filtrar por resultado da venda"
            value={outcomeFilter}
            onChange={(e) => setOutcomeFilter(e.target.value)}
            className="rounded-lg border border-[#262626] bg-[#0B0B0B] px-3 py-2 text-xs text-white outline-none focus:border-[#C8A45D]"
          >
            <option value="todos">Venda: Todos</option>
            {(Object.keys(SALE_OUTCOME_LABELS) as SaleOutcome[]).map((o) => (
              <option key={o} value={o}>
                {SALE_OUTCOME_LABELS[o]}
              </option>
            ))}
          </select>
          <input
            type="text"
            inputMode="decimal"
            aria-label="Valor mínimo"
            placeholder="Valor mín. (R$)"
            value={minValueStr}
            onChange={(e) => setMinValueStr(e.target.value)}
            className="rounded-lg border border-[#262626] bg-[#0B0B0B] px-3 py-2 font-mono text-xs text-white placeholder-[#52525B] outline-none focus:border-[#C8A45D]"
          />
          <input
            type="text"
            inputMode="decimal"
            aria-label="Valor máximo"
            placeholder="Valor máx. (R$)"
            value={maxValueStr}
            onChange={(e) => setMaxValueStr(e.target.value)}
            className="rounded-lg border border-[#262626] bg-[#0B0B0B] px-3 py-2 font-mono text-xs text-white placeholder-[#52525B] outline-none focus:border-[#C8A45D]"
          />
          <button
            type="button"
            onClick={handleReset}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-[#2a2a2a] px-3 py-2 text-xs font-medium text-[#A1A1AA] hover:bg-[#1a1a1a] hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Limpar filtros</span>
          </button>
        </div>
      </div>

      {/* Totals Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="card-tech p-5">
          <p className="text-[11px] text-[#8E8E99]">Total previsto (filtrado)</p>
          <p className="mt-1 font-mono text-xl font-bold text-white tabular-nums">
            {formatBRL(totals.expected)}
          </p>
        </div>
        <div className="card-tech p-5">
          <p className="text-[11px] text-[#8E8E99]">Total efetivamente vendido</p>
          <p className="mt-1 font-mono text-xl font-bold text-[#2FF383] tabular-nums">
            {formatBRL(totals.realized)}
          </p>
        </div>
        <div className="card-tech p-5">
          <p className="text-[11px] text-[#8E8E99]">Diferença (Realizado - Previsto)</p>
          <p
            className={`mt-1 font-mono text-xl font-bold tabular-nums ${
              totals.diff < 0 ? 'text-[#FF5F6E]' : totals.diff > 0 ? 'text-[#2FF383]' : 'text-white'
            }`}
          >
            {totals.diff > 0 ? '+' : ''}
            {formatBRL(totals.diff)}
          </p>
        </div>
      </div>

      {/* History Table */}
      <div className="card-tech overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-14 text-center px-4">
            <p className="text-sm font-medium text-white">Nenhum histórico para os filtros selecionados</p>
            <p className="mt-1 text-xs text-[#71717A]">
              Todas as suas reuniões e vendas aparecerão aqui para consulta e exportação.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#222222] bg-[#0B0B0B] text-[11px] font-medium text-[#71717A]">
                  <th className="px-4 py-3">Aluno</th>
                  <th className="px-4 py-3">Data da reunião</th>
                  <th className="px-4 py-3 text-right">Valor previsto</th>
                  <th className="px-4 py-3 text-right">Valor vendido</th>
                  <th className="px-4 py-3 text-right">Diferença</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1a1a1a]">
                {filtered.map((m) => {
                  const isSold =
                    m.saleOutcome === 'realizada' || m.saleOutcome === 'realizada_diferente';
                  const diff = isSold
                    ? (m.actualValue ?? 0) - m.expectedValue
                    : m.saleOutcome === 'nao_realizada'
                    ? -m.expectedValue
                    : null;
                  return (
                    <tr key={m.id} className="hover:bg-[#151515]">
                      <td className="px-4 py-3">
                        <p className="font-medium text-white">{m.clientName}</p>
                        <p className="text-[11px] text-[#71717A]">{m.product || '—'}</p>
                      </td>
                      <td className="px-4 py-3 font-mono text-[#D4D4D8] tabular-nums whitespace-nowrap">
                        {formatDateBR(m.date)} · {m.startTime}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-[#A1A1AA] tabular-nums">
                        {formatBRL(m.expectedValue)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-white tabular-nums">
                        {isSold ? formatBRL(m.actualValue ?? 0) : '—'}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-mono tabular-nums ${
                          diff === null
                            ? 'text-[#52525B]'
                            : diff >= 0
                            ? 'text-[#22C55E]'
                            : 'text-[#EF4444]'
                        }`}
                      >
                        {diff === null ? '—' : `${diff >= 0 ? '+' : ''}${formatBRL(diff)}`}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={
                            isSold
                              ? 'text-[#22C55E]'
                              : m.saleOutcome === 'nao_realizada' || m.status === 'cancelada'
                              ? 'text-[#EF4444]'
                              : 'text-[#C8A45D]'
                          }
                        >
                          {MEETING_STATUS_LABELS[m.status]} · {SALE_OUTCOME_LABELS[m.saleOutcome]}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
