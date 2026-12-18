import { useState, useEffect } from 'react';
import { CheckCircle2, Edit3, XCircle, X, ArrowRight } from 'lucide-react';
import type { Meeting } from '../types';
import { formatBRL, parseBRLInput } from '../utils/financeUtils';
import { formatDateBR, getTodayBR } from '../utils/dateUtils';

interface SaleOutcomeModalProps {
  open: boolean;
  meeting: Meeting | null;
  onClose: () => void;
  onConfirm: (payload: {
    meetingId: string;
    outcome: 'realizada' | 'realizada_diferente' | 'nao_realizada';
    actualValue?: number;
    saleClosedDate: string;
    lossReason?: string;
    openRegisterStudent?: boolean;
  }) => void;
}

export function SaleOutcomeModal({
  open,
  meeting,
  onClose,
  onConfirm,
}: SaleOutcomeModalProps) {
  const [selected, setSelected] = useState<'realizada' | 'realizada_diferente' | 'nao_realizada'>(
    'realizada'
  );
  const [customValueStr, setCustomValueStr] = useState('');
  const [closedDate, setClosedDate] = useState(getTodayBR());
  const [lossReason, setLossReason] = useState('');
  const [openRegisterStudent, setOpenRegisterStudent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (meeting && open) {
      if (meeting.saleOutcome === 'realizada_diferente') {
        setSelected('realizada_diferente');
        setCustomValueStr(
          meeting.actualValue !== undefined
            ? meeting.actualValue.toFixed(2).replace('.', ',')
            : meeting.expectedValue.toFixed(2).replace('.', ',')
        );
      } else if (meeting.saleOutcome === 'nao_realizada') {
        setSelected('nao_realizada');
        setCustomValueStr(meeting.expectedValue.toFixed(2).replace('.', ','));
      } else {
        setSelected('realizada');
        setCustomValueStr(meeting.expectedValue.toFixed(2).replace('.', ','));
      }
      setClosedDate(meeting.saleClosedDate || meeting.date || getTodayBR());
      setLossReason(meeting.lossReason || '');
      setOpenRegisterStudent(false);
      setError(null);
    }
  }, [meeting, open]);

  if (!open || !meeting) return null;

  const parsedCustom = parseBRLInput(customValueStr);
  const diff =
    selected === 'realizada_diferente' ? parsedCustom - meeting.expectedValue : 0;

  const handleConfirm = () => {
    setError(null);
    if (selected === 'realizada') {
      onConfirm({
        meetingId: meeting.id,
        outcome: 'realizada',
        actualValue: meeting.expectedValue,
        saleClosedDate: closedDate,
        openRegisterStudent,
      });
      onClose();
      return;
    }

    if (selected === 'realizada_diferente') {
      if (!Number.isFinite(parsedCustom) || parsedCustom <= 0) {
        setError('Informe um valor final válido maior que zero.');
        return;
      }
      onConfirm({
        meetingId: meeting.id,
        outcome: 'realizada_diferente',
        actualValue: parsedCustom,
        saleClosedDate: closedDate,
        openRegisterStudent,
      });
      onClose();
      return;
    }

    onConfirm({
      meetingId: meeting.id,
      outcome: 'nao_realizada',
      actualValue: undefined,
      saleClosedDate: closedDate,
      lossReason: lossReason.trim() || 'Não vendeu',
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sale-outcome-title"
    >
      <div className="animate-fade-in w-full max-w-lg rounded-3xl border border-[#E2BD6B]/25 bg-[#0c0c10]/96 p-6 shadow-[0_24px_80px_rgba(0,0,0,0.85),0_0_40px_rgba(200,164,93,0.12)]">
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <p className="text-xs font-semibold tracking-wider text-[#F0CF7E]">
              Aprovar ou recusar reunião
            </p>
            <h3 id="sale-outcome-title" className="mt-1 text-xl font-bold text-white">
              {meeting.clientName}
            </h3>
            <p className="mt-1 text-xs text-[#A1A1AA] tabular-nums">
              {formatDateBR(meeting.date)} · {meeting.startTime} · Valor previsto:{' '}
              <span className="font-mono text-white">{formatBRL(meeting.expectedValue)}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela de venda"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 text-[#A1A1AA] hover:border-[#E2BD6B]/50 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 3 Curved Glowing Options */}
        <div className="mt-5 space-y-2.5">
          <button
            type="button"
            onClick={() => {
              setSelected('realizada');
              setError(null);
            }}
            className={`flex w-full items-start gap-3 rounded-2xl border p-4 text-left transition-all ${
              selected === 'realizada'
                ? 'border-[#22E574]/60 bg-[#22E574]/12 shadow-[0_0_24px_rgba(34,229,116,0.18)]'
                : 'border-white/10 bg-white/[0.02] hover:border-white/25'
            }`}
          >
            <CheckCircle2
              className={`mt-0.5 h-5 w-5 shrink-0 ${
                selected === 'realizada' ? 'text-[#2FF383]' : 'text-[#71717A]'
              }`}
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-white">Aprovar — Venda realizada</p>
              <p className="mt-0.5 text-xs text-[#A1A1AA]">
                Confirmar pelo valor previsto de{' '}
                <span className="font-mono text-[#2FF383] tabular-nums">
                  {formatBRL(meeting.expectedValue)}
                </span>
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setSelected('realizada_diferente');
              setError(null);
            }}
            className={`flex w-full items-start gap-3 rounded-2xl border p-4 text-left transition-all ${
              selected === 'realizada_diferente'
                ? 'border-[#E2BD6B]/70 bg-[#C8A45D]/14 shadow-[0_0_24px_rgba(200,164,93,0.2)]'
                : 'border-white/10 bg-white/[0.02] hover:border-white/25'
            }`}
          >
            <Edit3
              className={`mt-0.5 h-5 w-5 shrink-0 ${
                selected === 'realizada_diferente' ? 'text-[#F4D88D]' : 'text-[#71717A]'
              }`}
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-white">
                Aprovar — Valor diferente
              </p>
              <p className="mt-0.5 text-xs text-[#A1A1AA]">
                Ajustar o valor final mantendo o valor previsto original.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setSelected('nao_realizada');
              setError(null);
            }}
            className={`flex w-full items-start gap-3 rounded-2xl border p-4 text-left transition-all ${
              selected === 'nao_realizada'
                ? 'border-[#FF4D5E]/65 bg-[#FF4D5E]/12 shadow-[0_0_24px_rgba(255,77,94,0.2)]'
                : 'border-white/10 bg-white/[0.02] hover:border-white/25'
            }`}
          >
            <XCircle
              className={`mt-0.5 h-5 w-5 shrink-0 ${
                selected === 'nao_realizada' ? 'text-[#FF5F6E]' : 'text-[#71717A]'
              }`}
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-white">Não aprovar — Não vendeu</p>
              <p className="mt-0.5 text-xs text-[#A1A1AA]">
                Não será contabilizado como venda nem lucro.
              </p>
            </div>
          </button>
        </div>

        {/* Conditional Fields */}
        <div className="mt-5 space-y-4">
          {selected !== 'nao_realizada' && (
            <>
              <div>
                <label
                  htmlFor="sale-closed-date"
                  className="mb-1.5 block text-xs font-medium text-[#E4E4E7]"
                >
                  Data do fechamento da venda
                </label>
                <input
                  id="sale-closed-date"
                  type="date"
                  value={closedDate}
                  onChange={(e) => setClosedDate(e.target.value)}
                  className="input-tech w-full px-4 py-2.5 text-sm"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 rounded-2xl border border-[#E2BD6B]/25 bg-[#C8A45D]/[0.07] px-4 py-2.5 text-xs text-[#F4D88D]">
                <input
                  type="checkbox"
                  checked={openRegisterStudent}
                  onChange={(e) => setOpenRegisterStudent(e.target.checked)}
                  className="h-4 w-4 accent-[#E2BD6B]"
                />
                <span>Abrir cadastro de <strong>Novo aluno</strong> logo após confirmar</span>
              </label>
            </>
          )}

          {selected === 'realizada_diferente' && (
            <div>
              <label
                htmlFor="sale-custom-value"
                className="mb-1.5 block text-xs font-medium text-[#E4E4E7]"
              >
                Valor final vendido (R$)
              </label>
              <input
                id="sale-custom-value"
                type="text"
                inputMode="decimal"
                value={customValueStr}
                onChange={(e) => setCustomValueStr(e.target.value)}
                placeholder="Ex: 97,00"
                className="input-tech w-full px-4 py-2.5 font-mono text-base tabular-nums"
              />
              <div className="mt-2.5 flex items-center justify-between border-t border-white/10 pt-2.5 text-xs">
                <span className="text-[#A1A1AA]">Comparação</span>
                <div className="flex items-center gap-2 font-mono tabular-nums">
                  <span className="text-[#71717A]">{formatBRL(meeting.expectedValue)}</span>
                  <ArrowRight className="h-3 w-3 text-[#71717A]" />
                  <span className="text-white">{formatBRL(parsedCustom)}</span>
                  <span className={diff >= 0 ? 'text-[#2FF383]' : 'text-[#FF5F6E]'}>
                    ({diff >= 0 ? '+' : ''}
                    {formatBRL(diff)})
                  </span>
                </div>
              </div>
            </div>
          )}

          {selected === 'nao_realizada' && (
            <div>
              <label
                htmlFor="sale-loss-reason"
                className="mb-1.5 block text-xs font-medium text-[#E4E4E7]"
              >
                Motivo (opcional)
              </label>
              <textarea
                id="sale-loss-reason"
                rows={2}
                value={lossReason}
                onChange={(e) => setLossReason(e.target.value)}
                placeholder="Ex: Aluno pediu para retornar no próximo mês..."
                className="w-full rounded-2xl border border-white/11 bg-[#070709] px-4 py-2.5 text-sm text-white placeholder-[#63636e] outline-none focus:border-[#FF5F6E]/70"
              />
            </div>
          )}

          {error && (
            <p
              role="alert"
              className="rounded-2xl border border-[#FF4D5E]/40 bg-[#FF4D5E]/12 px-4 py-2.5 text-xs text-[#FFB3BA]"
            >
              {error}
            </p>
          )}
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5 border-t border-white/10 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="btn-glow-glass px-5 py-2.5 text-sm font-medium"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className={`px-6 py-2.5 text-sm font-bold ${
              selected === 'nao_realizada'
                ? 'btn-glow-red'
                : selected === 'realizada'
                ? 'btn-glow-green'
                : 'btn-glow-gold'
            }`}
          >
            Confirmar
          </button>
        </div>
      </div>
    </div>
  );
}
