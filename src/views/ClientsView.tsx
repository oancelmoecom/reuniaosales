import { useMemo, useState, type FormEvent } from 'react';
import {
  BookOpen,
  CalendarPlus,
  Edit2,
  ExternalLink,
  GraduationCap,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  OFFERING_CATEGORIES,
  type Client,
  type Meeting,
  type Offering,
} from '../types';
import { formatDateBR, getTodayBR } from '../utils/dateUtils';
import { buildWhatsAppUrl, formatBRL, parseBRLInput } from '../utils/financeUtils';

interface ClientsViewProps {
  clients: Client[];
  offerings: Offering[];
  meetings: Meeting[];
  onSaveClient: (client: {
    id?: string;
    name: string;
    phone: string;
    email?: string;
    offeringId?: string;
    offeringName?: string;
    enrolledDate?: string;
    notes?: string;
  }) => void;
  onDeleteClient: (client: Client) => void;
  onSaveOffering: (offering: {
    id?: string;
    name: string;
    category?: string;
    defaultPrice?: number;
  }) => Offering | void;
  onDeleteOffering: (offering: Offering) => void;
  onScheduleForClient: (client: Client) => void;
}

export function ClientsView({
  clients,
  offerings,
  meetings,
  onSaveClient,
  onDeleteClient,
  onSaveOffering,
  onDeleteOffering,
  onScheduleForClient,
}: ClientsViewProps) {
  const [activeTab, setActiveTab] = useState<'alunos' | 'ofertas'>('alunos');
  const [search, setSearch] = useState('');
  const [offeringFilter, setOfferingFilter] = useState<string>('todos');

  // Student modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Client | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [offeringId, setOfferingId] = useState('');
  const [enrolledDate, setEnrolledDate] = useState(getTodayBR());
  const [notes, setNotes] = useState('');

  // Offering modal state
  const [offModalOpen, setOffModalOpen] = useState(false);
  const [editingOff, setEditingOff] = useState<Offering | null>(null);
  const [offName, setOffName] = useState('');
  const [offCategory, setOffCategory] = useState('Treinamento');
  const [offPriceStr, setOffPriceStr] = useState('');

  const offeringMap = useMemo(() => {
    const map = new Map<string, Offering>();
    for (const o of offerings) map.set(o.id, o);
    return map;
  }, [offerings]);

  const studentCountByOffering = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of clients) {
      if (c.offeringId) {
        map.set(c.offeringId, (map.get(c.offeringId) || 0) + 1);
      }
    }
    return map;
  }, [clients]);

  const statsByStudentName = useMemo(() => {
    const map = new Map<
      string,
      { meetings: number; sales: number; realized: number }
    >();
    for (const m of meetings) {
      const key = m.clientName.trim().toLowerCase();
      const prev = map.get(key) || { meetings: 0, sales: 0, realized: 0 };
      prev.meetings += 1;
      if (m.saleOutcome === 'realizada' || m.saleOutcome === 'realizada_diferente') {
        prev.sales += 1;
        prev.realized += m.actualValue ?? 0;
      }
      map.set(key, prev);
    }
    return map;
  }, [meetings]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clients
      .filter((c) => {
        if (offeringFilter === 'sem_curso') {
          if (c.offeringId || c.offeringName) return false;
        } else if (offeringFilter !== 'todos') {
          if (c.offeringId !== offeringFilter) return false;
        }
        if (!q) return true;
        const offLabel = c.offeringId ? offeringMap.get(c.offeringId)?.name || c.offeringName || '' : c.offeringName || '';
        return `${c.name} ${c.phone} ${c.email || ''} ${offLabel}`
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  }, [clients, search, offeringFilter, offeringMap]);

  const openCreateStudent = () => {
    setEditing(null);
    setName('');
    setPhone('');
    setEmail('');
    setOfferingId(offerings.length === 1 ? offerings[0].id : '');
    setEnrolledDate(getTodayBR());
    setNotes('');
    setModalOpen(true);
  };

  const openEditStudent = (c: Client) => {
    setEditing(c);
    setName(c.name);
    setPhone(c.phone);
    setEmail(c.email || '');
    setOfferingId(c.offeringId || '');
    setEnrolledDate(c.enrolledDate || c.createdAt.slice(0, 10) || getTodayBR());
    setNotes(c.notes || '');
    setModalOpen(true);
  };

  const handleSubmitStudent = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const chosen = offerings.find((o) => o.id === offeringId);
    onSaveClient({
      id: editing?.id,
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim() || undefined,
      offeringId: chosen?.id,
      offeringName: chosen?.name,
      enrolledDate: enrolledDate || getTodayBR(),
      notes: notes.trim() || undefined,
    });
    setModalOpen(false);
  };

  const openCreateOffering = () => {
    setEditingOff(null);
    setOffName('');
    setOffCategory('Treinamento');
    setOffPriceStr('');
    setOffModalOpen(true);
  };

  const openEditOffering = (o: Offering) => {
    setEditingOff(o);
    setOffName(o.name);
    setOffCategory(o.category || 'Treinamento');
    setOffPriceStr(o.defaultPrice ? o.defaultPrice.toFixed(2).replace('.', ',') : '');
    setOffModalOpen(true);
  };

  const handleSubmitOffering = (e: FormEvent) => {
    e.preventDefault();
    if (!offName.trim()) return;
    const price = parseBRLInput(offPriceStr);
    onSaveOffering({
      id: editingOff?.id,
      name: offName.trim(),
      category: offCategory,
      defaultPrice: price > 0 ? price : undefined,
    });
    setOffModalOpen(false);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-wider text-[#F0CF7E]">
            Gestão de Alunos e Ofertas
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-white lg:text-3xl">
            Alunos cadastrados
          </h1>
          <p className="mt-1 text-xs text-[#A1A1AA] tabular-nums">
            {clients.length} aluno(s) · {offerings.length} curso(s) / produto(s) cadastrado(s)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={openCreateOffering}
            className="btn-glow-glass flex items-center gap-2 px-4 py-2.5 text-sm font-semibold whitespace-nowrap"
          >
            <BookOpen className="h-4 w-4 text-[#F0CF7E]" />
            <span>Novo curso / produto</span>
          </button>

          <button
            type="button"
            onClick={openCreateStudent}
            className="btn-glow-gold flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-bold whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>Novo aluno</span>
          </button>
        </div>
      </div>

      {/* Sub-navigation pill tabs */}
      <div className="inline-flex flex-wrap items-center gap-1 rounded-full border border-white/10 bg-[#0b0b0f]/90 p-1.5 backdrop-blur-md">
        <button
          type="button"
          onClick={() => setActiveTab('alunos')}
          className={`flex items-center gap-2 rounded-full px-5 py-2 text-xs font-semibold transition-all whitespace-nowrap ${
            activeTab === 'alunos'
              ? 'btn-glow-gold'
              : 'text-[#A1A1AA] hover:text-white'
          }`}
        >
          <GraduationCap className="h-3.5 w-3.5" />
          <span>Alunos ({clients.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('ofertas')}
          className={`flex items-center gap-2 rounded-full px-5 py-2 text-xs font-semibold transition-all whitespace-nowrap ${
            activeTab === 'ofertas'
              ? 'btn-glow-gold'
              : 'text-[#A1A1AA] hover:text-white'
          }`}
        >
          <BookOpen className="h-3.5 w-3.5" />
          <span>Meus cursos e produtos ({offerings.length})</span>
        </button>
      </div>

      {activeTab === 'alunos' ? (
        <>
          {/* Search + Course Filter */}
          <div className="card-tech flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E8E99]" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar aluno por nome, curso ou WhatsApp..."
                className="input-tech w-full py-2 pl-10 pr-4 text-xs"
              />
            </div>

            <select
              value={offeringFilter}
              onChange={(e) => setOfferingFilter(e.target.value)}
              aria-label="Filtrar alunos por curso ou produto"
              className="input-tech px-4 py-2 text-xs sm:w-64"
            >
              <option value="todos">Todos os cursos / produtos</option>
              {offerings.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name} ({studentCountByOffering.get(o.id) || 0})
                </option>
              ))}
              <option value="sem_curso">Sem curso vinculado</option>
            </select>
          </div>

          {/* Students Table */}
          <div className="card-tech overflow-hidden">
            {filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-14 px-4 text-center">
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#C8A45D]/14 text-[#F0CF7E] shadow-[0_0_24px_rgba(200,164,93,0.2)]">
                  <GraduationCap className="h-6 w-6" />
                </span>
                <p className="mt-4 text-sm font-semibold text-white">
                  Nenhum aluno encontrado
                </p>
                <p className="mt-1 max-w-sm text-xs text-[#A1A1AA]">
                  Cadastre seus treinamentos ou cursos e adicione cada aluno logo após a reunião.
                </p>
                <button
                  type="button"
                  onClick={openCreateStudent}
                  className="btn-glow-gold mt-5 flex items-center gap-2 px-5 py-2.5 text-xs font-bold"
                >
                  <Plus className="h-4 w-4" />
                  <span>Cadastrar primeiro aluno</span>
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[780px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/10 bg-black/40 text-[11px] font-semibold text-[#A1A1AA]">
                      <th className="px-5 py-3.5">Aluno</th>
                      <th className="px-4 py-3.5">Curso / Treinamento</th>
                      <th className="px-4 py-3.5">Telefone / WhatsApp</th>
                      <th className="px-4 py-3.5 text-right">Reuniões</th>
                      <th className="px-4 py-3.5 text-right">Vendas</th>
                      <th className="px-4 py-3.5 text-right">Total pago</th>
                      <th className="px-5 py-3.5 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/6">
                    {filtered.map((c) => {
                      const st = statsByStudentName.get(c.name.trim().toLowerCase()) || {
                        meetings: 0,
                        sales: 0,
                        realized: 0,
                      };
                      const off = c.offeringId ? offeringMap.get(c.offeringId) : undefined;
                      const offLabel = off?.name || c.offeringName;
                      const waUrl = c.phone ? buildWhatsAppUrl(c.phone) : '';
                      return (
                        <tr key={c.id} className="transition-colors hover:bg-white/[0.03]">
                          <td className="px-5 py-3.5">
                            <p className="font-semibold text-white">{c.name}</p>
                            {(c.email || c.enrolledDate) && (
                              <p className="text-[11px] text-[#8E8E99]">
                                {[
                                  c.email,
                                  c.enrolledDate ? `Entrada: ${formatDateBR(c.enrolledDate)}` : '',
                                ]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3.5">
                            {offLabel ? (
                              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E2BD6B]/35 bg-[#C8A45D]/14 px-3 py-1 text-[11px] font-semibold text-[#F4D88D]">
                                <BookOpen className="h-3 w-3 shrink-0" />
                                <span className="truncate max-w-[180px]">{offLabel}</span>
                              </span>
                            ) : (
                              <span className="text-[#71717A]">Não definido</span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 font-mono text-[#D4D4D8] tabular-nums">
                            {c.phone || '—'}
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono text-white tabular-nums">
                            {st.meetings}
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono text-[#2FF383] tabular-nums">
                            {st.sales}
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono font-semibold text-white tabular-nums">
                            {formatBRL(st.realized)}
                          </td>
                          <td className="px-5 py-3.5">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => onScheduleForClient(c)}
                                title="Agendar reunião"
                                aria-label={`Agendar reunião para ${c.name}`}
                                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-[#A1A1AA] hover:border-[#E2BD6B]/50 hover:text-[#F4D88D]"
                              >
                                <CalendarPlus className="h-3.5 w-3.5" />
                              </button>
                              {waUrl && (
                                <a
                                  href={waUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="WhatsApp"
                                  aria-label={`WhatsApp de ${c.name}`}
                                  className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-[#A1A1AA] hover:border-[#22E574]/50 hover:text-[#2FF383]"
                                >
                                  <ExternalLink className="h-3.5 w-3.5" />
                                </a>
                              )}
                              <button
                                type="button"
                                onClick={() => openEditStudent(c)}
                                title="Editar aluno"
                                aria-label={`Editar aluno ${c.name}`}
                                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-[#A1A1AA] hover:border-white/30 hover:text-white"
                              >
                                <Edit2 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteClient(c)}
                                title="Excluir aluno"
                                aria-label={`Excluir aluno ${c.name}`}
                                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-[#A1A1AA] hover:border-[#FF4D5E]/50 hover:text-[#FF5F6E]"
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
        </>
      ) : (
        /* Tab 2: Meus cursos e produtos */
        <div className="space-y-4">
          {offerings.length === 0 ? (
            <div className="card-tech flex flex-col items-center justify-center py-14 px-4 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#C8A45D]/14 text-[#F0CF7E] shadow-[0_0_24px_rgba(200,164,93,0.2)]">
                <BookOpen className="h-6 w-6" />
              </span>
              <p className="mt-4 text-base font-semibold text-white">
                Nenhum curso ou produto cadastrado
              </p>
              <p className="mt-1 max-w-md text-xs text-[#A1A1AA]">
                Cadastre aqui tudo o que você vende — treinamentos, cursos, mentorias ou consultorias — para selecionar rapidamente ao cadastrar novos alunos.
              </p>
              <button
                type="button"
                onClick={openCreateOffering}
                className="btn-glow-gold mt-5 flex items-center gap-2 px-6 py-2.5 text-sm font-bold"
              >
                <Plus className="h-4 w-4" />
                <span>Cadastrar primeiro curso / produto</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {offerings.map((o) => {
                const count = studentCountByOffering.get(o.id) || 0;
                return (
                  <div
                    key={o.id}
                    className="card-tech flex flex-col justify-between p-5 transition-all hover:-translate-y-0.5 hover:border-[#E2BD6B]/45"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="rounded-full border border-[#E2BD6B]/30 bg-[#C8A45D]/14 px-3 py-0.5 text-[11px] font-semibold text-[#F4D88D]">
                          {o.category || 'Produto'}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditOffering(o)}
                            aria-label={`Editar ${o.name}`}
                            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-[#A1A1AA] hover:border-white/30 hover:text-white"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteOffering(o)}
                            aria-label={`Excluir ${o.name}`}
                            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-[#A1A1AA] hover:border-[#FF4D5E]/50 hover:text-[#FF5F6E]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      <h3 className="mt-3 text-lg font-bold text-white">{o.name}</h3>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-3.5 text-xs">
                      <span className="flex items-center gap-1.5 text-[#A1A1AA]">
                        <GraduationCap className="h-4 w-4 text-[#2FF383]" />
                        <strong className="font-mono text-white tabular-nums">{count}</strong>{' '}
                        {count === 1 ? 'aluno' : 'alunos'}
                      </span>
                      <span className="font-mono font-semibold text-[#F4D88D] tabular-nums">
                        {o.defaultPrice ? formatBRL(o.defaultPrice) : 'Preço livre'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Create/Edit Student Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
        >
          <div className="animate-fade-in my-auto w-full max-w-md rounded-3xl border border-[#E2BD6B]/25 bg-[#0c0c10]/96 p-6 shadow-[0_24px_80px_rgba(0,0,0,0.85)]">
            <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
              <h3 className="text-base font-bold text-white">
                {editing ? 'Editar aluno' : 'Novo aluno'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Fechar modal de aluno"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 text-[#A1A1AA] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitStudent} className="mt-4 space-y-3.5">
              <div>
                <label htmlFor="stu-name" className="mb-1.5 block text-xs font-medium text-[#E4E4E7]">
                  Nome do aluno *
                </label>
                <input
                  id="stu-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="input-tech w-full px-4 py-2.5 text-sm"
                />
              </div>

              <div>
                <label htmlFor="stu-offering" className="mb-1.5 block text-xs font-medium text-[#E4E4E7]">
                  Aluno de quê? (curso, treinamento ou produto)
                </label>
                <select
                  id="stu-offering"
                  value={offeringId}
                  onChange={(e) => setOfferingId(e.target.value)}
                  className="input-tech w-full px-4 py-2.5 text-sm"
                >
                  <option value="">
                    {offerings.length === 0
                      ? 'Nenhum curso/produto cadastrado'
                      : 'Selecione um curso ou treinamento...'}
                  </option>
                  {offerings.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name} {o.category ? `(${o.category})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="stu-phone" className="mb-1.5 block text-xs font-medium text-[#E4E4E7]">
                    Telefone ou WhatsApp
                  </label>
                  <input
                    id="stu-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="(11) 99999-9999"
                    className="input-tech w-full px-4 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="stu-date" className="mb-1.5 block text-xs font-medium text-[#E4E4E7]">
                    Data de entrada
                  </label>
                  <input
                    id="stu-date"
                    type="date"
                    value={enrolledDate}
                    onChange={(e) => setEnrolledDate(e.target.value)}
                    className="input-tech w-full px-4 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="stu-email" className="mb-1.5 block text-xs font-medium text-[#E4E4E7]">
                  E-mail (opcional)
                </label>
                <input
                  id="stu-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input-tech w-full px-4 py-2.5 text-sm"
                />
              </div>

              <div>
                <label htmlFor="stu-notes" className="mb-1.5 block text-xs font-medium text-[#E4E4E7]">
                  Observações
                </label>
                <textarea
                  id="stu-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-2xl border border-white/10 bg-[#070709] px-4 py-2.5 text-sm text-white outline-none focus:border-[#E2BD6B]/70"
                />
              </div>

              <div className="flex justify-end gap-2.5 border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="btn-glow-glass px-5 py-2.5 text-sm font-medium"
                >
                  Cancelar
                </button>
                <button type="submit" className="btn-glow-gold px-6 py-2.5 text-sm font-bold">
                  Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create/Edit Offering Modal */}
      {offModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
        >
          <div className="animate-fade-in w-full max-w-md rounded-3xl border border-[#E2BD6B]/25 bg-[#0c0c10]/96 p-6 shadow-[0_24px_80px_rgba(0,0,0,0.85)]">
            <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
              <div className="flex items-center gap-2.5">
                <BookOpen className="h-5 w-5 text-[#F4D88D]" />
                <h3 className="text-base font-bold text-white">
                  {editingOff ? 'Editar curso / produto' : 'Novo curso / produto'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setOffModalOpen(false)}
                aria-label="Fechar modal de curso ou produto"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 text-[#A1A1AA] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitOffering} className="mt-4 space-y-4">
              <div>
                <label htmlFor="off-name" className="mb-1.5 block text-xs font-medium text-[#E4E4E7]">
                  Nome do treinamento, curso ou produto *
                </label>
                <input
                  id="off-name"
                  type="text"
                  required
                  autoFocus
                  value={offName}
                  onChange={(e) => setOffName(e.target.value)}
                  placeholder="Ex: Treinamento Elite, Curso Vendas 360..."
                  className="input-tech w-full px-4 py-2.5 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="off-cat" className="mb-1.5 block text-xs font-medium text-[#E4E4E7]">
                    Tipo
                  </label>
                  <select
                    id="off-cat"
                    value={offCategory}
                    onChange={(e) => setOffCategory(e.target.value)}
                    className="input-tech w-full px-4 py-2.5 text-sm"
                  >
                    {OFFERING_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="off-price" className="mb-1.5 block text-xs font-medium text-[#E4E4E7]">
                    Valor padrão (R$)
                  </label>
                  <input
                    id="off-price"
                    type="text"
                    inputMode="decimal"
                    value={offPriceStr}
                    onChange={(e) => setOffPriceStr(e.target.value)}
                    placeholder="Opcional"
                    className="input-tech w-full px-4 py-2.5 font-mono text-sm tabular-nums"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2.5 border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={() => setOffModalOpen(false)}
                  className="btn-glow-glass px-5 py-2.5 text-sm font-medium"
                >
                  Cancelar
                </button>
                <button type="submit" className="btn-glow-gold px-6 py-2.5 text-sm font-bold">
                  Salvar curso / produto
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
