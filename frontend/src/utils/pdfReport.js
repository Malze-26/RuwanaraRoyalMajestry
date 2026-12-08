import { formatCurrencyLkr } from './dashboardFormat.js';

function toAsciiSafe(text) {
  return String(text ?? '')
    .replace(/[\u2013\u2014\u2192]/g, '-')
    .replace(/[^\x20-\x7E]/g, ' ');
}

function escapePdfText(text) {
  return toAsciiSafe(text)
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

/**
 * Minimal multi-page PDF 1.4 builder (A4 portrait: 595 x 842 pt) using standard PDF fonts.
 */
function buildPdfBlob(lines) {
  const PAGE_W = 595;
  const PAGE_H = 842;
  const MARGIN_X = 44;
  const TOP_Y = 795;
  const BOTTOM_Y = 48;

  const pages = [[]];
  let y = TOP_Y;

  for (const item of lines) {
    const step = item.gap ?? (item.size >= 14 ? 22 : 15);
    if (y - step < BOTTOM_Y) {
      pages.push([]);
      y = TOP_Y;
    }
    pages[pages.length - 1].push({ ...item, y });
    y -= step;
  }

  const objects = [];
  const addObj = (body) => {
    objects.push(body);
    return objects.length;
  };

  // 1: Catalog, 2: Pages (placeholder updated after pages are built)
  const catalogId = addObj('');
  const pagesId = addObj('');
  const fontRegularId = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  const fontBoldId = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>');
  const fontMonoId = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>');

  const pageIds = [];

  pages.forEach((pageItems, idx) => {
    const ops = [];
    for (const item of pageItems) {
      if (item.rule) {
        ops.push(`0.78 0.72 0.60 RG 0.8 w ${MARGIN_X} ${item.y} m ${PAGE_W - MARGIN_X} ${item.y} l S`);
        continue;
      }
      if (!item.text) continue;
      const fontRef =
        item.font === 'bold' ? '/F2' : item.font === 'mono' ? '/F3' : '/F1';
      const size = item.size || 10;
      const color = item.color || '0.15 0.20 0.18';
      ops.push(`BT ${color} rg ${fontRef} ${size} Tf ${MARGIN_X} ${item.y} Td (${escapePdfText(item.text)}) Tj ET`);
    }

    // Page footer
    ops.push(
      `BT 0.45 0.45 0.45 rg /F1 8 Tf ${MARGIN_X} 26 Td (Ruwanara Royal Majestry Hotel - Confidential Management Report) Tj ET`
    );
    ops.push(
      `BT 0.45 0.45 0.45 rg /F1 8 Tf ${PAGE_W - MARGIN_X - 45} 26 Td (Page ${idx + 1} of ${pages.length}) Tj ET`
    );

    const stream = ops.join('\n');
    const contentId = addObj(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
    const pageId = addObj(
      `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] ` +
        `/Resources << /Font << /F1 ${fontRegularId} 0 R /F2 ${fontBoldId} 0 R /F3 ${fontMonoId} 0 R >> >> ` +
        `/Contents ${contentId} 0 R >>`
    );
    pageIds.push(pageId);
  });

  objects[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
  objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (let i = 0; i < objects.length; i += 1) {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
  }

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  return new Blob([pdf], { type: 'application/pdf' });
}

function padRow(left, middle = '', right = '') {
  const c1 = toAsciiSafe(left).slice(0, 28).padEnd(30, ' ');
  const c2 = toAsciiSafe(middle).slice(0, 18).padEnd(20, ' ');
  const c3 = toAsciiSafe(right).slice(0, 26);
  return `${c1}${c2}${c3}`.trimEnd();
}

export function downloadBusinessReportPdf(summary) {
  if (!summary) return;

  const periodLabel = summary.period?.isAllTime
    ? 'All Time'
    : `${summary.period?.from || 'Start'} to ${summary.period?.to || 'Present'}`;
  const generatedAt = new Date().toISOString().slice(0, 19).replace('T', ' ') + ' UTC';

  const lines = [
    { text: 'RUWANARA ROYAL MAJESTRY', font: 'bold', size: 17, color: '0.07 0.24 0.21', gap: 20 },
    { text: 'Business Operations & Financial Summary Report', font: 'bold', size: 12, color: '0.45 0.35 0.18', gap: 18 },
    { text: `Report Period: ${periodLabel}    |    Generated: ${generatedAt}`, size: 9, color: '0.35 0.35 0.35', gap: 12 },
    { rule: true, gap: 14 },

    // Executive Summary
    { text: 'EXECUTIVE SUMMARY', font: 'bold', size: 11, color: '0.07 0.24 0.21', gap: 16 },
    { text: padRow('Total Room Bookings:', String(summary.bookings?.totalCount ?? 0), formatCurrencyLkr(summary.bookings?.totalValue)), font: 'mono', size: 9, gap: 14 },
    { text: padRow('Occupancy Rate:', `${summary.occupancy?.occupancyRatePercent ?? 0}%`, `${summary.occupancy?.occupiedRoomNights ?? 0}/${summary.occupancy?.availableRoomNights ?? 0} nights`), font: 'mono', size: 9, gap: 14 },
    { text: padRow('Net Revenue:', formatCurrencyLkr(summary.revenue?.netRevenue), `Outst: ${formatCurrencyLkr(summary.revenue?.totalOutstandingBalance)}`), font: 'mono', size: 9, gap: 14 },
    { text: padRow('Hall Reservations:', String(summary.reservations?.totalCount ?? 0), formatCurrencyLkr(summary.reservations?.totalValue)), font: 'mono', size: 9, gap: 14 },
    { text: padRow('Registered Customers:', String(summary.customers?.totalCustomers ?? 0), `Repeat: ${summary.customers?.repeatCustomersCount ?? 0}`), font: 'mono', size: 9, gap: 18 },

    // 1. Bookings
    { rule: true, gap: 14 },
    { text: '1. ROOM BOOKING REPORT', font: 'bold', size: 11, color: '0.07 0.24 0.21', gap: 16 },
    { text: `Average Booking Value: ${formatCurrencyLkr(summary.bookings?.averageValue)}`, size: 9.5, gap: 15 },
    { text: padRow('Status', 'Bookings', 'Total Value'), font: 'bold', size: 9, gap: 13 },
    ...(summary.bookings?.byStatus || []).map((row) => ({
      text: padRow(row.status, String(row.count), formatCurrencyLkr(row.totalValue)),
      font: 'mono',
      size: 9,
      gap: 13,
    })),

    // 2. Occupancy
    { text: '', gap: 8 },
    { rule: true, gap: 14 },
    { text: '2. ROOM OCCUPANCY REPORT', font: 'bold', size: 11, color: '0.07 0.24 0.21', gap: 16 },
    { text: `Window: ${summary.occupancy?.windowFrom} to ${summary.occupancy?.windowTo} (${summary.occupancy?.days} days)`, size: 9.5, gap: 14 },
    { text: padRow('Active Rooms:', String(summary.occupancy?.activeRooms ?? 0), `Maintenance: ${summary.occupancy?.roomsByStatus?.MAINTENANCE ?? 0}`), font: 'mono', size: 9, gap: 13 },
    { text: padRow('Available Room-Nights:', String(summary.occupancy?.availableRoomNights ?? 0), `Occupied: ${summary.occupancy?.occupiedRoomNights ?? 0}`), font: 'mono', size: 9, gap: 13 },
    { text: padRow('Occupancy Rate:', `${summary.occupancy?.occupancyRatePercent ?? 0}%`, ''), font: 'mono', size: 9, gap: 16 },

    // 3. Revenue
    { rule: true, gap: 14 },
    { text: '3. REVENUE & OUTSTANDING BALANCES', font: 'bold', size: 11, color: '0.07 0.24 0.21', gap: 16 },
    { text: padRow('Gross Completed:', formatCurrencyLkr(summary.revenue?.grossCompletedPayments)), font: 'mono', size: 9, gap: 13 },
    { text: padRow('Total Refunds:', formatCurrencyLkr(summary.revenue?.totalRefunds)), font: 'mono', size: 9, gap: 13 },
    { text: padRow('Net Revenue:', formatCurrencyLkr(summary.revenue?.netRevenue)), font: 'mono', size: 9, gap: 13 },
    { text: padRow('Room Revenue:', formatCurrencyLkr(summary.revenue?.roomBookingRevenue), `Outst: ${formatCurrencyLkr(summary.revenue?.outstandingRoomBalance)}`), font: 'mono', size: 9, gap: 13 },
    { text: padRow('Hall Revenue:', formatCurrencyLkr(summary.revenue?.hallReservationRevenue), `Outst: ${formatCurrencyLkr(summary.revenue?.outstandingHallBalance)}`), font: 'mono', size: 9, gap: 14 },
    { text: 'Payment Methods:', font: 'bold', size: 9, gap: 13 },
    ...(summary.revenue?.byMethod || []).map((m) => ({
      text: padRow(`  ${m.method}`, formatCurrencyLkr(m.total)),
      font: 'mono',
      size: 9,
      gap: 13,
    })),

    // 4. Hall Reservations
    { text: '', gap: 8 },
    { rule: true, gap: 14 },
    { text: '4. HALL RESERVATION REPORT', font: 'bold', size: 11, color: '0.07 0.24 0.21', gap: 16 },
    { text: padRow('Status', 'Count', 'Total Value'), font: 'bold', size: 9, gap: 13 },
    ...(summary.reservations?.byStatus || []).map((row) => ({
      text: padRow(row.status, String(row.count), formatCurrencyLkr(row.totalValue)),
      font: 'mono',
      size: 9,
      gap: 13,
    })),
    { text: 'By Hall Type:', font: 'bold', size: 9, gap: 13 },
    ...(summary.reservations?.byHallType || []).map((row) => ({
      text: padRow(`  ${row.hallType}`, String(row.count)),
      font: 'mono',
      size: 9,
      gap: 13,
    })),

    // 5. Customers
    { text: '', gap: 8 },
    { rule: true, gap: 14 },
    { text: '5. CUSTOMER REPORT', font: 'bold', size: 11, color: '0.07 0.24 0.21', gap: 16 },
    { text: padRow('Total Customers:', String(summary.customers?.totalCustomers ?? 0), `New in Period: ${summary.customers?.newCustomersInPeriod ?? 0}`), font: 'mono', size: 9, gap: 13 },
    { text: padRow('Marketing Opt-In:', String(summary.customers?.marketingOptInCount ?? 0), `Repeat: ${summary.customers?.repeatCustomersCount ?? 0}`), font: 'mono', size: 9, gap: 14 },
    { text: 'Top Customers by Confirmed Spend:', font: 'bold', size: 9, gap: 13 },
    ...((summary.customers?.topCustomers || []).length > 0
      ? summary.customers.topCustomers.map((c) => ({
          text: padRow(c.name, `${c.roomBookingsCount}R / ${c.hallReservationsCount}H`, formatCurrencyLkr(c.confirmedValue)),
          font: 'mono',
          size: 9,
          gap: 13,
        }))
      : [{ text: '  No customer booking activity recorded yet.', size: 9, gap: 13 }]),
  ];

  const blob = buildPdfBlob(lines);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `ruwanara-business-report-${new Date().toISOString().slice(0, 10)}.pdf`;
  link.click();
  URL.revokeObjectURL(url);
}
