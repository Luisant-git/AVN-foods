import React, { useState } from 'react';
import { CheckCircle2, FileText, Plus } from 'lucide-react';
import { useErp } from '../context/ErpContext';
import { PurchaseInvoice } from '../types/erp';

export const ProcurementPage: React.FC = () => {
  const { purchases, items, addPurchaseInvoice, markPurchasePaid } = useErp();

  const rawItems = items.filter((i) => i.type === 'RAW_MATERIAL');
  const [showGrnModal, setShowGrnModal] = useState(false);
  const [supplierName, setSupplierName] = useState('Kaveri Agro & Grains Pvt Ltd');
  const [invoiceNo, setInvoiceNo] = useState('INV-KAV-8852');
  const [selectedItemId, setSelectedItemId] = useState(rawItems[0]?.id ?? '');
  const [qty, setQty] = useState(50);
  const [rate, setRate] = useState(52);
  const [paymentMode, setPaymentMode] = useState<'CREDIT' | 'CASH' | 'UPI'>('CREDIT');

  const handleSaveGrn = (e: React.FormEvent) => {
    e.preventDefault();
    const item = rawItems.find((r) => r.id === selectedItemId);
    if (!item) return;

    const subtotal = qty * rate;
    const gstAmount = Math.round((subtotal * item.gstPct) / 100);
    const grandTotal = subtotal + gstAmount;

    const newInv: PurchaseInvoice = {
      id: `PO-${Date.now().toString().slice(-4)}`,
      invoiceNo,
      supplierName,
      supplierGstin: '33AAACK4821M1Z5',
      date: '2026-11-27',
      paymentMode,
      paymentStatus: paymentMode === 'CREDIT' ? 'PENDING' : 'PAID',
      subtotal,
      gstAmount,
      grandTotal,
      items: [
        {
          itemId: item.id,
          itemName: item.name,
          qty,
          unit: item.uom.issueUnit,
          rate,
          gstPct: item.gstPct,
          total: grandTotal,
        },
      ],
    };

    addPurchaseInvoice(newInv);
    setShowGrnModal(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-none border border-[#E5E7EB] bg-white p-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">
            Supplier Procurement & GRN Invoices
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Record vendor invoices, GST breakdowns, credit/cash settlements, and auto-credit Central Store Stock.
          </p>
        </div>
        <button
          onClick={() => setShowGrnModal(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-[#FF5A1F] px-4 py-2.5 text-xs font-bold text-white shadow-sm shadow-orange-500/20 hover:bg-[#E54D16]"
        >
          <Plus className="h-4 w-4" />
          New Purchase / GRN Entry
        </button>
      </div>

      {/* Purchase Invoices List */}
      <div className="space-y-3">
        {purchases.map((inv) => (
          <div
            key={inv.id}
            className="rounded-none border border-[#E5E7EB] bg-white p-5"
          >
            <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-3.5 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <FileText className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-extrabold text-slate-900">{inv.supplierName}</h3>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600">
                      {inv.invoiceNo}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">
                    GSTIN: {inv.supplierGstin} · Date: {inv.date} · Mode: {inv.paymentMode}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="text-right">
                  <p className="text-base font-black text-slate-900 tabular-nums">
                    ₹{inv.grandTotal.toLocaleString('en-IN')}
                  </p>
                  <p className="text-[11px] text-slate-400 tabular-nums">
                    Incl. GST ₹{inv.gstAmount.toLocaleString('en-IN')}
                  </p>
                </div>
                {inv.paymentStatus === 'PENDING' ? (
                  <button
                    onClick={() => markPurchasePaid(inv.id)}
                    className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800 hover:bg-amber-100"
                  >
                    Mark Paid
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    PAID
                  </span>
                )}
              </div>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {inv.items.map((line) => (
                <div
                  key={line.itemId}
                  className="rounded-xl bg-slate-50 px-3 py-1.5 text-xs text-slate-700"
                >
                  <span className="font-bold">{line.itemName}</span> · {line.qty} {line.unit} @ ₹
                  {line.rate}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* GRN Modal */}
      {showGrnModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-3 backdrop-blur-xs sm:p-4">
          <form onSubmit={handleSaveGrn} className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6">
            <h3 className="text-base font-extrabold text-slate-900">Record Vendor GRN & Invoice</h3>
            <div className="mt-4 space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700">Supplier Name</label>
                <input
                  value={supplierName}
                  onChange={(e) => setSupplierName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="font-bold text-slate-700">Invoice Number</label>
                  <input
                    value={invoiceNo}
                    onChange={(e) => setInvoiceNo(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700">Payment Mode</label>
                  <select
                    value={paymentMode}
                    onChange={(e) => setPaymentMode(e.target.value as 'CREDIT' | 'CASH' | 'UPI')}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                  >
                    <option value="CREDIT">Credit</option>
                    <option value="UPI">UPI</option>
                    <option value="CASH">Cash</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="font-bold text-slate-700">Raw Material Item</label>
                <select
                  value={selectedItemId}
                  onChange={(e) => {
                    setSelectedItemId(e.target.value);
                    const found = rawItems.find((r) => r.id === e.target.value);
                    if (found) setRate(found.unitCost);
                  }}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                >
                  {rawItems.map((rm) => (
                    <option key={rm.id} value={rm.id}>
                      {rm.name} ({rm.uom.issueUnit})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="font-bold text-slate-700">Quantity Received</label>
                  <input
                    type="number"
                    min={1}
                    value={qty}
                    onChange={(e) => setQty(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 tabular-nums"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700">Rate per Unit (₹)</label>
                  <input
                    type="number"
                    min={1}
                    value={rate}
                    onChange={(e) => setRate(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 tabular-nums"
                  />
                </div>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowGrnModal(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#FF5A1F] px-4 py-2 text-xs font-bold text-white"
              >
                Post GRN & Update Stock
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

