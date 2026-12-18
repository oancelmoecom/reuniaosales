import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import {
  MEETING_STATUS_LABELS,
  SALE_OUTCOME_LABELS,
  TRANSACTION_TYPE_LABELS,
  type FinancialTransaction,
  type Meeting,
} from '../types';
import { formatDateBR, getTodayBR } from './dateUtils';
import { formatBRL } from './financeUtils';

export function exportMeetingsReportPDF(
  meetings: Meeting[],
  title = 'Relatório de Reuniões e Vendas — Reunião de Sales',
  subtitle?: string
): void {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });

  doc.setFillColor(8, 8, 8);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 72, 'F');

  doc.setTextColor(200, 164, 93);
  doc.setFontSize(11);
  doc.text('REUNIÃO DE SALES', 40, 28);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.text(title, 40, 48);

  doc.setTextColor(180, 180, 180);
  doc.setFontSize(9);
  doc.text(
    subtitle || `Gerado em ${formatDateBR(getTodayBR())} · Fuso: America/Sao_Paulo`,
    40,
    62
  );

  const totalExpected = meetings
    .filter((m) => m.status !== 'cancelada')
    .reduce((acc, m) => acc + m.expectedValue, 0);
  const totalRealized = meetings
    .filter((m) => m.saleOutcome === 'realizada' || m.saleOutcome === 'realizada_diferente')
    .reduce((acc, m) => acc + (m.actualValue ?? 0), 0);

  doc.setTextColor(30, 30, 30);
  doc.setFontSize(10);
  doc.text(
    `Total de registros: ${meetings.length}   |   Previsto: ${formatBRL(totalExpected)}   |   Realizado: ${formatBRL(totalRealized)}   |   Diferença: ${formatBRL(totalRealized - totalExpected)}`,
    40,
    96
  );

  const rows = meetings.map((m) => {
    const realized =
      m.saleOutcome === 'realizada' || m.saleOutcome === 'realizada_diferente'
        ? m.actualValue ?? 0
        : null;
    const diff = realized !== null ? realized - m.expectedValue : -m.expectedValue;
    return [
      formatDateBR(m.date),
      m.startTime,
      m.clientName,
      m.product || '—',
      MEETING_STATUS_LABELS[m.status],
      SALE_OUTCOME_LABELS[m.saleOutcome],
      formatBRL(m.expectedValue),
      realized !== null ? formatBRL(realized) : '—',
      m.saleOutcome === 'pendente' ? '—' : formatBRL(diff),
    ];
  });

  autoTable(doc, {
    startY: 112,
    head: [
      [
        'Data',
        'Horário',
        'Cliente',
        'Produto/Serviço',
        'Status',
        'Resultado',
        'Previsto',
        'Realizado',
        'Diferença',
      ],
    ],
    body: rows,
    styles: { fontSize: 8.5, cellPadding: 5 },
    headStyles: { fillColor: [16, 16, 16], textColor: [200, 164, 93] },
    alternateRowStyles: { fillColor: [246, 246, 246] },
  });

  doc.save(`reuniao-de-sales-relatorio-${getTodayBR()}.pdf`);
}

export function exportMeetingsReportExcel(
  meetings: Meeting[],
  transactions: FinancialTransaction[] = []
): void {
  const meetingsSheet = meetings.map((m) => {
    const realized =
      m.saleOutcome === 'realizada' || m.saleOutcome === 'realizada_diferente'
        ? m.actualValue ?? 0
        : '';
    const diff =
      typeof realized === 'number'
        ? realized - m.expectedValue
        : m.saleOutcome === 'nao_realizada'
        ? -m.expectedValue
        : '';

    return {
      Data: formatDateBR(m.date),
      Hora_Inicio: m.startTime,
      Cliente: m.clientName,
      Telefone: m.clientPhone,
      Produto_Servico: m.product,
      Status_Reuniao: MEETING_STATUS_LABELS[m.status],
      Resultado_Venda: SALE_OUTCOME_LABELS[m.saleOutcome],
      Valor_Previsto: m.expectedValue,
      Valor_Realizado: realized,
      Diferenca: diff,
      Motivo_Nao_Realizada: m.lossReason || '',
      Observacoes: m.notes || '',
    };
  });

  const wb = XLSX.utils.book_new();
  const wsMeetings = XLSX.utils.json_to_sheet(meetingsSheet);
  XLSX.utils.book_append_sheet(wb, wsMeetings, 'Reunioes e Vendas');

  if (transactions.length > 0) {
    const txSheet = transactions.map((t) => ({
      Data: formatDateBR(t.date),
      Descricao: t.description,
      Tipo: TRANSACTION_TYPE_LABELS[t.type],
      Categoria: t.category,
      Valor: t.amount,
      Observacoes: t.notes || '',
    }));
    const wsTx = XLSX.utils.json_to_sheet(txSheet);
    XLSX.utils.book_append_sheet(wb, wsTx, 'Financeiro');
  }

  XLSX.writeFile(wb, `reuniao-de-sales-relatorio-${getTodayBR()}.xlsx`);
}
