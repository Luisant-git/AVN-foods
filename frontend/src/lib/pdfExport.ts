import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { ExpenseVoucher, PurchaseInvoice } from '../types/erp';

const formatInr = (val: number, decimals = 2) =>
  `Rs. ${val.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;

const todayIso = () => new Date().toISOString().slice(0, 10);

function addPdfHeader(doc: jsPDF, title: string, metaLine: string) {
  doc.setFillColor(17, 24, 39);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 24, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(title, 14, 11);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(209, 213, 219);
  doc.text(metaLine, 14, 18);
  doc.setTextColor(17, 24, 39);
}

/** Downloads a formatted PDF report for all currently filtered Purchase / GRN Invoices. */
export function downloadPurchaseReportPdf(invoices: PurchaseInvoice[], filterSummary = 'All Invoices') {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const totalAmount = invoices.reduce((s, inv) => s + inv.grandTotal, 0);
  const pendingAmount = invoices
    .filter((i) => i.paymentStatus === 'PENDING')
    .reduce((s, inv) => s + inv.grandTotal, 0);

  addPdfHeader(
    doc,
    'Purchase Master & GRN Invoices Report',
    `Generated: ${todayIso()} | Filter: ${filterSummary} | Count: ${invoices.length} | Total: ${formatInr(totalAmount, 0)} | Pending Credit: ${formatInr(pendingAmount, 0)}`
  );

  autoTable(doc, {
    startY: 30,
    head: [['Date', 'Entry No', 'Supp. Inv. No.', 'Supplier', 'GSTIN', 'Items', 'Mode', 'Status', 'Total Amount']],
    body: invoices.map((inv) => [
      inv.date,
      inv.entryNo || inv.invoiceNo,
      inv.supplierInvoiceNo || inv.invoiceNo,
      inv.supplierName,
      inv.supplierGstin || '-',
      inv.items.length > 1
        ? `${inv.items[0]?.itemName || '-'} (+${inv.items.length - 1})`
        : inv.items[0]?.itemName || '-',
      inv.paymentMode,
      inv.paymentStatus,
      formatInr(inv.grandTotal, 2),
    ]),
    styles: { fontSize: 8, cellPadding: 2.5 },
    headStyles: { fillColor: [255, 107, 43], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [249, 250, 251] },
    columnStyles: { 8: { halign: 'right', fontStyle: 'bold' } },
  });

  doc.save(`Purchase_Invoices_Report_${todayIso()}.pdf`);
}

/** Downloads a single detailed Purchase / GRN Invoice PDF. */
export function downloadSinglePurchaseInvoicePdf(inv: PurchaseInvoice) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const refNo = inv.entryNo || inv.invoiceNo;

  addPdfHeader(
    doc,
    `Purchase Invoice — ${refNo}`,
    `Supplier: ${inv.supplierName} | GSTIN: ${inv.supplierGstin || '-'} | Date: ${inv.date}`
  );

  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text(`Supp. Inv. No: ${inv.supplierInvoiceNo || inv.invoiceNo}`, 14, 32);
  doc.text(`Payment Mode: ${inv.paymentMode}   |   Status: ${inv.paymentStatus}`, 14, 38);

  autoTable(doc, {
    startY: 44,
    head: [['#', 'Item', 'Qty', 'PRate', 'WRate / SRate', 'Disc', 'GST %', 'Total']],
    body: inv.items.map((line, i) => [
      String(i + 1),
      line.batchCode ? `${line.itemName} (${line.batchCode})` : line.itemName,
      `${line.qty} ${line.unit}`,
      formatInr(line.rate, 2),
      `${line.wRate || 0} / ${line.sRate || 0}`,
      formatInr(line.discAmt ?? 0, 2),
      `${line.gstPct}%`,
      formatInr(line.total, 2),
    ]),
    styles: { fontSize: 8.5, cellPadding: 2.5 },
    headStyles: { fillColor: [255, 107, 43], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [249, 250, 251] },
    columnStyles: {
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right' },
      5: { halign: 'right' },
      6: { halign: 'right' },
      7: { halign: 'right', fontStyle: 'bold' },
    },
  });

  const finalY = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 120;
  let y = finalY + 8;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(`Subtotal: ${formatInr(inv.subtotal, 2)}    |    GST: ${formatInr(inv.gstAmount, 2)}`, 14, y);
  if (inv.discount || inv.transportCharge || inv.wages) {
    y += 6;
    doc.text(
      `Discount: -${formatInr(inv.discount ?? 0, 2)}   |   Transport: +${formatInr(inv.transportCharge ?? 0, 2)}   |   Wages: +${formatInr(inv.wages ?? 0, 2)}`,
      14,
      y
    );
  }
  y += 8;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(`Grand Total: ${formatInr(inv.grandTotal, 2)}`, 14, y);

  doc.save(`Purchase_Invoice_${refNo}.pdf`);
}

/** Downloads a formatted PDF report for filtered Expenses Ledger entries. */
export function downloadExpensesReportPdf(expenses: ExpenseVoucher[], filterSummary = 'All Expenses') {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const totalAmount = expenses.reduce((s, e) => s + e.amount, 0);

  addPdfHeader(
    doc,
    'Expenses Ledger Report',
    `Generated: ${todayIso()} | Filter: ${filterSummary} | Vouchers: ${expenses.length} | Total Amount: ${formatInr(totalAmount, 2)}`
  );

  autoTable(doc, {
    startY: 30,
    head: [['S.No', 'Date', 'Voucher No', 'Category', 'Description', 'Mode', 'Paid By', 'Status', 'Amount']],
    body: expenses.map((e, i) => [
      String(i + 1),
      e.date.slice(0, 10),
      e.voucherNo,
      e.category,
      e.description,
      e.paymentMode,
      e.paidBy,
      e.approvalStatus,
      formatInr(e.amount, 2),
    ]),
    styles: { fontSize: 8.5, cellPadding: 2.5 },
    headStyles: { fillColor: [17, 24, 39], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [249, 250, 251] },
    columnStyles: { 8: { halign: 'right', fontStyle: 'bold' } },
  });

  doc.save(`Expenses_Ledger_${todayIso()}.pdf`);
}

