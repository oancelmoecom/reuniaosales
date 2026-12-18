import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMonthGrid,
  detectMeetingConflict,
  getDaysInMonth,
  getWeekdayName,
  isLeapYear,
} from './dateUtils';
import {
  buildChartSeries,
  computeDashboardMetrics,
  computeTotalCashBalance,
  formatBRL,
  parseBRLInput,
} from './financeUtils';
import { generateICS, parseICS } from './icsUtils';
import type { FinancialTransaction, Meeting } from '../types';

function makeMeeting(overrides: Partial<Meeting> = {}): Meeting {
  return {
    id: overrides.id ?? 'm1',
    clientName: overrides.clientName ?? 'João',
    clientPhone: overrides.clientPhone ?? '11999990000',
    date: overrides.date ?? '2026-12-20',
    startTime: overrides.startTime ?? '14:00',
    endTime: overrides.endTime ?? '15:00',
    product: overrides.product ?? 'Consultoria',
    expectedValue: overrides.expectedValue ?? 497,
    notes: overrides.notes ?? '',
    status: overrides.status ?? 'agendada',
    saleOutcome: overrides.saleOutcome ?? 'pendente',
    actualValue: overrides.actualValue,
    saleClosedDate: overrides.saleClosedDate,
    lossReason: overrides.lossReason,
    externalUid: overrides.externalUid,
    createdAt: '2026-12-01T12:00:00Z',
    updatedAt: '2026-12-01T12:00:00Z',
  };
}

test('calendar handles leap years from 2026 to 2030 accurately', () => {
  assert.equal(isLeapYear(2026), false);
  assert.equal(isLeapYear(2027), false);
  assert.equal(isLeapYear(2028), true);
  assert.equal(isLeapYear(2029), false);
  assert.equal(isLeapYear(2030), false);

  assert.equal(getDaysInMonth(2026, 2), 28);
  assert.equal(getDaysInMonth(2028, 2), 29);
  assert.equal(getDaysInMonth(2030, 2), 28);
});

test('December 2026 weekdays match real Gregorian calendar', () => {
  assert.equal(getWeekdayName('2026-12-20'), 'Domingo');
  assert.equal(getWeekdayName('2026-12-21'), 'Segunda-feira');

  const grid = buildMonthGrid(2026, 12);
  assert.equal(grid.length % 7, 0);
  const dec20 = grid.find((c) => c.date === '2026-12-20');
  const dec21 = grid.find((c) => c.date === '2026-12-21');
  assert.equal(dec20?.weekdayIndex, 0); // Domingo
  assert.equal(dec21?.weekdayIndex, 1); // Segunda
});

test('conflict detection blocks overlaps, allows back-to-back and ignores cancelled', () => {
  const existing: Meeting[] = [
    makeMeeting({ id: 'm1', date: '2026-12-20', startTime: '14:00', endTime: '15:00' }),
    makeMeeting({
      id: 'm2',
      date: '2026-12-20',
      startTime: '16:00',
      endTime: '17:00',
      status: 'cancelada',
    }),
  ];

  // Overlaps m1
  assert.ok(
    detectMeetingConflict(
      { date: '2026-12-20', startTime: '14:30', endTime: '15:30' },
      existing
    )
  );
  // Exact same slot
  assert.ok(
    detectMeetingConflict(
      { date: '2026-12-20', startTime: '14:00', endTime: '15:00' },
      existing
    )
  );
  // Editing itself is allowed
  assert.equal(
    detectMeetingConflict(
      { id: 'm1', date: '2026-12-20', startTime: '14:00', endTime: '15:00' },
      existing
    ),
    null
  );
  // Back-to-back allowed
  assert.equal(
    detectMeetingConflict(
      { date: '2026-12-20', startTime: '15:00', endTime: '16:00' },
      existing
    ),
    null
  );
  // Cancelled slot allowed
  assert.equal(
    detectMeetingConflict(
      { date: '2026-12-20', startTime: '16:00', endTime: '17:00' },
      existing
    ),
    null
  );
});

