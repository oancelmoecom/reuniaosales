import { useMemo, useState } from 'react';
import {
  Ban,
  Calendar,
  CheckCircle2,
  GraduationCap,
  Plus,
  TrendingUp,
  Wallet,
  XCircle,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  MEETING_STATUS_LABELS,
  SALE_OUTCOME_LABELS,
  type ChartGranularity,
  type DateRange,
  type FinancialTransaction,
  type Meeting,
  type NavPage,
  type PeriodPreset,
} from '../types';
import {
  formatDateBR,
  getDateRangeForPreset,
  getTodayBR,
  parseDateParts,
} from '../utils/dateUtils';
import {
  buildChartSeries,
  computeDashboardMetrics,
  formatBRL,
  formatBRLCompact,
} from '../utils/financeUtils';

interface DashboardViewProps {
  meetings: Meeting[];
  transactions: FinancialTransaction[];
  onNewMeeting: (date?: string) => void;
  onNewClient: () => void;
  onEditMeeting: (meeting: Meeting) => void;
  onOpenSaleOutcome: (meeting: Meeting) => void;
  onQuickRejectSale: (meeting: Meeting) => void;
  onQuickCancelMeeting: (meeting: Meeting) => void;
  onNavigate: (page: NavPage) => void;
}

const PRESET_OPTIONS: { id: PeriodPreset; label: string }[] = [
  { id: 'hoje', label: 'Hoje' },
  { id: 'semana', label: 'Esta semana' },
  { id: 'mes', label: 'Este mês' },
  { id: 'ano', label: 'Este ano' },
  { id: 'personalizado', label: 'Personalizado' },
];

const CHART_MODES: { id: ChartGranularity; label: string }[] = [
  { id: 'diario', label: 'Diário' },
  { id: 'semanal', label: 'Semanal' },
  { id: 'mensal', label: 'Mensal' },
];

