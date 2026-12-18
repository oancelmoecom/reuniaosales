import { useMemo, useState } from 'react';
import { CheckCircle2, Edit3, XCircle, Clock } from 'lucide-react';
import {
  SALE_OUTCOME_LABELS,
  type Meeting,
  type SaleOutcome,
} from '../types';
import { formatDateBR } from '../utils/dateUtils';
import { formatBRL, getUniqueConfirmedSales } from '../utils/financeUtils';

interface SalesViewProps {
  meetings: Meeting[];
  onOpenSaleOutcome: (meeting: Meeting) => void;
}

export function SalesView({ meetings, onOpenSaleOutcome }: SalesViewProps) {
  const [filter, setFilter] = useState<'todas' | SaleOutcome>('todas');

  const uniqueConfirmed = useMemo(() => getUniqueConfirmedSales(meetings), [meetings]);

  const summary = useMemo(() => {
    const activeMeetings = meetings.filter(
      (m) => m.status !== 'cancelada' && m.status !== 'nao_compareceu'
    );
    const totalExpectedAll = activeMeetings.reduce((acc, m) => acc + m.expectedValue, 0);
    const totalRealized = uniqueConfirmed.reduce((acc, s) => acc + (s.actualValue ?? 0), 0);
    const expectedFromSold = uniqueConfirmed.reduce((acc, s) => acc + s.expectedValue, 0);
    const pendingValue = activeMeetings
      .filter((m) => m.saleOutcome === 'pendente')
      .reduce((acc, m) => acc + m.expectedValue, 0);
    const lostValue = meetings
      .filter((m) => m.saleOutcome === 'nao_realizada')
      .reduce((acc, m) => acc + m.expectedValue, 0);

    return {
      totalExpectedAll,
      totalRealized,
      expectedFromSold,
      diffFromSold: totalRealized - expectedFromSold,
      pendingValue,
      lostValue,
      confirmedCount: uniqueConfirmed.length,
      averageTicket: uniqueConfirmed.length > 0 ? totalRealized / uniqueConfirmed.length : 0,
    };
  }, [meetings, uniqueConfirmed]);

  const filtered = useMemo(() => {
    return meetings
      .filter((m) => {
        if (m.status === 'cancelada' && filter === 'pendente') return false;
        if (filter === 'todas') return true;
        return m.saleOutcome === filter;
      })
      .sort((a, b) => (b.saleClosedDate || b.date).localeCompare(a.saleClosedDate || a.date));
  }, [meetings, filter]);

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <p className="text-xs font-medium text-[#C8A45D]">Previsão vs. Realização</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white lg:text-3xl">
          Vendas
        </h1>
        <p className="mt-1 text-xs text-[#71717A]">
          Cada venda confirmada possui registro único e preserva a previsão original para comparação.
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card-tech p-5">
          <p className="text-xs text-[#A1A1AA]">Total realizado</p>
          <p className="mt-2 font-mono text-2xl font-bold text-[#2FF383] tabular-nums">
            {formatBRL(summary.totalRealized)}
          </p>
          <p className="mt-1.5 text-xs text-[#8E8E99] tabular-nums">
            {summary.confirmedCount} venda(s) · Ticket {formatBRL(summary.averageTicket)}
          </p>
        </div>

        <div className="card-tech p-5">
          <p className="text-xs text-[#A1A1AA]">Previsto nas fechadas</p>
          <p className="mt-2 font-mono text-2xl font-bold text-white tabular-nums">
            {formatBRL(summary.expectedFromSold)}
          </p>
          <p
            className={`mt-1.5 font-mono text-xs tabular-nums ${
              summary.diffFromSold >= 0 ? 'text-[#2FF383]' : 'text-[#FF5F6E]'
            }`}
          >
            Diferença: {summary.diffFromSold >= 0 ? '+' : ''}
            {formatBRL(summary.diffFromSold)}
          </p>
        </div>

        <div className="card-tech border-[#E2BD6B]/35 p-5">
          <p className="text-xs text-[#F4D88D]">Vendas pendentes</p>
          <p className="mt-2 font-mono text-2xl font-bold text-[#FFF0BF] tabular-nums">
            {formatBRL(summary.pendingValue)}
          </p>
          <p className="mt-1.5 text-xs text-[#8E8E99]">Aguardando aprovação</p>
        </div>

        <div className="card-tech p-5">
          <p className="text-xs text-[#A1A1AA]">Não realizadas</p>
          <p className="mt-2 font-mono text-2xl font-bold text-[#FF5F6E] tabular-nums">
            {formatBRL(summary.lostValue)}
          </p>
          <p className="mt-1.5 text-xs text-[#8E8E99]">Fora do faturamento</p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1 rounded-full border border-white/10 bg-[#0b0b0f]/90 p-1.5 w-fit">
        {(
          [
            { id: 'todas', label: 'Todas' },
            { id: 'pendente', label: 'Pendentes' },
            { id: 'realizada', label: 'Aprovadas' },
            { id: 'realizada_diferente', label: 'Valor diferente' },
            { id: 'nao_realizada', label: 'Não vendeu' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all whitespace-nowrap ${
              filter === tab.id ? 'btn-glow-gold' : 'text-[#A1A1AA] hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Sales Table */}
      <div className="card-tech overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-14 text-center px-4">
            <p className="text-sm font-medium text-white">Nenhuma negociação neste filtro</p>
            <p className="mt-1 text-xs text-[#71717A]">
              As reuniões cadastradas aparecem aqui para você confirmar, ajustar ou registrar o motivo da perda.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#222222] bg-[#0B0B0B] text-[11px] font-medium text-[#71717A]">
                  <th className="px-4 py-3">Aluno</th>
                  <th className="px-4 py-3">Data</th>
                  <th className="px-4 py-3">Produto</th>
                  <th className="px-4 py-3">Resultado</th>
                  <th className="px-4 py-3 text-right">Previsto</th>
                  <th className="px-4 py-3 text-right">Realizado</th>
                  <th className="px-4 py-3 text-right">Diferença</th>
                  <th className="px-4 py-3 text-right">Ação</th>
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

                  const OutcomeIcon =
                    m.saleOutcome === 'realizada'
                      ? CheckCircle2
                      : m.saleOutcome === 'realizada_diferente'
                      ? Edit3
                      : m.saleOutcome === 'nao_realizada'
                      ? XCircle
                      : Clock;

                  return (
                    <tr key={m.id} className="hover:bg-[#151515]">
                      <td className="px-4 py-3">
                        <p className="font-medium text-white">{m.clientName}</p>
                        {m.lossReason && (
                          <p className="mt-0.5 text-[11px] text-[#FCA5A5] max-w-[200px] truncate">
                            Motivo: {m.lossReason}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono text-[#D4D4D8] tabular-nums whitespace-nowrap">
                        {formatDateBR(m.saleClosedDate || m.date)}
                      </td>
                      <td className="px-4 py-3 text-[#A1A1AA] max-w-[160px] truncate">
                        {m.product || '—'}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 font-medium ${
                            isSold
                              ? 'text-[#22C55E]'
                              : m.saleOutcome === 'nao_realizada'
                              ? 'text-[#EF4444]'
                              : 'text-[#C8A45D]'
                          }`}
                        >
                          <OutcomeIcon className="h-3.5 w-3.5" />
                          {SALE_OUTCOME_LABELS[m.saleOutcome]}
                        </span>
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
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => onOpenSaleOutcome(m)}
                          className="btn-glow-green px-3.5 py-1.5 text-[11px] font-bold whitespace-nowrap"
                        >
                          {m.saleOutcome === 'pendente' ? 'Aprovar / Definir' : 'Alterar'}
                        </button>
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
