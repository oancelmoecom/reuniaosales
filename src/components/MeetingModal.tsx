import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  CalendarPlus,
  CheckCircle2,
  Download,
  ExternalLink,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import {
  MEETING_STATUS_LABELS,
  SALE_OUTCOME_LABELS,
  type Client,
  type Meeting,
  type MeetingStatus,
  type Offering,
} from '../types';
import { detectMeetingConflict, formatDateLongBR, getTodayBR, timeToMinutes } from '../utils/dateUtils';
import { buildWhatsAppUrl, formatBRL, parseBRLInput } from '../utils/financeUtils';
import { buildGoogleCalendarTemplateUrl, downloadICS, generateICS } from '../utils/icsUtils';

function deriveEndTime(startTime: string, durationMinutes = 60): string {
  const mins = timeToMinutes(startTime);
  const endMins = Number.isNaN(mins) ? 15 * 60 : Math.min(23 * 60 + 59, mins + durationMinutes);
  return `${String(Math.floor(endMins / 60)).padStart(2, '0')}:${String(endMins % 60).padStart(2, '0')}`;
}

interface MeetingModalProps {
  open: boolean;
  initialDate?: string;
  initialStartTime?: string;
  initialClientName?: string;
  initialClientPhone?: string;
  meeting?: Meeting | null;
  clients: Client[];
  offerings: Offering[];
  existingMeetings: Meeting[];
  onClose: () => void;
  onSave: (meetingData: {
    id?: string;
    clientName: string;
    clientPhone: string;
    date: string;
    startTime: string;
    endTime: string;
    product: string;
    expectedValue: number;
    notes: string;
    status: MeetingStatus;
  }) => void;
  onDelete?: (meeting: Meeting) => void;
  onOpenSaleOutcome?: (meeting: Meeting) => void;
  onQuickCancel?: (meeting: Meeting) => void;
}