export function DashboardView({
  meetings,
  transactions,
  onNewMeeting,
  onNewClient,
  onEditMeeting,
  onOpenSaleOutcome,
  onQuickRejectSale,
  onQuickCancelMeeting,
  onNavigate,
}: DashboardViewProps) {
  const today = getTodayBR();
  const { year: todayYear, month: todayMonth } = parseDateParts(today);

  const [preset, setPreset] = useState<PeriodPreset>('mes');
  const [chartMode, setChartMode] = useState<ChartGranularity>('diario');
  const [customStart, setCustomStart] = useState(today.slice(0, 8) + '01');
  const [customEnd, setCustomEnd] = useState(today);

  const periodRange: DateRange = useMemo(
    () =>
      getDateRangeForPreset(
        preset,
        today,
        preset === 'personalizado' ? { start: customStart, end: customEnd } : undefined
      ),
    [preset, today, customStart, customEnd]
  );

  const metrics = useMemo(
    () => computeDashboardMetrics(meetings, transactions, periodRange, today),
    [meetings, transactions, periodRange, today]
  );

  const chartSeries = useMemo(() => {
    const customRange = preset === 'personalizado' ? { start: customStart, end: customEnd } : undefined;
    return buildChartSeries(
      meetings,
      transactions,
      chartMode,
      todayYear,
      todayMonth,
      chartMode === 'diario' ? customRange : undefined,
      today
    );
  }, [meetings, transactions, chartMode, todayYear, todayMonth, preset, customStart, customEnd, today]);

  const upcomingMeetings = useMemo(
    () =>
      meetings
        .filter((m) => m.status !== 'cancelada')
        .sort((a, b) => (a.date + a.startTime).localeCompare(b.date + b.startTime))
        .slice(0, 8),
    [meetings]
  );

  return (
    <div className="space-y-7 animate-fade-in">
      {/* Header + Quick Actions */}
      <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <p className="font-gothic text-2xl font-bold tracking-wide text-[#F4D88D] drop-shadow-[0_0_16px_rgba(226,189,107,0.35)]">
            Reunião de Sales
          </p>
          <h1 className="mt-0.5 text-3xl font-bold tracking-tight text-white lg:text-4xl">
            Dashboard
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Prominent New Student Button */}
          <button
            type="button"
            onClick={onNewClient}
            className="btn-glow-gold flex items-center gap-2 px-5 py-2.5 text-sm font-bold whitespace-nowrap"
          >
            <GraduationCap className="h-4 w-4 shrink-0" />
            <span>Novo aluno</span>
          </button>

          <button
            type="button"
            onClick={() => onNewMeeting(today)}
            className="btn-glow-glass flex items-center gap-2 px-5 py-2.5 text-sm font-semibold whitespace-nowrap"
          >
            <Plus className="h-4 w-4 shrink-0 text-[#F0CF7E]" />
            <span>Nova reunião</span>
          </button>
        </div>
      </div>

      {/* Period Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap items-center gap-1 rounded-3xl sm:rounded-full border border-white/10 bg-[#0b0b0f]/90 p-1.5 backdrop-blur-md">
          {PRESET_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setPreset(opt.id)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all whitespace-nowrap ${
                preset === opt.id
                  ? 'btn-glow-gold'
                  : 'text-[#A1A1AA] hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {preset === 'personalizado' && (
          <div className="flex flex-wrap items-center gap-2 rounded-3xl sm:rounded-full border border-white/10 bg-[#0b0b0f]/90 px-4 py-1.5">
            <label htmlFor="dash-start" className="text-xs text-[#A1A1AA]">
              De
            </label>
            <input
              id="dash-start"
              type="date"
              min="2026-01-01"
              max="2030-12-31"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="rounded-full border border-white/12 bg-[#050507] px-3 py-1 text-xs text-white outline-none focus:border-[#E2BD6B]"
            />
            <label htmlFor="dash-end" className="text-xs text-[#A1A1AA]">
              Até
            </label>
            <input
              id="dash-end"
              type="date"
              min="2026-01-01"
              max="2030-12-31"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="rounded-full border border-white/12 bg-[#050507] px-3 py-1 text-xs text-white outline-none focus:border-[#E2BD6B]"
            />
          </div>
        )}
      </div>

      {/* The 4 Requested KPI Cards */}
      <section
        aria-label="Indicadores principais"
        className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4"
      >
        {/* 1. Lucro */}
        <div
          className={`card-tech relative overflow-hidden p-6 transition-all hover:-translate-y-0.5 ${
            metrics.netBalance > 0
              ? 'hover:border-[#22E574]/50 hover:shadow-[0_14px_40px_rgba(34,229,116,0.16)]'
              : metrics.netBalance < 0
              ? 'hover:border-[#FF4D5E]/50 hover:shadow-[0_14px_40px_rgba(255,77,94,0.16)]'
              : 'hover:border-[#E2BD6B]/40'
          }`}
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold tracking-wider text-[#A1A1AA]">Lucro</p>
            <span
              className={`flex h-10 w-10 items-center justify-center rounded-full ${
                metrics.netBalance < 0
                  ? 'bg-[#FF4D5E]/15 text-[#FF5F6E] shadow-[0_0_18px_rgba(255,77,94,0.28)]'
                  : 'bg-[#22E574]/15 text-[#2FF383] shadow-[0_0_18px_rgba(34,229,116,0.28)]'
              }`}
            >
              <Wallet className="h-5 w-5" />
            </span>
          </div>
          <p
            className={`mt-4 font-mono text-3xl font-bold tabular-nums whitespace-nowrap ${
              metrics.netBalance < 0
                ? 'text-[#FF5F6E]'
                : metrics.netBalance > 0
                ? 'text-[#2FF383]'
                : 'text-white'
            }`}
          >
            {formatBRL(metrics.netBalance)}
          </p>
        </div>

        {/* 2. Vendas */}
        <div className="card-tech relative overflow-hidden p-6 transition-all hover:-translate-y-0.5 hover:border-[#22E574]/45 hover:shadow-[0_14px_40px_rgba(34,229,116,0.14)]">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold tracking-wider text-[#A1A1AA]">Vendas</p>
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#22E574]/15 text-[#2FF383] shadow-[0_0_18px_rgba(34,229,116,0.25)]">
              <TrendingUp className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-4 font-mono text-3xl font-bold text-white tabular-nums">
            {metrics.salesCountPeriod}
          </p>
        </div>

        {/* 3. Reuniões agendadas */}
        <div className="card-tech relative overflow-hidden p-6 transition-all hover:-translate-y-0.5 hover:border-[#E2BD6B]/45 hover:shadow-[0_14px_40px_rgba(200,164,93,0.15)]">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold tracking-wider text-[#A1A1AA]">
              Reuniões agendadas
            </p>
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#C8A45D]/18 text-[#F4D88D] shadow-[0_0_18px_rgba(200,164,93,0.28)]">
              <Calendar className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-4 font-mono text-3xl font-bold text-white tabular-nums">
            {metrics.meetingsScheduledCount}
          </p>
        </div>

        {/* 4. Valor a receber */}
        <div className="card-tech relative overflow-hidden border-[#E2BD6B]/35 p-6 shadow-[0_12px_40px_rgba(0,0,0,0.55),0_0_32px_rgba(200,164,93,0.14)] transition-all hover:-translate-y-0.5 hover:border-[#F4D88D]/60">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold tracking-wider text-[#F4D88D]">
              Valor a receber
            </p>
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#C8A45D]/22 text-[#FFF0BF] shadow-[0_0_20px_rgba(244,216,141,0.35)]">
              <TrendingUp className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-4 font-mono text-3xl font-bold text-[#FFF0BF] tabular-nums whitespace-nowrap">
            {formatBRL(metrics.expectedReceivableTotal)}
          </p>
        </div>
      </section>

      {/* Smooth Curved Sales Area Chart (zero jagged triangles!) */}
      <section className="card-tech p-6" aria-label="Gráfico de evolução de vendas">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-bold text-white">Curva de vendas</h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-4 text-xs text-[#A1A1AA]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#22E574] shadow-[0_0_10px_rgba(34,229,116,0.7)]" />
                Vendas realizadas
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#E2BD6B] shadow-[0_0_10px_rgba(226,189,107,0.7)]" />
                Previsto
              </span>
            </div>
          </div>

          <div className="inline-flex items-center gap-1 self-start rounded-full border border-white/10 bg-[#070709] p-1">
            {CHART_MODES.map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => setChartMode(mode.id)}
                className={`rounded-full px-3.5 py-1 text-xs font-semibold transition-all whitespace-nowrap ${
                  chartMode === mode.id
                    ? 'btn-glow-gold'
                    : 'text-[#8E8E99] hover:text-white'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 h-[270px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartSeries} margin={{ top: 12, right: 12, left: 0, bottom: 4 }}>
              <defs>
                <linearGradient id="dashRealizadoFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#22E574" stopOpacity={0.38} />
                  <stop offset="70%" stopColor="#22E574" stopOpacity={0.07} />
                  <stop offset="100%" stopColor="#22E574" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="dashPrevistoFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#E2BD6B" stopOpacity={0.26} />
                  <stop offset="75%" stopColor="#E2BD6B" stopOpacity={0.04} />
                  <stop offset="100%" stopColor="#E2BD6B" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid
                stroke="rgba(255,255,255,0.06)"
                strokeDasharray="4 6"
                vertical={false}
              />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#8E8E99', fontSize: 11 }}
                dy={8}
                interval={chartMode === 'diario' && chartSeries.length > 16 ? 2 : 0}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                width={66}
                tick={{ fill: '#8E8E99', fontSize: 11 }}
                tickFormatter={(v) => formatBRLCompact(Number(v))}
              />
              <Tooltip
                cursor={{
                  stroke: 'rgba(244,216,141,0.35)',
                  strokeWidth: 1.5,
                  strokeDasharray: '4 4',
                }}
                content={({ active, payload }) => {
                  if (!active || !payload || payload.length === 0) return null;
                  const point = payload[0]?.payload as {
                    fullLabel: string;
                    realizado: number;
                    previsto: number;
                    vendasCount: number;
                  };
                  return (
                    <div className="rounded-2xl border border-[#E2BD6B]/35 bg-[#0c0c10]/96 px-4 py-3 text-xs shadow-[0_14px_38px_rgba(0,0,0,0.85)] backdrop-blur-xl">
                      <p className="font-semibold text-white">{point.fullLabel}</p>
                      <div className="mt-2 space-y-1 font-mono tabular-nums">
                        <p className="flex items-center justify-between gap-4 text-[#2FF383]">
                          <span>Realizado:</span>
                          <span className="font-bold">{formatBRL(point.realizado)}</span>
                        </p>
                        <p className="flex items-center justify-between gap-4 text-[#F4D88D]">
                          <span>Previsto:</span>
                          <span className="font-bold">{formatBRL(point.previsto)}</span>
                        </p>
                        <p className="text-[11px] text-[#8E8E99]">
                          {point.vendasCount} {point.vendasCount === 1 ? 'venda' : 'vendas'}
                        </p>
                      </div>
                    </div>
                  );
                }}
              />
              <Area
                type="monotone"
                dataKey="previsto"
                name="Previsto"
                stroke="#E2BD6B"
                strokeWidth={2.5}
                fill="url(#dashPrevistoFill)"
                strokeLinecap="round"
                dot={{ r: 0 }}
                activeDot={{
                  r: 5.5,
                  fill: '#F4D88D',
                  stroke: '#050507',
                  strokeWidth: 2,
                }}
                isAnimationActive
              />
              <Area
                type="monotone"
                dataKey="realizado"
                name="Vendas realizadas"
                stroke="#22E574"
                strokeWidth={3}
                fill="url(#dashRealizadoFill)"
                strokeLinecap="round"
                dot={{ r: 0 }}
                activeDot={{
                  r: 6,
                  fill: '#2FF383',
                  stroke: '#050507',
                  strokeWidth: 2,
                }}
                isAnimationActive
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Upcoming Meetings with Approve / Not Sold / Cancel Glowing Buttons */}
      <section className="card-tech p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <h2 className="text-lg font-bold text-white">Reuniões</h2>
          <button
            type="button"
            onClick={() => onNavigate('agenda')}
            className="btn-glow-glass px-4 py-1.5 text-xs font-semibold whitespace-nowrap"
          >
            Ver agenda completa
          </button>
        </div>

        {upcomingMeetings.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#C8A45D]/14 text-[#F0CF7E] shadow-[0_0_28px_rgba(200,164,93,0.22)]">
              <Calendar className="h-6 w-6" />
            </span>
            <p className="mt-4 text-base font-semibold text-white">
              Nenhuma reunião agendada
            </p>
            <button
              type="button"
              onClick={() => onNewMeeting(today)}
              className="btn-glow-gold mt-5 flex items-center gap-2 px-6 py-2.5 text-sm font-bold"
            >
              <Plus className="h-4 w-4" />
              <span>Agendar primeira reunião</span>
            </button>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {upcomingMeetings.map((m) => {
              const isSold =
                m.saleOutcome === 'realizada' || m.saleOutcome === 'realizada_diferente';
              const isRejected = m.saleOutcome === 'nao_realizada';
              const displayValue = isSold ? m.actualValue ?? 0 : m.expectedValue;

              return (
                <div
                  key={m.id}
                  className="flex flex-col gap-3 rounded-2xl border border-white/8 bg-white/[0.03] px-5 py-4 transition-all hover:border-[#E2BD6B]/35 sm:flex-row sm:items-center sm:justify-between"
                >
                  <button
                    type="button"
                    onClick={() => onEditMeeting(m)}
                    className="min-w-0 flex-1 text-left group"
                  >
                    <div className="flex flex-wrap items-center gap-2.5">
                      <p className="truncate text-base font-semibold text-white group-hover:text-[#F4D88D]">
                        {m.clientName}
                      </p>
                      <span
                        className={`text-xs font-semibold ${
                          isSold
                            ? 'text-[#2FF383]'
                            : isRejected
                            ? 'text-[#FF5F6E]'
                            : 'text-[#F0CF7E]'
                        }`}
                      >
                        {m.saleOutcome === 'pendente'
                          ? MEETING_STATUS_LABELS[m.status]
                          : SALE_OUTCOME_LABELS[m.saleOutcome]}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#A1A1AA] tabular-nums">
                      {formatDateBR(m.date)} · às {m.startTime}
                      {m.product ? ` · ${m.product}` : ''}
                    </p>
                  </button>

                  <div className="flex flex-wrap items-center gap-2.5 sm:justify-end">
                    <span
                      className={`mr-1 font-mono text-sm font-bold tabular-nums whitespace-nowrap ${
                        isSold
                          ? 'text-[#2FF383]'
                          : isRejected
                          ? 'text-[#FF5F6E]'
                          : 'text-white'
                      }`}
                    >
                      {formatBRL(displayValue)}
                    </span>

                    <button
                      type="button"
                      onClick={() => onOpenSaleOutcome(m)}
                      className="btn-glow-green flex items-center gap-1.5 px-4 py-2 text-xs font-bold whitespace-nowrap"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>{isSold ? 'Aprovada' : 'Aprovar'}</span>
                    </button>

                    {!isRejected && (
                      <button
                        type="button"
                        onClick={() => onQuickRejectSale(m)}
                        className="btn-glow-red flex items-center gap-1.5 px-4 py-2 text-xs font-bold whitespace-nowrap"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        <span>Não vendeu</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onQuickCancelMeeting(m)}
                      title="Cancelar reunião"
                      aria-label={`Cancelar reunião de ${m.clientName}`}
                      className="btn-glow-glass flex items-center gap-1 px-3.5 py-2 text-xs font-medium text-[#FFB3BA] hover:border-[#FF4D5E]/60 hover:bg-[#FF4D5E]/15 hover:text-white whitespace-nowrap"
                    >
                      <Ban className="h-3.5 w-3.5" />
                      <span>Cancelar</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
