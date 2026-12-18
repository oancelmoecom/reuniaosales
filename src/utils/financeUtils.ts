import type {
  ChartDataPoint,
  ChartGranularity,
  DashboardMetrics,
  DateRange,
  FinancialTransaction,
  Meeting,
} from '../types';
import {
  MONTH_NAMES_PT,
  MONTH_SHORT_PT,
  addDays,
  buildWeekDays,
  enumerateDays,
  formatDateBR,
  formatDateISO,
  getDaysInMonth,
  getTodayBR,
  isDateInRange,
  parseDateParts,
} from './dateUtils';

const brlFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatBRL(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return brlFormatter.format(safe);
}

/**
 * Formats a compact currency string for chart Y-axis ticks (e.g. R$ 1,5k).
 */
export function formatBRLCompact(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1_000_000) return `${sign}R$ ${(abs / 1_000_000).toFixed(1).replace('.', ',')}M`;
  if (abs >= 1_000) return `${sign}R$ ${(abs / 1_000).toFixed(abs % 1000 === 0 ? 0 : 1).replace('.', ',')}k`;
  return `${sign}R$ ${Math.round(abs)}`;
}

/**
 * Parses Brazilian currency input strings like "1.497,00", "497", "497.50", "R$ 97,00".
 */
export function parseBRLInput(raw: string): number {
  if (!raw) return 0;
  const cleaned = raw.replace(/[^\d,.-]/g, '').trim();
  if (!cleaned) return 0;

  // If both comma and dot exist, assume Brazilian format: dot=thousands, comma=decimal
  if (cleaned.includes(',') && cleaned.includes('.')) {
    const normalized = cleaned.replace(/\./g, '').replace(',', '.');
    const val = Number(normalized);
    return Number.isFinite(val) ? val : 0;
  }

  // Only comma: decimal separator
  if (cleaned.includes(',')) {
    const normalized = cleaned.replace(',', '.');
    const val = Number(normalized);
    return Number.isFinite(val) ? val : 0;
  }

  const val = Number(cleaned);
  return Number.isFinite(val) ? val : 0;
}

/**
 * Guarantees a meeting can never produce duplicate realized sales.
 */
export function isConfirmedSale(meeting: Meeting): boolean {
  return (
    (meeting.saleOutcome === 'realizada' || meeting.saleOutcome === 'realizada_diferente') &&
    typeof meeting.actualValue === 'number' &&
    meeting.actualValue >= 0
  );
}

/**
 * Returns the effective accounting date of a confirmed sale.
 */
export function getSaleDate(meeting: Meeting): string {
  return meeting.saleClosedDate || meeting.date;
}

/**
 * Deduplicates sales records strictly by meeting ID so editing a meeting never double counts.
 */
export function getUniqueConfirmedSales(meetings: Meeting[]): Meeting[] {
  const map = new Map<string, Meeting>();
  for (const m of meetings) {
    if (isConfirmedSale(m)) {
      map.set(m.id, m);
    }
  }
  return Array.from(map.values());
}

/**
 * Returns realized revenue from meetings (unique) and manual non-meeting transactions.
 * Avoids double-counting transactions that are auto-linked via `meetingId`.
 */
export function computeFinancialTotalsForRange(
  meetings: Meeting[],
  transactions: FinancialTransaction[],
  range: DateRange
) {
  const uniqueSales = getUniqueConfirmedSales(meetings);
  const linkedMeetingIds = new Set(uniqueSales.map((s) => s.id));

  let salesRevenue = 0;
  let salesCount = 0;
  let expectedFromSold = 0;

  for (const sale of uniqueSales) {
    const d = getSaleDate(sale);
    if (isDateInRange(d, range)) {
      salesRevenue += sale.actualValue ?? 0;
      expectedFromSold += sale.expectedValue;
      salesCount += 1;
    }
  }

  let manualIncomes = 0;
  let expenses = 0;
  let manualPending = 0;

  for (const tx of transactions) {
    if (!isDateInRange(tx.date, range)) continue;

    // Skip auto-generated sale mirror entries already accounted for via uniqueSales
    if (tx.type === 'venda' && tx.meetingId && linkedMeetingIds.has(tx.meetingId)) {
      continue;
    }

    if (tx.type === 'entrada' || tx.type === 'recebimento' || tx.type === 'venda') {
      manualIncomes += tx.amount;
    } else if (tx.type === 'despesa' || tx.type === 'saida') {
      expenses += tx.amount;
    } else if (tx.type === 'pendente') {
      manualPending += tx.amount;
    }
  }

  return {
    salesRevenue,
    salesCount,
    expectedFromSold,
    manualIncomes,
    expenses,
    manualPending,
  };
}

/**
 * Computes all Dashboard KPIs cleanly and accurately without double counting.
 */
