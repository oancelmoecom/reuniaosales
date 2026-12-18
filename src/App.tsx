import { useCallback, useEffect, useState } from 'react';
import { AuthScreen } from './components/AuthScreen';
import { ConfirmDialog } from './components/ConfirmDialog';
import { MeetingModal } from './components/MeetingModal';
import { QuickClientModal } from './components/QuickClientModal';
import { SaleOutcomeModal } from './components/SaleOutcomeModal';
import { Sidebar } from './components/Sidebar';
import { Toast, type ToastMessage } from './components/Toast';
import {
  type AppDataState,
  type AuditLogEntry,
  type Client,
  type FinancialTransaction,
  type Meeting,
  type MeetingStatus,
  type NavPage,
  type Offering,
  type TransactionType,
  type UserProfile,
} from './types';
import {
  createEmptyAppData,
  getActiveSessionUser,
  loadUserData,
  saveUserData,
  setActiveSessionUser,
} from './utils/authUtils';
import { generateId } from './utils/financeUtils';
import type { ParsedICSEvent } from './utils/icsUtils';
import { AgendaView } from './views/AgendaView';
import { ClientsView } from './views/ClientsView';
import { DashboardView } from './views/DashboardView';
import { FinanceView } from './views/FinanceView';
import { MeetingsView } from './views/MeetingsView';
import { ReportsView } from './views/ReportsView';
import { SalesView } from './views/SalesView';
import { SettingsView } from './views/SettingsView';

