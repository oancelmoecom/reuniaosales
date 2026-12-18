import { useMemo, useState } from 'react';
import {
  Ban,
  CheckCircle2,
  Download,
  Edit2,
  ExternalLink,
  Plus,
  Search,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  MEETING_STATUS_LABELS,
  SALE_OUTCOME_LABELS,
  type Meeting,
  type MeetingStatus,
} from '../types';
import { formatDateBR } from '../utils/dateUtils';
import { buildWhatsAppUrl, formatBRL } from '../utils/financeUtils';
import { downloadICS, generateICS } from '../utils/icsUtils';

interface MeetingsViewProps {
  meetings: Meeting[];
  onNewMeeting: () => void;
  onEditMeeting: (meeting: Meeting) => void;
  onDeleteMeeting: (meeting: Meeting) => void;
  onOpenSaleOutcome: (meeting: Meeting) => void;
  onQuickRejectSale: (meeting: Meeting) => void;
  onQuickCancelMeeting: (meeting: Meeting) => void;
}

export function MeetingsView({
  meetings,
  onNewMeeting,
  onEditMeeting,
  onDeleteMeeting,
  onOpenSaleOutcome,
  onQuickRejectSale,
  onQuickCancelMeeting,
}: MeetingsViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('todos');
  const [dateFilter, setDateFilter] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return meetings
      .filter((m) => {
        if (statusFilter !== 'todos' && m.status !== statusFilter) return false;
        if (dateFilter && m.date !== dateFilter) return false;
        if (q) {
          const hay = `${m.clientName} ${m.clientPhone} ${m.product} ${m.notes}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => (b.date + b.startTime).localeCompare(a.date + a.startTime));
  }, [meetings, search, statusFilter, dateFilter]);

  const statusTextColor = (s: MeetingStatus) => {
    if (s === 'realizada') return 'text-[#2FF383]';
    if (s === 'cancelada' || s === 'nao_compareceu') return 'text-[#FF5F6E]';
    if (s === 'confirmada') return 'text-[#F4D88D]';
    return 'text-[#D4D4D8]';
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-[0.14em] text-[#F0CF7E]">
            Compromissos Comerciais
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-white">
            Reuniões
          </h1>
          <p className="mt-1 text-xs text-[#8E8E99] tabular-nums">
            {filtered.length} de {meetings.length} reunião(ões)
          </p>
        </div>

        <button
          type="button"
          onClick={onNewMeeting}
          className="btn-glow-gold flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-bold whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          <span>Nova reunião</span>
        </button>
      </div>

      {/* Filters */}
      <div className="card-tech grid grid-cols-1 gap-3 p-4 md:grid-cols-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E8E99]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar aluno, curso ou telefone..."
            className="input-tech w-full py-2 pl-10 pr-4 text-xs"
          />
        </div>

        <select
          aria-label="Filtrar por status da reunião"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="input-tech px-4 py-2 text-xs"
        >
          <option value="todos">Todos os status</option>
          {(Object.keys(MEETING_STATUS_LABELS) as MeetingStatus[]).map((s) => (
            <option key={s} value={s}>
              {MEETING_STATUS_LABELS[s]}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-2">
          <input
            type="date"
            aria-label="Filtrar por data"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="input-tech flex-1 px-4 py-2 text-xs"
          />
          {dateFilter && (
            <button
              type="button"
              onClick={() => setDateFilter('')}
              className="btn-glow-glass px-3.5 py-2 text-xs font-medium"
            >
              Limpar
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="card-tech overflow-hidden">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-4 py-14 text-center">
            <p className="text-sm font-semibold text-white">Nenhuma reunião encontrada</p>
            <p className="mt-1 text-xs text-[#8E8E99]">
              Agende uma nova reunião para começar.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 bg-white/[0.02] text-[11px] font-medium text-[#8E8E99]">
                  <th className="px-4 py-3.5">Data / Hora</th>
                  <th className="px-4 py-3.5">Aluno</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Valor</th>
                  <th className="px-4 py-3.5 text-center">Aprovação</th>
                  <th className="px-4 py-3.5 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8">
                {filtered.map((m) => {
                  const waUrl = m.clientPhone ? buildWhatsAppUrl(m.clientPhone) : '';
                  const isSold =
                    m.saleOutcome === 'realizada' || m.saleOutcome === 'realizada_diferente';
                  const isRejected = m.saleOutcome === 'nao_realizada';
                  return (
                    <tr key={m.id} className="transition-colors hover:bg-white/[0.03]">
                      <td className="px-4 py-3.5 font-mono text-white tabular-nums whitespace-nowrap">
                        <div>{formatDateBR(m.date)}</div>
                        <div className="text-[11px] text-[#F0CF7E]">às {m.startTime}</div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-white">{m.clientName}</div>
                        <div className="text-[11px] text-[#8E8E99]">
                          {m.product || m.clientPhone || '—'}
                        </div>
                      </td>
                      <td className={`px-4 py-3.5 font-semibold whitespace-nowrap ${statusTextColor(m.status)}`}>
                        {m.saleOutcome !== 'pendente'
                          ? SALE_OUTCOME_LABELS[m.saleOutcome]
                          : MEETING_STATUS_LABELS[m.status]}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums whitespace-nowrap">
                        <div className="text-white">{formatBRL(m.expectedValue)}</div>
                        {m.actualValue !== undefined && (
                          <div className="text-[11px] text-[#2FF383]">
                            Fechado: {formatBRL(m.actualValue)}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onOpenSaleOutcome(m)}
                            className="btn-glow-green flex items-center gap-1 px-3 py-1.5 text-[11px] font-bold whitespace-nowrap"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>{isSold ? 'Aprovada' : 'Aprovar'}</span>
                          </button>
                          {!isRejected && (
                            <button
                              type="button"
                              onClick={() => onQuickRejectSale(m)}
                              className="btn-glow-red flex items-center gap-1 px-3 py-1.5 text-[11px] font-bold whitespace-nowrap"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              <span>Não vendeu</span>
                            </button>
                          )}
                          {m.status !== 'cancelada' && (
                            <button
                              type="button"
                              onClick={() => onQuickCancelMeeting(m)}
                              title="Cancelar reunião"
                              className="btn-glow-glass flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-[#FFB3BA] hover:border-[#FF4D5E]/60 hover:bg-[#FF4D5E]/15"
                            >
                              <Ban className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-end gap-1">
                          {waUrl && (
                            <a
                              href={waUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="WhatsApp"
                              aria-label={`Conversar com ${m.clientName} no WhatsApp`}
                              className="rounded-full p-2 text-[#8E8E99] hover:bg-white/10 hover:text-[#2FF383]"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              downloadICS(`reuniao-${m.date}-${m.id}.ics`, generateICS([m]))
                            }
                            title="Baixar .ICS"
                            aria-label={`Exportar reunião de ${m.clientName} em ICS`}
                            className="rounded-full p-2 text-[#8E8E99] hover:bg-white/10 hover:text-white"
                          >
                            <Download className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onEditMeeting(m)}
                            title="Editar"
                            aria-label={`Editar reunião de ${m.clientName}`}
                            className="rounded-full p-2 text-[#8E8E99] hover:bg-white/10 hover:text-[#F4D88D]"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteMeeting(m)}
                            title="Excluir"
                            aria-label={`Excluir reunião de ${m.clientName}`}
                            className="rounded-full p-2 text-[#8E8E99] hover:bg-white/10 hover:text-[#FF5F6E]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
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