export function MeetingModal({
  open,
  initialDate,
  initialStartTime,
  initialClientName,
  initialClientPhone,
  meeting,
  clients,
  offerings,
  existingMeetings,
  onClose,
  onSave,
  onDelete,
  onOpenSaleOutcome,
  onQuickCancel,
}: MeetingModalProps) {
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [date, setDate] = useState(getTodayBR());
  const [startTime, setStartTime] = useState('14:00');
  const [product, setProduct] = useState('');
  const [expectedValueStr, setExpectedValueStr] = useState('');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<MeetingStatus>('agendada');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (meeting) {
      setClientName(meeting.clientName);
      setClientPhone(meeting.clientPhone);
      setDate(meeting.date);
      setStartTime(meeting.startTime);
      setProduct(meeting.product);
      setExpectedValueStr(
        meeting.expectedValue > 0 ? meeting.expectedValue.toFixed(2).replace('.', ',') : ''
      );
      setNotes(meeting.notes);
      setStatus(meeting.status);
    } else {
      setClientName(initialClientName || '');
      setClientPhone(initialClientPhone || '');
      setDate(initialDate || getTodayBR());
      setStartTime(initialStartTime || '14:00');
      setProduct('');
      setExpectedValueStr('');
      setNotes('');
      setStatus('agendada');
    }
    setError(null);
  }, [open, meeting, initialDate, initialStartTime, initialClientName, initialClientPhone]);

  if (!open) return null;

  const computedEndTime = deriveEndTime(startTime, 60);
  const isActiveStatus = status !== 'cancelada' && status !== 'nao_compareceu';
  const conflict = isActiveStatus
    ? detectMeetingConflict(
        { id: meeting?.id, date, startTime, endTime: computedEndTime },
        existingMeetings
      )
    : null;

  const handleSelectExistingClient = (selectedName: string) => {
    setClientName(selectedName);
    const match = clients.find(
      (c) => c.name.toLowerCase() === selectedName.trim().toLowerCase()
    );
    if (match && !clientPhone) {
      setClientPhone(match.phone);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!clientName.trim()) {
      setError('Informe o nome do aluno.');
      return;
    }

    const startM = timeToMinutes(startTime);
    if (Number.isNaN(startM)) {
      setError('Informe um horário de início válido.');
      return;
    }

    if (conflict) {
      setError(
        `Conflito de horário com a reunião de ${conflict.clientName} (${conflict.startTime}). Escolha outro horário.`
      );
      return;
    }

    const expectedValue = parseBRLInput(expectedValueStr);
    if (expectedValue < 0 || !Number.isFinite(expectedValue)) {
      setError('Informe um valor previsto válido.');
      return;
    }

    onSave({
      id: meeting?.id,
      clientName: clientName.trim(),
      clientPhone: clientPhone.trim(),
      date,
      startTime,
      endTime: computedEndTime,
      product: product.trim(),
      expectedValue,
      notes: notes.trim(),
      status,
    });
    onClose();
  };

  const handleExportICS = () => {
    if (!meeting) return;
    const ics = generateICS([meeting]);
    downloadICS(`reuniao-${meeting.date}-${meeting.clientName.toLowerCase().replace(/\s+/g, '-')}.ics`, ics);
  };

  const waUrl = meeting?.clientPhone
    ? buildWhatsAppUrl(
        meeting.clientPhone,
        `Olá ${meeting.clientName}, confirmando nossa reunião dia ${date.split('-').reverse().join('/')} às ${startTime}.`
      )
    : '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="meeting-modal-title"
    >
      <div className="animate-fade-in my-auto w-full max-w-2xl rounded-3xl border border-[#E2BD6B]/25 bg-[#0c0c10]/96 shadow-[0_24px_80px_rgba(0,0,0,0.85),0_0_40px_rgba(200,164,93,0.1)] overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/10 px-6 py-5">
          <div>
            <p className="text-xs font-semibold tracking-wider text-[#F0CF7E]">
              {meeting ? 'Editar reunião' : 'Nova reunião'}
            </p>
            <h3 id="meeting-modal-title" className="mt-0.5 text-xl font-bold text-white">
              {meeting ? meeting.clientName : 'Agendar reunião'}
            </h3>
            {date && /^\d{4}-\d{2}-\d{2}$/.test(date) && (
              <p className="mt-0.5 text-xs text-[#8E8E99]">{formatDateLongBR(date)}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela de reunião"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 text-[#A1A1AA] transition-all hover:border-[#E2BD6B]/50 hover:text-white"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Approve / Disapprove Quick Bar for Existing Meetings */}
        {meeting && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-white/[0.02] px-6 py-3.5">
            <div className="text-xs">
              <span className="text-[#8E8E99]">Status da venda: </span>
              <span
                className={`font-semibold ${
                  meeting.saleOutcome === 'realizada' ||
                  meeting.saleOutcome === 'realizada_diferente'
                    ? 'text-[#2FF383]'
                    : meeting.saleOutcome === 'nao_realizada'
                    ? 'text-[#FF5F6E]'
                    : 'text-[#F0CF7E]'
                }`}
              >
                {SALE_OUTCOME_LABELS[meeting.saleOutcome]}
              </span>
              {meeting.actualValue !== undefined && (
                <span className="ml-2 font-mono text-white tabular-nums">
                  ({formatBRL(meeting.actualValue)})
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {onOpenSaleOutcome && (
                <button
                  type="button"
                  onClick={() => onOpenSaleOutcome(meeting)}
                  className="btn-glow-green flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold whitespace-nowrap"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Aprovar / Vendeu</span>
                </button>
              )}
              {onQuickCancel && meeting.status !== 'cancelada' && (
                <button
                  type="button"
                  onClick={() => {
                    onQuickCancel(meeting);
                    onClose();
                  }}
                  className="btn-glow-red flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold whitespace-nowrap"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  <span>Não aprovar / Cancelar</span>
                </button>
              )}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {/* Conflict Alert */}
          {conflict && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-2xl border border-[#FF4D5E]/40 bg-[#FF4D5E]/12 px-4 py-3 text-xs text-[#FFB3BA]"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#FF5F6E]" />
              <div>
                <p className="font-semibold text-[#FFB3BA]">Conflito de horário detectado</p>
                <p className="mt-0.5">
                  Já existe uma reunião com <strong className="text-white">{conflict.clientName}</strong>{' '}
                  às <span className="font-mono">{conflict.startTime}</span>. Altere o horário para continuar.
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="m-client-name" className="mb-1.5 block text-xs font-medium text-[#E4E4E7]">
                Nome do aluno *
              </label>
              <input
                id="m-client-name"
                type="text"
                required
                list="reuniao-sales-clients-list"
                value={clientName}
                onChange={(e) => handleSelectExistingClient(e.target.value)}
                placeholder="Ex: João Almeida"
                className="input-tech w-full px-4 py-2.5 text-sm"
              />
              <datalist id="reuniao-sales-clients-list">
                {clients.map((c) => (
                  <option key={c.id} value={c.name} />
                ))}
              </datalist>
            </div>

            <div>
              <label htmlFor="m-client-phone" className="mb-1.5 block text-xs font-medium text-[#E4E4E7]">
                Telefone ou WhatsApp
              </label>
              <input
                id="m-client-phone"
                type="tel"
                value={clientPhone}
                onChange={(e) => setClientPhone(e.target.value)}
                placeholder="(11) 99999-9999"
                className="input-tech w-full px-4 py-2.5 text-sm"
              />
            </div>
          </div>

          {/* Date + START TIME ONLY (no end time field!) */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="m-date" className="mb-1.5 block text-xs font-medium text-[#E4E4E7]">
                Data da reunião *
              </label>
              <input
                id="m-date"
                type="date"
                required
                min="2026-01-01"
                max="2030-12-31"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="input-tech w-full px-4 py-2.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="m-start" className="mb-1.5 block text-xs font-medium text-[#E4E4E7]">
                Horário da reunião (início) *
              </label>
              <input
                id="m-start"
                type="time"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="input-tech w-full px-4 py-2.5 font-mono text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label htmlFor="m-product" className="mb-1.5 block text-xs font-medium text-[#E4E4E7]">
                Curso, treinamento ou produto oferecido
              </label>
              <input
                id="m-product"
                type="text"
                list="reuniao-sales-offerings-list"
                value={product}
                onChange={(e) => {
                  const val = e.target.value;
                  setProduct(val);
                  const matched = offerings.find(
                    (o) => o.name.toLowerCase() === val.trim().toLowerCase()
                  );
                  if (matched?.defaultPrice && !expectedValueStr) {
                    setExpectedValueStr(matched.defaultPrice.toFixed(2).replace('.', ','));
                  }
                }}
                placeholder="Ex: Treinamento Elite, Curso Vendas..."
                className="input-tech w-full px-4 py-2.5 text-sm"
              />
              <datalist id="reuniao-sales-offerings-list">
                {offerings.map((o) => (
                  <option key={o.id} value={o.name} />
                ))}
              </datalist>
            </div>

            <div>
              <label htmlFor="m-expected" className="mb-1.5 block text-xs font-medium text-[#E4E4E7]">
                Valor previsto (R$)
              </label>
              <input
                id="m-expected"
                type="text"
                inputMode="decimal"
                value={expectedValueStr}
                onChange={(e) => setExpectedValueStr(e.target.value)}
                placeholder="497,00"
                className="input-tech w-full px-4 py-2.5 font-mono text-sm tabular-nums"
              />
            </div>
          </div>

          <div>
            <label htmlFor="m-status" className="mb-1.5 block text-xs font-medium text-[#E4E4E7]">
              Status da reunião
            </label>
            <select
              id="m-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as MeetingStatus)}
              className="input-tech w-full px-4 py-2.5 text-sm"
            >
              {(Object.keys(MEETING_STATUS_LABELS) as MeetingStatus[]).map((st) => (
                <option key={st} value={st}>
                  {MEETING_STATUS_LABELS[st]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="m-notes" className="mb-1.5 block text-xs font-medium text-[#E4E4E7]">
              Observações
            </label>
            <textarea
              id="m-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Anotações importantes sobre o aluno..."
              className="w-full rounded-2xl border border-white/11 bg-[#070709]/90 px-4 py-2.5 text-sm text-white placeholder-[#63636e] outline-none transition-all focus:border-[#F0CF7E]/70 focus:shadow-[0_0_0_3px_rgba(200,164,93,0.18)]"
            />
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-2xl border border-[#FF4D5E]/40 bg-[#FF4D5E]/12 px-4 py-2.5 text-xs text-[#FFB3BA]"
            >
              {error}
            </p>
          )}

          {meeting && (
            <div className="flex flex-wrap items-center gap-2 border-t border-white/8 pt-3">
              <button
                type="button"
                onClick={handleExportICS}
                className="btn-glow-glass flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Baixar .ICS</span>
              </button>
              <a
                href={buildGoogleCalendarTemplateUrl(meeting)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-glow-glass flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium"
              >
                <CalendarPlus className="h-3.5 w-3.5" />
                <span>Google Agenda</span>
              </a>
              {waUrl && (
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 rounded-full border border-[#22E574]/40 bg-[#22E574]/10 px-3.5 py-1.5 text-xs font-medium text-[#2FF383] transition-all hover:bg-[#22E574]/20 hover:shadow-[0_0_16px_rgba(34,229,116,0.28)]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>WhatsApp</span>
                </a>
              )}
            </div>
          )}

          {/* Footer Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
            <div>
              {meeting && onDelete && (
                <button
                  type="button"
                  onClick={() => onDelete(meeting)}
                  className="flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium text-[#FF5F6E] transition-all hover:bg-[#FF4D5E]/15"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Excluir</span>
                </button>
              )}
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="btn-glow-glass px-5 py-2.5 text-sm font-medium"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={Boolean(conflict)}
                className="btn-glow-gold px-6 py-2.5 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-40"
              >
                {meeting ? 'Salvar' : 'Agendar reunião'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