function makeAudit(
  action: string,
  entity: AuditLogEntry['entity'],
  description: string,
  previousValue?: number,
  newValue?: number
): AuditLogEntry {
  return {
    id: generateId('log'),
    timestamp: new Date().toISOString(),
    action,
    entity,
    description,
    previousValue,
    newValue,
  };
}

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(() => getActiveSessionUser());
  const [data, setData] = useState<AppDataState>(() => {
    const u = getActiveSessionUser();
    return u ? loadUserData(u.id) : createEmptyAppData();
  });

  const [activePage, setActivePage] = useState<NavPage>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Meeting modal state
  const [meetingModalOpen, setMeetingModalOpen] = useState(false);
  const [editingMeeting, setEditingMeeting] = useState<Meeting | null>(null);
  const [meetingModalDate, setMeetingModalDate] = useState<string | undefined>(undefined);
  const [meetingModalStartTime, setMeetingModalStartTime] = useState<string | undefined>(undefined);
  const [meetingModalClient, setMeetingModalClient] = useState<{ name: string; phone: string } | null>(null);

  // Sale outcome modal state
  const [saleOutcomeMeeting, setSaleOutcomeMeeting] = useState<Meeting | null>(null);

  // Quick student modal state
  const [quickClientOpen, setQuickClientOpen] = useState(false);
  const [quickStudentPrefill, setQuickStudentPrefill] = useState<{
    name?: string;
    phone?: string;
    offeringName?: string;
  } | null>(null);

  // Confirmation dialog state
  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    description: string;
    confirmLabel: string;
    destructive: boolean;
    onConfirm: () => void;
  } | null>(null);

  // Toast state
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const notify = useCallback((text: string, tone: 'success' | 'error' | 'info' = 'success') => {
    const id = generateId('tst');
    setToast({ id, text, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3600);
  }, []);

  // Auto-save whenever data changes for the authenticated user
  useEffect(() => {
    if (user) {
      saveUserData(user.id, data);
    }
  }, [user, data]);

  const handleAuthenticated = (authenticatedUser: UserProfile) => {
    setUser(authenticatedUser);
    setData(loadUserData(authenticatedUser.id));
    setActivePage('dashboard');
  };

  const handleLogout = () => {
    setActiveSessionUser(null);
    setUser(null);
    setData(createEmptyAppData());
  };

  // --- Meeting CRUD ---
  const openNewMeetingModal = (date?: string, startTime?: string, client?: { name: string; phone: string }) => {
    setEditingMeeting(null);
    setMeetingModalDate(date);
    setMeetingModalStartTime(startTime);
    setMeetingModalClient(client || null);
    setMeetingModalOpen(true);
  };

  const openEditMeetingModal = (meeting: Meeting) => {
    setEditingMeeting(meeting);
    setMeetingModalDate(meeting.date);
    setMeetingModalStartTime(meeting.startTime);
    setMeetingModalClient(null);
    setMeetingModalOpen(true);
  };

  const handleSaveMeeting = (payload: {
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
  }) => {
    const now = new Date().toISOString();

    setData((prev) => {
      // Auto-register client if not exists (by case-insensitive name)
      const clientKey = payload.clientName.trim().toLowerCase();
      let existingClient = prev.clients.find((c) => c.name.trim().toLowerCase() === clientKey);
      let nextClients = prev.clients;
      if (!existingClient) {
        existingClient = {
          id: generateId('cli'),
          name: payload.clientName.trim(),
          phone: payload.clientPhone.trim(),
          createdAt: now,
          updatedAt: now,
        };
        nextClients = [...prev.clients, existingClient];
      } else if (payload.clientPhone && !existingClient.phone) {
        nextClients = prev.clients.map((c) =>
          c.id === existingClient!.id ? { ...c, phone: payload.clientPhone.trim(), updatedAt: now } : c
        );
      }

      if (payload.id) {
        const old = prev.meetings.find((m) => m.id === payload.id);
        const updatedMeeting: Meeting = old
          ? {
              ...old,
              clientId: existingClient.id,
              clientName: payload.clientName.trim(),
              clientPhone: payload.clientPhone.trim(),
              date: payload.date,
              startTime: payload.startTime,
              endTime: payload.endTime,
              product: payload.product.trim(),
              expectedValue: payload.expectedValue,
              notes: payload.notes.trim(),
              status: payload.status,
              updatedAt: now,
            }
          : {
              id: payload.id,
              clientId: existingClient.id,
              clientName: payload.clientName.trim(),
              clientPhone: payload.clientPhone.trim(),
              date: payload.date,
              startTime: payload.startTime,
              endTime: payload.endTime,
              product: payload.product.trim(),
              expectedValue: payload.expectedValue,
              notes: payload.notes.trim(),
              status: payload.status,
              saleOutcome: 'pendente',
              createdAt: now,
              updatedAt: now,
            };

        const audit = makeAudit(
          'Reunião editada',
          'reuniao',
          `Reunião atualizada: ${updatedMeeting.clientName} (${updatedMeeting.date} ${updatedMeeting.startTime})`,
          old?.expectedValue,
          updatedMeeting.expectedValue
        );

        return {
          ...prev,
          clients: nextClients,
          meetings: prev.meetings.map((m) => (m.id === payload.id ? updatedMeeting : m)),
          auditLog: [audit, ...prev.auditLog],
        };
      }

      const newMeeting: Meeting = {
        id: generateId('mtg'),
        clientId: existingClient.id,
        clientName: payload.clientName.trim(),
        clientPhone: payload.clientPhone.trim(),
        date: payload.date,
        startTime: payload.startTime,
        endTime: payload.endTime,
        product: payload.product.trim(),
        expectedValue: payload.expectedValue,
        notes: payload.notes.trim(),
        status: payload.status,
        saleOutcome: 'pendente',
        source: 'manual',
        createdAt: now,
        updatedAt: now,
      };

      const audit = makeAudit(
        'Reunião criada',
        'reuniao',
        `Agendada reunião com ${newMeeting.clientName} em ${newMeeting.date} às ${newMeeting.startTime}`,
        undefined,
        newMeeting.expectedValue
      );

      return {
        ...prev,
        clients: nextClients,
        meetings: [...prev.meetings, newMeeting],
        auditLog: [audit, ...prev.auditLog],
      };
    });

    notify(payload.id ? 'Reunião atualizada com sucesso.' : 'Reunião agendada com sucesso.');
  };

  const requestDeleteMeeting = (meeting: Meeting) => {
    setConfirmState({
      open: true,
      title: 'Excluir reunião?',
      description: `Deseja realmente excluir a reunião com ${meeting.clientName} (${meeting.date.split('-').reverse().join('/')} às ${meeting.startTime})? Caso exista uma venda vinculada, o registro financeiro também será removido.`,
      confirmLabel: 'Excluir',
      destructive: true,
      onConfirm: () => {
        setData((prev) => ({
          ...prev,
          meetings: prev.meetings.filter((m) => m.id !== meeting.id),
          transactions: prev.transactions.filter((t) => t.meetingId !== meeting.id),
          auditLog: [
            makeAudit(
              'Reunião excluída',
              'reuniao',
              `Excluída reunião com ${meeting.clientName}`,
              meeting.actualValue ?? meeting.expectedValue,
              0
            ),
            ...prev.auditLog,
          ],
        }));
        setMeetingModalOpen(false);
        setConfirmState(null);
        notify('Reunião excluída.', 'info');
      },
    });
  };

  // --- 3-Option Sale Outcome (Strict single-record guarantee, never double-counts) ---
  const handleConfirmSaleOutcome = (payload: {
    meetingId: string;
    outcome: 'realizada' | 'realizada_diferente' | 'nao_realizada';
    actualValue?: number;
    saleClosedDate: string;
    lossReason?: string;
    openRegisterStudent?: boolean;
  }) => {
    const now = new Date().toISOString();
    const targetForPrefill = data.meetings.find((m) => m.id === payload.meetingId);

    setData((prev) => {
      const target = prev.meetings.find((m) => m.id === payload.meetingId);
      if (!target) return prev;

      const updatedMeeting: Meeting = {
        ...target,
        status: 'realizada',
        saleOutcome: payload.outcome,
        actualValue: payload.outcome === 'nao_realizada' ? undefined : payload.actualValue,
        saleClosedDate: payload.saleClosedDate,
        lossReason: payload.outcome === 'nao_realizada' ? payload.lossReason : undefined,
        updatedAt: now,
      };

      // Maintain 1-to-1 mirrored transaction linked by meetingId (updates existing instead of duplicating)
      let nextTransactions = prev.transactions;
      const existingTx = prev.transactions.find(
        (t) => t.type === 'venda' && t.meetingId === target.id
      );

      if (payload.outcome === 'nao_realizada') {
        nextTransactions = prev.transactions.filter(
          (t) => !(t.type === 'venda' && t.meetingId === target.id)
        );
      } else {
        const finalVal = payload.actualValue ?? target.expectedValue;
        const desc = `Venda: ${target.clientName}${target.product ? ` — ${target.product}` : ''}`;
        if (existingTx) {
          nextTransactions = prev.transactions.map((t) =>
            t.id === existingTx.id
              ? { ...t, description: desc, amount: finalVal, date: payload.saleClosedDate, updatedAt: now }
              : t
          );
        } else {
          nextTransactions = [
            ...prev.transactions,
            {
              id: generateId('tx'),
              description: desc,
              amount: finalVal,
              date: payload.saleClosedDate,
              category: 'Vendas',
              type: 'venda',
              meetingId: target.id,
              createdAt: now,
              updatedAt: now,
            },
          ];
        }
      }

      const auditDesc =
        payload.outcome === 'realizada'
          ? `Venda confirmada pelo previsto (${target.clientName})`
          : payload.outcome === 'realizada_diferente'
          ? `Venda confirmada com valor ajustado (${target.clientName})`
          : `Venda marcada como não realizada (${target.clientName}): ${payload.lossReason || ''}`;

      return {
        ...prev,
        meetings: prev.meetings.map((m) => (m.id === target.id ? updatedMeeting : m)),
        transactions: nextTransactions,
        auditLog: [
          makeAudit(
            payload.outcome === 'nao_realizada' ? 'Venda não realizada' : 'Venda confirmada',
            'venda',
            auditDesc,
            target.actualValue ?? target.expectedValue,
            payload.outcome === 'nao_realizada' ? 0 : payload.actualValue
          ),
          ...prev.auditLog,
        ],
      };
    });

    if (payload.outcome === 'nao_realizada') {
      notify('Registrado como venda não realizada.', 'info');
    } else {
      notify('Venda confirmada! Curva de vendas e indicadores atualizados.', 'success');
      if (payload.openRegisterStudent && targetForPrefill) {
        setQuickStudentPrefill({
          name: targetForPrefill.clientName,
          phone: targetForPrefill.clientPhone,
          offeringName: targetForPrefill.product,
        });
        setQuickClientOpen(true);
      }
    }
  };

  // --- Quick Approve / Reject / Cancel handlers ---
  const handleQuickRejectSale = (meeting: Meeting) => {
    handleConfirmSaleOutcome({
      meetingId: meeting.id,
      outcome: 'nao_realizada',
      saleClosedDate: meeting.date,
      lossReason: 'Não vendeu',
    });
  };

  const handleQuickCancelMeeting = (meeting: Meeting) => {
    const now = new Date().toISOString();
    setData((prev) => ({
      ...prev,
      meetings: prev.meetings.map((m) =>
        m.id === meeting.id ? { ...m, status: 'cancelada', updatedAt: now } : m
      ),
      transactions: prev.transactions.filter(
        (t) => !(t.type === 'venda' && t.meetingId === meeting.id)
      ),
      auditLog: [
        makeAudit(
          'Reunião cancelada',
          'reuniao',
          `Reunião cancelada: ${meeting.clientName} (${meeting.date} às ${meeting.startTime})`,
          meeting.actualValue ?? meeting.expectedValue,
          0
        ),
        ...prev.auditLog,
      ],
    }));
    notify('Reunião cancelada.', 'info');
  };

  // --- Offering (Curso / Treinamento / Produto) CRUD ---
  const handleSaveOffering = (payload: {
    id?: string;
    name: string;
    category?: string;
    defaultPrice?: number;
  }): Offering => {
    const now = new Date().toISOString();
    if (payload.id) {
      const updated: Offering = {
        id: payload.id,
        name: payload.name.trim(),
        category: payload.category,
        defaultPrice: payload.defaultPrice,
        createdAt: now,
        updatedAt: now,
      };
      setData((prev) => ({
        ...prev,
        offerings: prev.offerings.map((o) =>
          o.id === payload.id
            ? {
                ...o,
                name: payload.name.trim(),
                category: payload.category,
                defaultPrice: payload.defaultPrice,
                updatedAt: now,
              }
            : o
        ),
        clients: prev.clients.map((c) =>
          c.offeringId === payload.id ? { ...c, offeringName: payload.name.trim() } : c
        ),
        auditLog: [
          makeAudit('Curso/produto atualizado', 'produto', `Atualizado: ${payload.name.trim()}`),
          ...prev.auditLog,
        ],
      }));
      notify('Curso / produto atualizado.');
      return updated;
    }

    const created: Offering = {
      id: generateId('off'),
      name: payload.name.trim(),
      category: payload.category,
      defaultPrice: payload.defaultPrice,
      createdAt: now,
      updatedAt: now,
    };
    setData((prev) => ({
      ...prev,
      offerings: [...prev.offerings, created],
      auditLog: [
        makeAudit('Curso/produto cadastrado', 'produto', `Novo produto/curso: ${created.name}`),
        ...prev.auditLog,
      ],
    }));
    notify(`"${created.name}" adicionado aos seus cursos / produtos!`);
    return created;
  };

  const requestDeleteOffering = (offering: Offering) => {
    setConfirmState({
      open: true,
      title: 'Excluir curso / produto?',
      description: `Remover "${offering.name}" da lista? Os alunos já cadastrados continuarão salvos com o nome do curso preservado.`,
      confirmLabel: 'Excluir',
      destructive: true,
      onConfirm: () => {
        setData((prev) => ({
          ...prev,
          offerings: prev.offerings.filter((o) => o.id !== offering.id),
          auditLog: [
            makeAudit('Curso/produto excluído', 'produto', `Removido: ${offering.name}`),
            ...prev.auditLog,
          ],
        }));
        setConfirmState(null);
        notify('Curso / produto excluído.', 'info');
      },
    });
  };

  // --- Student (Client) CRUD ---
  const handleSaveClient = (payload: {
    id?: string;
    name: string;
    phone: string;
    email?: string;
    company?: string;
    offeringId?: string;
    offeringName?: string;
    enrolledDate?: string;
    notes?: string;
  }) => {
    const now = new Date().toISOString();
    setData((prev) => {
      if (payload.id) {
        return {
          ...prev,
          clients: prev.clients.map((c) =>
            c.id === payload.id
              ? {
                  ...c,
                  name: payload.name,
                  phone: payload.phone,
                  email: payload.email,
                  company: payload.company,
                  offeringId: payload.offeringId,
                  offeringName: payload.offeringName,
                  enrolledDate: payload.enrolledDate ?? c.enrolledDate,
                  notes: payload.notes,
                  updatedAt: now,
                }
              : c
          ),
          auditLog: [
            makeAudit('Aluno atualizado', 'aluno', `Atualizado cadastro de ${payload.name}`),
            ...prev.auditLog,
          ],
        };
      }
      const newClient: Client = {
        id: generateId('alu'),
        name: payload.name,
        phone: payload.phone,
        email: payload.email,
        company: payload.company,
        offeringId: payload.offeringId,
        offeringName: payload.offeringName,
        enrolledDate: payload.enrolledDate,
        notes: payload.notes,
        createdAt: now,
        updatedAt: now,
      };
      return {
        ...prev,
        clients: [...prev.clients, newClient],
        auditLog: [
          makeAudit(
            'Aluno cadastrado',
            'aluno',
            `Novo aluno: ${payload.name}${payload.offeringName ? ` (${payload.offeringName})` : ''}`
          ),
          ...prev.auditLog,
        ],
      };
    });
    notify(payload.id ? 'Aluno atualizado.' : 'Aluno cadastrado com sucesso!');
  };

  const requestDeleteClient = (client: Client) => {
    setConfirmState({
      open: true,
      title: 'Excluir aluno?',
      description: `Remover ${client.name} da lista de alunos cadastrados? O histórico de reuniões anteriores permanecerá preservado.`,
      confirmLabel: 'Excluir',
      destructive: true,
      onConfirm: () => {
        setData((prev) => ({
          ...prev,
          clients: prev.clients.filter((c) => c.id !== client.id),
          auditLog: [
            makeAudit('Aluno excluído', 'aluno', `Removido aluno ${client.name}`),
            ...prev.auditLog,
          ],
        }));
        setConfirmState(null);
        notify('Aluno excluído.', 'info');
      },
    });
  };

  // --- Financial Transaction CRUD ---
  const handleSaveTransaction = (payload: {
    id?: string;
    description: string;
    amount: number;
    date: string;
    category: string;
    type: TransactionType;
    notes?: string;
  }) => {
    const now = new Date().toISOString();
    setData((prev) => {
      if (payload.id) {
        const old = prev.transactions.find((t) => t.id === payload.id);
        return {
          ...prev,
          transactions: prev.transactions.map((t) =>
            t.id === payload.id ? { ...t, ...payload, updatedAt: now } : t
          ),
          auditLog: [
            makeAudit(
              'Movimentação editada',
              'financeiro',
              payload.description,
              old?.amount,
              payload.amount
            ),
            ...prev.auditLog,
          ],
        };
      }
      const newTx: FinancialTransaction = {
        id: generateId('tx'),
        description: payload.description,
        amount: payload.amount,
        date: payload.date,
        category: payload.category,
        type: payload.type,
        notes: payload.notes,
        createdAt: now,
        updatedAt: now,
      };
      return {
        ...prev,
        transactions: [...prev.transactions, newTx],
        auditLog: [
          makeAudit(
            'Movimentação registrada',
            'financeiro',
            `${payload.description} (${payload.type})`,
            undefined,
            payload.amount
          ),
          ...prev.auditLog,
        ],
      };
    });
    notify(payload.id ? 'Movimentação atualizada.' : 'Movimentação registrada.');
  };

  const requestDeleteTransaction = (tx: FinancialTransaction) => {
    setConfirmState({
      open: true,
      title: 'Excluir movimentação?',
      description: tx.meetingId
        ? `Esta movimentação está vinculada à venda "${tx.description}". Excluí-la removerá apenas o espelho manual sem duplicidade.`
        : `Deseja realmente excluir "${tx.description}"? O saldo financeiro será recalculado automaticamente.`,
      confirmLabel: 'Excluir',
      destructive: true,
      onConfirm: () => {
        setData((prev) => ({
          ...prev,
          transactions: prev.transactions.filter((t) => t.id !== tx.id),
          auditLog: [
            makeAudit('Movimentação excluída', 'financeiro', tx.description, tx.amount, 0),
            ...prev.auditLog,
          ],
        }));
        setConfirmState(null);
        notify('Movimentação excluída.', 'info');
      },
    });
  };

  // --- ICS Import (Deduplicated by UID) ---
  const handleImportICS = (events: ParsedICSEvent[]): { added: number; skipped: number } => {
    let added = 0;
    let skipped = 0;
    const now = new Date().toISOString();

    setData((prev) => {
      const existingUids = new Set(prev.meetings.map((m) => m.externalUid).filter(Boolean));
      const newMeetings: Meeting[] = [];

      for (const ev of events) {
        if (existingUids.has(ev.uid)) {
          skipped += 1;
          continue;
        }
        // Also avoid exact duplicate date + startTime + summary
        const sameSlot = prev.meetings.some(
          (m) => m.date === ev.date && m.startTime === ev.startTime && m.clientName === ev.summary
        );
        if (sameSlot) {
          skipped += 1;
          continue;
        }

        existingUids.add(ev.uid);
        added += 1;
        newMeetings.push({
          id: generateId('mtg'),
          clientName: ev.summary.slice(0, 80),
          clientPhone: '',
          date: ev.date,
          startTime: ev.startTime,
          endTime: ev.endTime,
          product: 'Evento importado (.ICS)',
          expectedValue: 0,
          notes: ev.description,
          status: 'agendada',
          saleOutcome: 'pendente',
          externalUid: ev.uid,
          source: 'ics_import',
          createdAt: now,
          updatedAt: now,
        });
      }

      if (newMeetings.length === 0) return prev;
      return {
        ...prev,
        meetings: [...prev.meetings, ...newMeetings],
        auditLog: [
          makeAudit(
            'Importação .ICS',
            'agenda',
            `${newMeetings.length} evento(s) importado(s) do arquivo .ICS`
          ),
          ...prev.auditLog,
        ],
      };
    });

    return { added, skipped };
  };

  const requestClearAllData = () => {
    setConfirmState({
      open: true,
      title: 'Zerar todos os dados?',
      description:
        'Esta ação apagará permanentemente todas as reuniões, alunos, cursos, vendas e movimentações financeiras desta conta local. Recomenda-se baixar um backup JSON antes.',
      confirmLabel: 'Apagar tudo',
      destructive: true,
      onConfirm: () => {
        setData(createEmptyAppData());
        setConfirmState(null);
        notify('Todos os dados foram zerados.', 'info');
      },
    });
  };

  // --- Gate behind local auth ---
  if (!user) {
    return <AuthScreen onAuthenticated={handleAuthenticated} />;
  }

  return (
    <div className="min-h-screen bg-[#080808] text-white">
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
        user={user}
        onLogout={handleLogout}
        onQuickNewMeeting={() => openNewMeetingModal()}
        mobileOpen={mobileMenuOpen}
        onToggleMobile={setMobileMenuOpen}
      />

      <main className="lg:pl-[258px] pb-24 lg:pb-10">
        <div className="mx-auto max-w-[1360px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {activePage === 'dashboard' && (
            <DashboardView
              meetings={data.meetings}
              transactions={data.transactions}
              onNewMeeting={(d) => openNewMeetingModal(d)}
              onNewClient={() => {
                setQuickStudentPrefill(null);
                setQuickClientOpen(true);
              }}
              onEditMeeting={openEditMeetingModal}
              onOpenSaleOutcome={(m) => setSaleOutcomeMeeting(m)}
              onQuickRejectSale={handleQuickRejectSale}
              onQuickCancelMeeting={handleQuickCancelMeeting}
              onNavigate={setActivePage}
            />
          )}

          {activePage === 'agenda' && (
            <AgendaView
              meetings={data.meetings}
              onNewMeeting={(d, st) => openNewMeetingModal(d, st)}
              onEditMeeting={openEditMeetingModal}
              onOpenSaleOutcome={(m) => setSaleOutcomeMeeting(m)}
              onQuickCancelMeeting={handleQuickCancelMeeting}
              onImportICS={handleImportICS}
              onNotify={notify}
            />
          )}

          {activePage === 'reunioes' && (
            <MeetingsView
              meetings={data.meetings}
              onNewMeeting={() => openNewMeetingModal()}
              onEditMeeting={openEditMeetingModal}
              onDeleteMeeting={requestDeleteMeeting}
              onOpenSaleOutcome={(m) => setSaleOutcomeMeeting(m)}
              onQuickRejectSale={handleQuickRejectSale}
              onQuickCancelMeeting={handleQuickCancelMeeting}
            />
          )}

          {activePage === 'clientes' && (
            <ClientsView
              clients={data.clients}
              offerings={data.offerings}
              meetings={data.meetings}
              onSaveClient={handleSaveClient}
              onDeleteClient={requestDeleteClient}
              onSaveOffering={handleSaveOffering}
              onDeleteOffering={requestDeleteOffering}
              onScheduleForClient={(c) => {
                openNewMeetingModal(undefined, undefined, { name: c.name, phone: c.phone });
              }}
            />
          )}

          {activePage === 'vendas' && (
            <SalesView
              meetings={data.meetings}
              onOpenSaleOutcome={(m) => setSaleOutcomeMeeting(m)}
            />
          )}

          {activePage === 'financeiro' && (
            <FinanceView
              meetings={data.meetings}
              transactions={data.transactions}
              onSaveTransaction={handleSaveTransaction}
              onDeleteTransaction={requestDeleteTransaction}
            />
          )}

          {activePage === 'relatorios' && (
            <ReportsView
              meetings={data.meetings}
              transactions={data.transactions}
              onNotify={notify}
            />
          )}

          {activePage === 'configuracoes' && (
            <SettingsView
              user={user}
              data={data}
              onUserUpdated={setUser}
              onImportICS={handleImportICS}
              onRestoreBackup={(backup) => setData(backup)}
              onRequestClearAllData={requestClearAllData}
              onNotify={notify}
            />
          )}
        </div>
      </main>

      {/* Modals */}
      <MeetingModal
        open={meetingModalOpen}
        initialDate={meetingModalDate}
        initialStartTime={meetingModalStartTime}
        initialClientName={meetingModalClient?.name}
        initialClientPhone={meetingModalClient?.phone}
        meeting={editingMeeting}
        clients={data.clients}
        offerings={data.offerings}
        existingMeetings={data.meetings}
        onClose={() => setMeetingModalOpen(false)}
        onSave={handleSaveMeeting}
        onDelete={requestDeleteMeeting}
        onOpenSaleOutcome={(m) => {
          setMeetingModalOpen(false);
          setSaleOutcomeMeeting(m);
        }}
        onQuickCancel={handleQuickCancelMeeting}
      />

      <QuickClientModal
        open={quickClientOpen}
        offerings={data.offerings}
        initialName={quickStudentPrefill?.name}
        initialPhone={quickStudentPrefill?.phone}
        initialOfferingName={quickStudentPrefill?.offeringName}
        onClose={() => {
          setQuickClientOpen(false);
          setQuickStudentPrefill(null);
        }}
        onCreateOffering={(off) => handleSaveOffering(off)}
        onSave={handleSaveClient}
      />

      <SaleOutcomeModal
        open={Boolean(saleOutcomeMeeting)}
        meeting={saleOutcomeMeeting}
        onClose={() => setSaleOutcomeMeeting(null)}
        onConfirm={handleConfirmSaleOutcome}
      />

      <ConfirmDialog
        open={Boolean(confirmState?.open)}
        title={confirmState?.title || ''}
        description={confirmState?.description || ''}
        confirmLabel={confirmState?.confirmLabel}
        destructive={confirmState?.destructive}
        onConfirm={() => confirmState?.onConfirm()}
        onCancel={() => setConfirmState(null)}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
