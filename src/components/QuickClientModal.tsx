import { useEffect, useState, type FormEvent } from 'react';
import { GraduationCap, Plus, X } from 'lucide-react';
import { OFFERING_CATEGORIES, type Offering } from '../types';
import { getTodayBR } from '../utils/dateUtils';
import { parseBRLInput } from '../utils/financeUtils';

interface QuickClientModalProps {
  open: boolean;
  offerings: Offering[];
  initialName?: string;
  initialPhone?: string;
  initialOfferingName?: string;
  onClose: () => void;
  onCreateOffering: (offering: {
    name: string;
    category?: string;
    defaultPrice?: number;
  }) => Offering;
  onSave: (student: {
    name: string;
    phone: string;
    email?: string;
    offeringId?: string;
    offeringName?: string;
    enrolledDate?: string;
    notes?: string;
  }) => void;
}

export function QuickClientModal({
  open,
  offerings,
  initialName,
  initialPhone,
  initialOfferingName,
  onClose,
  onCreateOffering,
  onSave,
}: QuickClientModalProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [selectedOfferingId, setSelectedOfferingId] = useState('');
  const [notes, setNotes] = useState('');

  // Inline quick-add offering state
  const [addingOffering, setAddingOffering] = useState(false);
  const [newOffName, setNewOffName] = useState('');
  const [newOffCategory, setNewOffCategory] = useState('Treinamento');
  const [newOffPrice, setNewOffPrice] = useState('');

  useEffect(() => {
    if (!open) return;
    setName(initialName || '');
    setPhone(initialPhone || '');
    setEmail('');
    setNotes('');
    setAddingOffering(false);
    setNewOffName('');
    setNewOffCategory('Treinamento');
    setNewOffPrice('');

    if (initialOfferingName) {
      const match = offerings.find(
        (o) => o.name.trim().toLowerCase() === initialOfferingName.trim().toLowerCase()
      );
      setSelectedOfferingId(match ? match.id : '');
    } else if (offerings.length === 1) {
      setSelectedOfferingId(offerings[0].id);
    } else {
      setSelectedOfferingId('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialName, initialPhone, initialOfferingName]);

  if (!open) return null;

  const handleQuickCreateOffering = () => {
    const trimmed = newOffName.trim();
    if (!trimmed) return;
    const price = parseBRLInput(newOffPrice);
    const created = onCreateOffering({
      name: trimmed,
      category: newOffCategory,
      defaultPrice: price > 0 ? price : undefined,
    });
    setSelectedOfferingId(created.id);
    setNewOffName('');
    setNewOffPrice('');
    setAddingOffering(false);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const chosen = offerings.find((o) => o.id === selectedOfferingId);
    onSave({
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim() || undefined,
      offeringId: chosen?.id,
      offeringName: chosen?.name,
      enrolledDate: getTodayBR(),
      notes: notes.trim() || undefined,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-student-title"
    >
      <div className="animate-fade-in my-auto w-full max-w-md rounded-3xl border border-[#E2BD6B]/25 bg-[#0c0c10]/96 p-6 shadow-[0_24px_80px_rgba(0,0,0,0.85),0_0_40px_rgba(200,164,93,0.12)]">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#C8A45D]/18 text-[#F4D88D] shadow-[0_0_18px_rgba(200,164,93,0.28)]">
              <GraduationCap className="h-5 w-5" />
            </span>
            <div>
              <h3 id="quick-student-title" className="text-base font-bold text-white">
                Novo aluno
              </h3>
              <p className="text-xs text-[#A1A1AA]">
                Cadastre o aluno e vincule ao curso ou treinamento
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar cadastro de aluno"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 text-[#A1A1AA] transition-all hover:border-[#E2BD6B]/50 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="qs-name" className="mb-1.5 block text-xs font-medium text-[#E4E4E7]">
              Nome do aluno *
            </label>
            <input
              id="qs-name"
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Ana Paula Costa"
              className="input-tech w-full px-4 py-2.5 text-sm"
            />
          </div>

          {/* Offering / Course / Training Selector */}
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label htmlFor="qs-offering" className="block text-xs font-medium text-[#E4E4E7]">
                Aluno de quê? (curso, treinamento ou produto)
              </label>
              <button
                type="button"
                onClick={() => setAddingOffering((prev) => !prev)}
                className="flex items-center gap-1 rounded-full border border-[#E2BD6B]/40 bg-[#C8A45D]/12 px-2.5 py-0.5 text-[11px] font-semibold text-[#F4D88D] transition-all hover:bg-[#C8A45D]/22"
              >
                {!addingOffering && <Plus className="h-3 w-3" />}
                <span>{addingOffering ? 'Fechar' : 'Novo curso'}</span>
              </button>
            </div>

            {!addingOffering ? (
              <select
                id="qs-offering"
                value={selectedOfferingId}
                onChange={(e) => setSelectedOfferingId(e.target.value)}
                className="input-tech w-full px-4 py-2.5 text-sm"
              >
                <option value="">
                  {offerings.length === 0
                    ? 'Nenhum curso cadastrado ainda (clique em + Novo curso)'
                    : 'Selecione o treinamento, curso ou produto...'}
                </option>
                {offerings.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                    {o.category ? ` (${o.category})` : ''}
                  </option>
                ))}
              </select>
            ) : (
              <div className="space-y-2.5 rounded-2xl border border-[#E2BD6B]/30 bg-[#C8A45D]/[0.06] p-3.5">
                <p className="text-[11px] font-semibold text-[#F4D88D]">
                  Cadastrar novo curso, treinamento ou produto
                </p>
                <input
                  type="text"
                  value={newOffName}
                  onChange={(e) => setNewOffName(e.target.value)}
                  placeholder="Ex: Treinamento Elite, Curso Vendas 360..."
                  className="input-tech w-full px-3.5 py-2 text-xs"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={newOffCategory}
                    onChange={(e) => setNewOffCategory(e.target.value)}
                    aria-label="Categoria do curso ou produto"
                    className="input-tech w-full px-3 py-2 text-xs"
                  >
                    {OFFERING_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={newOffPrice}
                    onChange={(e) => setNewOffPrice(e.target.value)}
                    placeholder="Valor R$ (opcional)"
                    className="input-tech w-full px-3 py-2 font-mono text-xs tabular-nums"
                  />
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleQuickCreateOffering}
                    disabled={!newOffName.trim()}
                    className="btn-glow-green px-4 py-1.5 text-xs font-bold disabled:opacity-40"
                  >
                    Salvar e selecionar
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="qs-phone" className="mb-1.5 block text-xs font-medium text-[#E4E4E7]">
                Telefone ou WhatsApp
              </label>
              <input
                id="qs-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="(11) 99999-9999"
                className="input-tech w-full px-4 py-2.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="qs-email" className="mb-1.5 block text-xs font-medium text-[#E4E4E7]">
                E-mail (opcional)
              </label>
              <input
                id="qs-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="email@aluno.com"
                className="input-tech w-full px-4 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="qs-notes" className="mb-1.5 block text-xs font-medium text-[#E4E4E7]">
              Observações
            </label>
            <textarea
              id="qs-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Turma, origem, detalhes da matrícula..."
              className="w-full rounded-2xl border border-white/10 bg-[#070709] px-4 py-2.5 text-sm text-white placeholder-[#52525B] outline-none transition-all focus:border-[#E2BD6B]/70 focus:shadow-[0_0_0_3px_rgba(200,164,93,0.18)]"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="btn-glow-glass px-5 py-2.5 text-sm font-medium"
            >
              Cancelar
            </button>
            <button type="submit" className="btn-glow-gold px-6 py-2.5 text-sm font-bold">
              Cadastrar aluno
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