export function computeDashboardMetrics(
  meetings: Meeting[],
  transactions: FinancialTransaction[],
  periodRange: DateRange,
  todayStr: string = getTodayBR()
): DashboardMetrics {
  const { year: todayYear, month: todayMonth } = parseDateParts(todayStr);

  const monthRange: DateRange = {
    start: formatDateISO(todayYear, todayMonth, 1),
    end: formatDateISO(todayYear, todayMonth, getDaysInMonth(todayYear, todayMonth)),
  };

  const yearRange: DateRange = {
    start: formatDateISO(todayYear, 1, 1),
    end: formatDateISO(todayYear, 12, 31),
  };

  const monthTotals = computeFinancialTotalsForRange(meetings, transactions, monthRange);
  const yearTotals = computeFinancialTotalsForRange(meetings, transactions, yearRange);
  const periodTotals = computeFinancialTotalsForRange(meetings, transactions, periodRange);

  const meetingsInPeriod = meetings.filter((m) => isDateInRange(m.date, periodRange));

  const meetingsScheduledCount = meetingsInPeriod.filter(
    (m) => m.status !== 'cancelada'
  ).length;

  const pendingMeetings = meetingsInPeriod.filter(
    (m) =>
      m.saleOutcome === 'pendente' &&
      m.status !== 'cancelada' &&
      m.status !== 'nao_compareceu'
  );

  const salesPendingCount = pendingMeetings.length;
  const expectedPendingValue = pendingMeetings.reduce((acc, m) => acc + m.expectedValue, 0);

  // Total expected in period = active pending expected + expected from sold meetings in period
  const expectedPeriodTotal = meetingsInPeriod
    .filter((m) => m.status !== 'cancelada' && m.status !== 'nao_compareceu')
    .reduce((acc, m) => acc + m.expectedValue, 0);

  const totalPendingReceivable = expectedPendingValue + periodTotals.manualPending;

  const revenuePeriod = periodTotals.salesRevenue + periodTotals.manualIncomes;
  const revenueMonth = monthTotals.salesRevenue + monthTotals.manualIncomes;
  const revenueYear = yearTotals.salesRevenue + yearTotals.manualIncomes;

  const diffExpectedVsRealized = periodTotals.salesRevenue - expectedPeriodTotal;
  const averageTicket =
    periodTotals.salesCount > 0 ? periodTotals.salesRevenue / periodTotals.salesCount : 0;

  const closedAttempts = meetingsInPeriod.filter(
    (m) => m.saleOutcome !== 'pendente'
  ).length;
  const conversionRate =
    closedAttempts > 0 ? (periodTotals.salesCount / closedAttempts) * 100 : 0;

  const netBalance = revenuePeriod - periodTotals.expenses;

  return {
    revenueMonth,
    revenueYear,
    revenuePeriod,
    salesCountPeriod: periodTotals.salesCount,
    salesConfirmedCount: periodTotals.salesCount,
    salesPendingCount,
    meetingsScheduledCount,
    expectedReceivableTotal: totalPendingReceivable,
    expectedPeriodTotal,
    diffExpectedVsRealized,
    averageTicket,
    expensesPeriod: periodTotals.expenses,
    otherIncomesPeriod: periodTotals.manualIncomes,
    netBalance,
    conversionRate,
  };
}

/**
 * Computes overall cash balance from ALL financial transactions + unique confirmed sales (never double-counted).
 */
export function computeTotalCashBalance(
  meetings: Meeting[],
  transactions: FinancialTransaction[]
): {
  totalIn: number;
  totalOut: number;
  totalPending: number;
  balance: number;
} {
  const uniqueSales = getUniqueConfirmedSales(meetings);
  const linkedMeetingIds = new Set(uniqueSales.map((s) => s.id));

  let totalIn = uniqueSales.reduce((acc, s) => acc + (s.actualValue ?? 0), 0);
  let totalOut = 0;
  let totalPending = meetings
    .filter(
      (m) =>
        m.saleOutcome === 'pendente' &&
        m.status !== 'cancelada' &&
        m.status !== 'nao_compareceu'
    )
    .reduce((acc, m) => acc + m.expectedValue, 0);

  for (const tx of transactions) {
    if (tx.type === 'venda' && tx.meetingId && linkedMeetingIds.has(tx.meetingId)) {
      continue;
    }
    if (tx.type === 'entrada' || tx.type === 'recebimento' || tx.type === 'venda') {
      totalIn += tx.amount;
    } else if (tx.type === 'despesa' || tx.type === 'saida') {
      totalOut += tx.amount;
    } else if (tx.type === 'pendente') {
      totalPending += tx.amount;
    }
  }

  return {
    totalIn,
    totalOut,
    totalPending,
    balance: totalIn - totalOut,
  };
}

/**
 * Builds continuous chart series where zero-sale days explicitly render as 0.
 */
