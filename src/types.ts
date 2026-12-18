export type MeetingStatus =
  | 'agendada'
  | 'confirmada'
  | 'realizada'
  | 'cancelada'
  | 'nao_compareceu';

export type SaleOutcome = 'pendente' | 'realizada' | 'realizada_diferente' | 'nao_realizada';

export type TransactionType =
  | 'entrada'
  | 'saida'
  | 'despesa'
  | 'venda'
  | 'recebimento'
  | 'pendente';

export type PeriodPreset = 'hoje' | 'semana' | 'mes' | 'ano' | 'personalizado';

export type CalendarViewMode = 'mes' | 'semana' | 'dia';

export type ChartGranularity = 'diario' | 'semanal' | 'mensal' | 'anual';

export type NavPage =
  | 'dashboard'
  | 'agenda'
  | 'reunioes'
  | 'clientes'
  | 'vendas'
  | 'financeiro'
  | 'relatorios'
  | 'configuracoes';

export interface Offering {
  id: string;
  name: string;
  category?: string;
  defaultPrice?: number;
  createdAt: string;
  updatedAt: string;
}

export interface Client {
  id: string;
  name: string;
  phone: string;
  email?: string;
  company?: string;
  offeringId?: string;
  offeringName?: string;
  enrolledDate?: string; // YYYY-MM-DD
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Meeting {
  id: string;
  clientId?: string;
  clientName: string;
  clientPhone: string;
  date: string; // YYYY-MM-DD in America/Sao_Paulo
  startTime: string; // HH:MM (24h)
  endTime: string; // HH:MM (24h)
  product: string;
  expectedValue: number; // Original expected value (BRL) — preserved even if sale closes differently
  notes: string;
  status: MeetingStatus;
  saleOutcome: SaleOutcome;
  actualValue?: number; // Final closed sale value (BRL), undefined if not sold
  saleClosedDate?: string; // YYYY-MM-DD
  lossReason?: string; // Reason if saleOutcome === 'nao_realizada'
  externalUid?: string; // RFC 5545 UID for .ics deduplication
  source?: 'manual' | 'ics_import';
  createdAt: string;
  updatedAt: string;
}

export interface FinancialTransaction {
  id: string;
  description: string;
  amount: number; // Always positive stored magnitude
  date: string; // YYYY-MM-DD
  category: string;
  type: TransactionType;
  meetingId?: string; // Linked 1-to-1 to a Meeting sale so it is NEVER double-counted
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  action: string;
  entity: 'reuniao' | 'venda' | 'cliente' | 'aluno' | 'produto' | 'financeiro' | 'agenda' | 'sistema';
  description: string;
  previousValue?: number;
  newValue?: number;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  businessName?: string;
  passwordHash: string;
  salt: string;
  createdAt: string;
}

export interface AppDataState {
  clients: Client[];
  offerings: Offering[];
  meetings: Meeting[];
  transactions: FinancialTransaction[];
  auditLog: AuditLogEntry[];
  settings: {
    timezone: string; // 'America/Sao_Paulo'
    currency: string; // 'BRL'
    defaultMeetingDurationMinutes: number;
  };
}

export interface DateRange {
  start: string; // YYYY-MM-DD inclusive
  end: string; // YYYY-MM-DD inclusive
}

export interface DashboardMetrics {
  revenueMonth: number;
  revenueYear: number;
  revenuePeriod: number;
  salesCountPeriod: number;
  salesConfirmedCount: number;
  salesPendingCount: number;
  meetingsScheduledCount: number;
  expectedReceivableTotal: number;
  expectedPeriodTotal: number;
  diffExpectedVsRealized: number;
  averageTicket: number;
  expensesPeriod: number;
  otherIncomesPeriod: number;
  netBalance: number;
  conversionRate: number;
}

export interface ChartDataPoint {
  key: string;
  label: string;
  fullLabel: string;
  previsto: number;
  realizado: number;
  diferenca: number;
  despesas: number;
  liquido: number;
  vendasCount: number;
  reunioesCount: number;
}

export const MEETING_STATUS_LABELS: Record<MeetingStatus, string> = {
  agendada: 'Agendada',
  confirmada: 'Confirmada',
  realizada: 'Realizada',
  cancelada: 'Cancelada',
  nao_compareceu: 'Aluno não compareceu',
};

export const SALE_OUTCOME_LABELS: Record<SaleOutcome, string> = {
  pendente: 'Pendente',
  realizada: 'Venda realizada',
  realizada_diferente: 'Venda c/ valor diferente',
  nao_realizada: 'Venda não realizada',
};

export const TRANSACTION_TYPE_LABELS: Record<TransactionType, string> = {
  entrada: 'Entrada',
  saida: 'Saída',
  despesa: 'Despesa',
  venda: 'Venda',
  recebimento: 'Recebimento',
  pendente: 'Valor pendente',
};

export const TRANSACTION_CATEGORIES = [
  'Vendas',
  'Serviços',
  'Consultoria',
  'Comissões',
  'Marketing e Anúncios',
  'Ferramentas e Software',
  'Estrutura / Escritório',
  'Impostos e Taxas',
  'Equipe / Terceiros',
  'Logística / Transporte',
  'Outros',
];

export const OFFERING_CATEGORIES = [
  'Treinamento',
  'Curso',
  'Mentoria',
  'Consultoria',
  'Comunidade',
  'Outro',
];

export const AVAILABLE_YEARS = [2026, 2027, 2028, 2029, 2030] as const;
