import { useMemo, useState, type FormEvent } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Edit2,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  TRANSACTION_CATEGORIES,
  TRANSACTION_TYPE_LABELS,
  type FinancialTransaction,
  type Meeting,
  type TransactionType,
} from '../types';
import { formatDateBR, getTodayBR } from '../utils/dateUtils';
import { computeTotalCashBalance, formatBRL, parseBRLInput } from '../utils/financeUtils';

interface FinanceViewProps {
  meetings: Meeting[];
  transactions: FinancialTransaction[];
  onSaveTransaction: (tx: {
    id?: string;
    description: string;
    amount: number;
    date: string;
    category: string;
    type: TransactionType;
    notes?: string;
  }) => void;
  onDeleteTransaction: (tx: FinancialTransaction) => void;
}

export function FinanceView({
  meetings,
  transactions,
  onSaveTransaction,
  onDeleteTransaction,
}: FinanceViewProps) {
  const [typeFilter, setTypeFilter] = useState<'todos' | TransactionType>('todos');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<FinancialTransaction | null>(null);

  const [description, setDescription] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [date, setDate] = useState(getTodayBR());
  const [category, setCategory] = useState(TRANSACTION_CATEGORIES[4]);
  const [type, setType] = useState<TransactionType>('despesa');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  const cash = useMemo(
    () => computeTotalCashBalance(meetings, transactions),
    [meetings, transactions]
  );

  const filtered = useMemo(
    () =>
      transactions
        .filter((t) => (typeFilter === 'todos' ? true : t.type === typeFilter))
        .sort((a, b) => b.date.localeCompare(a.date)),
    [transactions, typeFilter]
  );

  const openCreate = (presetType: TransactionType = 'despesa') => {
    setEditing(null);
    setDescription('');
    setAmountStr('');
    setDate(getTodayBR());
    setType(presetType);
    setCategory(
      presetType === 'despesa' || presetType === 'saida'
        ? 'Marketing e Anúncios'
        : presetType === 'venda'
        ? 'Vendas'
        : 'Serviços'
    );
    setNotes('');
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (tx: FinancialTransaction) => {
    setEditing(tx);
    setDescription(tx.description);
    setAmountStr(tx.amount.toFixed(2).replace('.', ','));
    setDate(tx.date);
    setCategory(tx.category);
    setType(tx.type);
    setNotes(tx.notes || '');
    setError(null);
    setModalOpen(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!description.trim()) {
      setError('Informe a descrição da movimentação.');
      return;
    }
    const amount = parseBRLInput(amountStr);
    if (!Number.isFinite(amount) || amount <= 0) {
      setError('Informe um valor válido maior que zero.');
      return;
    }
    onSaveTransaction({
      ...(editing?.id ? { id: editing.id } : {}),
      description: description.trim(),
      amount,
      date,
      category,
      type,
      notes: notes.trim() || undefined,
    });
    setModalOpen(false);
  };

  const isExpenseLike = (t: TransactionType) => t === 'despesa' || t === 'saida';

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#C8A45D]">Fluxo de Caixa Real</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white lg:text-3xl">
            Financeiro
          </h1>
          <p className="mt-1 text-xs text-[#71717A]">
            Valores pendentes e vendas previstas não entram no saldo até o recebimento efetivo.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => openCreate('despesa')}
            className="btn-glow-red flex items-center gap-1.5 px-4 py-2 text-xs font-bold whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Nova despesa</span>
          </button>
          <button
            type="button"
            onClick={() => openCreate('entrada')}
            className="btn-glow-gold flex items-center gap-1.5 px-5 py-2 text-xs font-bold whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Nova movimentação</span>
          </button>
        </div>
      </div>

      {/* Balance Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card-tech p-5">
          <p className="text-xs text-[#A1A1AA]">Saldo líquido atual</p>
          <p
            className={`mt-2 font-mono text-2xl font-bold tabular-nums ${
              cash.balance < 0
                ? 'text-[#FF5F6E]'
                : cash.balance > 0
                ? 'text-[#2FF383]'
                : 'text-white'
            }`}
          >
            {formatBRL(cash.balance)}
          </p>
          <p className="mt-1.5 text-xs text-[#8E8E99]">Entradas e vendas menos saídas</p>
        </div>

        <div className="card-tech p-5">
          <p className="text-xs text-[#A1A1AA]">Total recebido</p>
          <p className="mt-2 font-mono text-2xl font-bold text-[#2FF383] tabular-nums">
            {formatBRL(cash.totalIn)}
          </p>
          <p className="mt-1.5 text-xs text-[#8E8E99]">Confirmado em caixa</p>
        </div>

        <div className="card-tech p-5">
          <p className="text-xs text-[#A1A1AA]">Despesas e saídas</p>
          <p className="mt-2 font-mono text-2xl font-bold text-[#FF5F6E] tabular-nums">
            {formatBRL(cash.totalOut)}
          </p>
          <p className="mt-1.5 text-xs text-[#8E8E99]">Deduzido do lucro</p>
        </div>

        <div className="card-tech border-[#E2BD6B]/35 p-5">
          <p className="text-xs text-[#F4D88D]">Valores pendentes</p>
          <p className="mt-2 font-mono text-2xl font-bold text-[#FFF0BF] tabular-nums">
            {formatBRL(cash.totalPending)}
          </p>
          <p className="mt-1.5 text-xs text-[#8E8E99]">Não somado ao saldo atual</p>
        </div>
      </div>

      {/* Type Filters */}
      <div className="flex flex-wrap items-center gap-1 rounded-full border border-white/10 bg-[#0b0b0f]/90 p-1.5 w-fit">
        <button
          type="button"
          onClick={() => setTypeFilter('todos')}
          className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
            typeFilter === 'todos' ? 'btn-glow-gold' : 'text-[#A1A1AA] hover:text-white'
          }`}
        >
          Todas
        </button>
        {(Object.keys(TRANSACTION_TYPE_LABELS) as TransactionType[]).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTypeFilter(t)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all whitespace-nowrap ${
              typeFilter === t ? 'btn-glow-gold' : 'text-[#A1A1AA] hover:text-white'
            }`}
          >
            {TRANSACTION_TYPE_LABELS[t]}
          </button>
        ))}
      </div>

      {/* Transactions Table */}
      <div className="card-tech overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-14 text-center px-4">
            <p className="text-sm font-medium text-white">Nenhuma movimentação registrada</p>
            <p className="mt-1 text-xs text-[#71717A]">
              Vendas confirmadas nas reuniões são espelhadas aqui automaticamente. Você também pode
              cadastrar despesas, entradas e recebimentos avulsos.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#222222] bg-[#0B0B0B] text-[11px] font-medium text-[#71717A]">
                  <th className="px-4 py-3">Data</th>
                  <th className="px-4 py-3">Descrição</th>
                  <th className="px-4 py-3">Categoria</th>
                  <th className="px-4 py-3">Tipo</th>
                  <th className="px-4 py-3 text-right">Valor</th>
                  <th className="px-4 py-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1a1a1a]">
                {filtered.map((tx) => {
                  const neg = isExpenseLike(tx.type);
                  const pending = tx.type === 'pendente';
                  return (
                    <tr key={tx.id} className="hover:bg-[#151515]">
                      <td className="px-4 py-3 font-mono text-[#D4D4D8] tabular-nums whitespace-nowrap">
                        {formatDateBR(tx.date)}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-white">{tx.description}</p>
                        {tx.meetingId && (
                          <p className="text-[11px] text-[#71717A]">
                            Vinculada a venda de reunião (registro único)
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-[#A1A1AA]">{tx.category}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 font-medium ${
                            neg ? 'text-[#EF4444]' : pending ? 'text-[#C8A45D]' : 'text-[#22C55E]'
                          }`}
                        >
                          {neg ? (
                            <ArrowDownLeft className="h-3.5 w-3.5" />
                          ) : (
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          )}
                          {TRANSACTION_TYPE_LABELS[tx.type]}
                        </span>
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-mono font-medium tabular-nums whitespace-nowrap ${
                          neg ? 'text-[#EF4444]' : pending ? 'text-[#C8A45D]' : 'text-[#22C55E]'
                        }`}
                      >
                        {neg ? '- ' : pending ? '' : '+ '}
                        {formatBRL(tx.amount)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          {!tx.meetingId && (
                            <button
                              type="button"
                              onClick={() => openEdit(tx)}
                              aria-label={`Editar movimentação ${tx.description}`}
                              className="rounded-md p-1.5 text-[#71717A] hover:bg-[#1e1e1e] hover:text-white"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onDeleteTransaction(tx)}
                            aria-label={`Excluir movimentação ${tx.description}`}
                            className="rounded-md p-1.5 text-[#71717A] hover:bg-[#1e1e1e] hover:text-[#EF4444]"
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

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="animate-fade-in w-full max-w-md rounded-3xl border border-[#E2BD6B]/25 bg-[#0c0c10]/96 p-6 shadow-[0_24px_80px_rgba(0,0,0,0.85)]">
            <div className="flex items-center justify-between border-b border-[#1f1f1f] pb-3.5">
              <h3 className="text-base font-semibold text-white">
                {editing ? 'Editar movimentação' : 'Nova movimentação financeira'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Fechar modal financeiro"
                className="rounded-lg p-1.5 text-[#71717A] hover:bg-[#1e1e1e] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              <div>
                <label htmlFor="tx-desc" className="mb-1 block text-xs font-medium text-[#D4D4D8]">
                  Descrição *
                </label>
                <input
                  id="tx-desc"
                  type="text"
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Ex: Anúncios Instagram / Recebimento consultoria"
                  className="w-full rounded-lg border border-[#2a2a2a] bg-[#0B0B0B] px-3 py-2 text-sm text-white outline-none focus:border-[#C8A45D]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="tx-amount" className="mb-1 block text-xs font-medium text-[#D4D4D8]">
                    Valor (R$) *
                  </label>
                  <input
                    id="tx-amount"
                    type="text"
                    inputMode="decimal"
                    required
                    value={amountStr}
                    onChange={(e) => setAmountStr(e.target.value)}
                    placeholder="150,00"
                    className="w-full rounded-lg border border-[#2a2a2a] bg-[#0B0B0B] px-3 py-2 font-mono text-sm text-white outline-none focus:border-[#C8A45D] tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="tx-date" className="mb-1 block text-xs font-medium text-[#D4D4D8]">
                    Data *
                  </label>
                  <input
                    id="tx-date"
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full rounded-lg border border-[#2a2a2a] bg-[#0B0B0B] px-3 py-2 text-sm text-white outline-none focus:border-[#C8A45D]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="tx-type" className="mb-1 block text-xs font-medium text-[#D4D4D8]">
                    Tipo
                  </label>
                  <select
                    id="tx-type"
                    value={type}
                    onChange={(e) => setType(e.target.value as TransactionType)}
                    className="w-full rounded-lg border border-[#2a2a2a] bg-[#0B0B0B] px-3 py-2 text-sm text-white outline-none focus:border-[#C8A45D]"
                  >
                    {(Object.keys(TRANSACTION_TYPE_LABELS) as TransactionType[]).map((t) => (
                      <option key={t} value={t}>
                        {TRANSACTION_TYPE_LABELS[t]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="tx-cat" className="mb-1 block text-xs font-medium text-[#D4D4D8]">
                    Categoria
                  </label>
                  <select
                    id="tx-cat"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-lg border border-[#2a2a2a] bg-[#0B0B0B] px-3 py-2 text-sm text-white outline-none focus:border-[#C8A45D]"
                  >
                    {TRANSACTION_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="tx-notes" className="mb-1 block text-xs font-medium text-[#D4D4D8]">
                  Observações
                </label>
                <textarea
                  id="tx-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-lg border border-[#2a2a2a] bg-[#0B0B0B] px-3 py-2 text-sm text-white outline-none focus:border-[#C8A45D]"
                />
              </div>

              {error && (
                <p className="rounded-lg border border-[#EF4444]/30 bg-[#EF4444]/10 px-3 py-2 text-xs text-[#FCA5A5]">
                  {error}
                </p>
              )}

              <div className="flex justify-end gap-2 border-t border-[#1f1f1f] pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="btn-glow-glass px-5 py-2.5 text-sm font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="btn-glow-gold px-6 py-2.5 text-sm font-bold"
                >
                  Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