export function buildChartSeries(
  meetings: Meeting[],
  transactions: FinancialTransaction[],
  granularity: ChartGranularity,
  referenceYear: number,
  referenceMonth: number,
  customRange?: DateRange,
  todayStr: string = getTodayBR()
): ChartDataPoint[] {
  const uniqueSales = getUniqueConfirmedSales(meetings);
  const linkedIds = new Set(uniqueSales.map((s) => s.id));

  const sumBucket = (range: DateRange) => {
    let previsto = 0;
    let realizado = 0;
    let despesas = 0;
    let vendasCount = 0;
    let reunioesCount = 0;

    for (const m of meetings) {
      if (isDateInRange(m.date, range) && m.status !== 'cancelada') {
        reunioesCount += 1;
        if (m.status !== 'nao_compareceu') {
          previsto += m.expectedValue;
        }
      }
    }

    for (const s of uniqueSales) {
      const d = getSaleDate(s);
      if (isDateInRange(d, range)) {
        realizado += s.actualValue ?? 0;
        vendasCount += 1;
      }
    }

    for (const tx of transactions) {
      if (!isDateInRange(tx.date, range)) continue;
      if (tx.type === 'venda' && tx.meetingId && linkedIds.has(tx.meetingId)) continue;
      if (tx.type === 'entrada' || tx.type === 'recebimento' || tx.type === 'venda') {
        realizado += tx.amount;
      } else if (tx.type === 'despesa' || tx.type === 'saida') {
        despesas += tx.amount;
      }
    }

    return {
      previsto: Number(previsto.toFixed(2)),
      realizado: Number(realizado.toFixed(2)),
      diferenca: Number((realizado - previsto).toFixed(2)),
      despesas: Number(despesas.toFixed(2)),
      liquido: Number((realizado - despesas).toFixed(2)),
      vendasCount,
      reunioesCount,
    };
  };

  if (granularity === 'diario') {
    const start = customRange?.start ?? formatDateISO(referenceYear, referenceMonth, 1);
    const end =
      customRange?.end ??
      formatDateISO(referenceYear, referenceMonth, getDaysInMonth(referenceYear, referenceMonth));
    const days = enumerateDays(start, end);
    return days.map((date) => {
      const { day, month } = parseDateParts(date);
      const totals = sumBucket({ start: date, end: date });
      return {
        key: date,
        label: days.length <= 14 ? `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}` : String(day),
        fullLabel: formatDateBR(date),
        ...totals,
      };
    });
  }

  if (granularity === 'semanal') {
    // Show 8 weeks centered/ending around reference or current week
    const currentWeek = buildWeekDays(todayStr);
    const baseStart = addDays(currentWeek[0], -7 * 5);
    const points: ChartDataPoint[] = [];
    for (let i = 0; i < 8; i++) {
      const wStart = addDays(baseStart, i * 7);
      const wEnd = addDays(wStart, 6);
      const pStart = parseDateParts(wStart);
      const pEnd = parseDateParts(wEnd);
      const totals = sumBucket({ start: wStart, end: wEnd });
      points.push({
        key: `${wStart}_${wEnd}`,
        label: `${String(pStart.day).padStart(2, '0')}/${String(pStart.month).padStart(2, '0')}`,
        fullLabel: `${formatDateBR(wStart)} a ${formatDateBR(wEnd)}`,
        ...totals,
      });
    }
    return points;
  }

  if (granularity === 'mensal') {
    return Array.from({ length: 12 }, (_, idx) => {
      const m = idx + 1;
      const start = formatDateISO(referenceYear, m, 1);
      const end = formatDateISO(referenceYear, m, getDaysInMonth(referenceYear, m));
      const totals = sumBucket({ start, end });
      return {
        key: `${referenceYear}-${String(m).padStart(2, '0')}`,
        label: MONTH_SHORT_PT[idx],
        fullLabel: `${MONTH_NAMES_PT[idx]} de ${referenceYear}`,
        ...totals,
      };
    });
  }

  // anual (2026 to 2030)
  return [2026, 2027, 2028, 2029, 2030].map((yr) => {
    const start = formatDateISO(yr, 1, 1);
    const end = formatDateISO(yr, 12, 31);
    const totals = sumBucket({ start, end });
    return {
      key: String(yr),
      label: String(yr),
      fullLabel: `Ano de ${yr}`,
      ...totals,
    };
  });
}

/**
 * Generates a clean WhatsApp link from a phone number string.
 */
export function buildWhatsAppUrl(phone: string, message?: string): string {
  const digits = phone.replace(/\D/g, '');
  if (!digits) return '';
  const withCountry = digits.length <= 11 ? `55${digits}` : digits;
  const textParam = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${withCountry}${textParam}`;
}

export function sanitizePhone(phone: string): string {
  return phone.trim().slice(0, 32);
}

export function generateId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}