test('dashboard KPIs handle different sale values, no double counting, and expenses', () => {
  const meetings: Meeting[] = [
    // Predicted R$ 497, sold for R$ 97
    makeMeeting({
      id: 'm1',
      date: '2026-12-20',
      expectedValue: 497,
      status: 'realizada',
      saleOutcome: 'realizada_diferente',
      actualValue: 97,
      saleClosedDate: '2026-12-20',
    }),
    // Predicted R$ 500, NOT realized
    makeMeeting({
      id: 'm2',
      date: '2026-12-21',
      expectedValue: 500,
      status: 'realizada',
      saleOutcome: 'nao_realizada',
      lossReason: 'Sem orçamento',
    }),
    // Pending R$ 1000
    makeMeeting({
      id: 'm3',
      date: '2026-12-22',
      expectedValue: 1000,
      status: 'confirmada',
      saleOutcome: 'pendente',
    }),
  ];

  // Auto-mirrored transaction for m1 must NOT be double counted!
  const transactions: FinancialTransaction[] = [
    {
      id: 't1',
      description: 'Venda João',
      amount: 97,
      date: '2026-12-20',
      category: 'Vendas',
      type: 'venda',
      meetingId: 'm1',
      createdAt: '2026-12-20T12:00:00Z',
      updatedAt: '2026-12-20T12:00:00Z',
    },
    {
      id: 't2',
      description: 'Tráfego pago',
      amount: 30,
      date: '2026-12-20',
      category: 'Marketing e Anúncios',
      type: 'despesa',
      createdAt: '2026-12-20T12:00:00Z',
      updatedAt: '2026-12-20T12:00:00Z',
    },
  ];

  const metrics = computeDashboardMetrics(
    meetings,
    transactions,
    { start: '2026-12-01', end: '2026-12-31' },
    '2026-12-20'
  );

  assert.equal(metrics.revenueMonth, 97);
  assert.equal(metrics.revenueYear, 97);
  assert.equal(metrics.salesCountPeriod, 1);
  assert.equal(metrics.averageTicket, 97);
  assert.equal(metrics.expectedReceivableTotal, 1000);
  assert.equal(metrics.expensesPeriod, 30);
  assert.equal(metrics.netBalance, 67);
  assert.equal(metrics.diffExpectedVsRealized, 97 - (497 + 500 + 1000));

  const cash = computeTotalCashBalance(meetings, transactions);
  assert.equal(cash.totalIn, 97);
  assert.equal(cash.totalOut, 30);
  assert.equal(cash.balance, 67);
});

test('chart daily series includes zero revenue on days without sales', () => {
  const meetings: Meeting[] = [
    makeMeeting({
      id: 'm1',
      date: '2026-12-20',
      expectedValue: 497,
      status: 'realizada',
      saleOutcome: 'realizada',
      actualValue: 497,
      saleClosedDate: '2026-12-20',
    }),
  ];

  const series = buildChartSeries(
    meetings,
    [],
    'diario',
    2026,
    12,
    { start: '2026-12-19', end: '2026-12-21' },
    '2026-12-20'
  );

  assert.equal(series.length, 3);
  assert.equal(series[0].realizado, 0);
  assert.equal(series[1].realizado, 497);
  assert.equal(series[2].realizado, 0);
});

test('BRL formatting and parsing work accurately', () => {
  assert.equal(formatBRL(1497).replace(/\u00a0/g, ' '), 'R$ 1.497,00');
  assert.equal(parseBRLInput('R$ 1.497,50'), 1497.5);
  assert.equal(parseBRLInput('497,00'), 497);
  assert.equal(parseBRLInput('97'), 97);
});

test('ICS generation and parsing round-trips with UID preserved', () => {
  const m = makeMeeting({
    id: 'm_ics',
    clientName: 'Maria Silva',
    date: '2026-12-20',
    startTime: '10:00',
    endTime: '11:30',
    product: 'Plano Anual',
    expectedValue: 1497,
    externalUid: 'unique-uid-123@salescontrol.local',
  });

  const ics = generateICS([m]);
  const parsed = parseICS(ics);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].uid, 'unique-uid-123@salescontrol.local');
  assert.equal(parsed[0].date, '2026-12-20');
  assert.equal(parsed[0].startTime, '10:00');
  assert.equal(parsed[0].endTime, '11:30');
  assert.ok(parsed[0].summary.includes('Maria Silva'));
});
