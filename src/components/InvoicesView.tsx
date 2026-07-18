/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useMemo } from "react";
import { 
  FileText, 
  Search, 
  Plus, 
  CheckCircle, 
  Clock, 
  AlertTriangle, 
  Download, 
  QrCode, 
  TrendingUp, 
  IndianRupee, 
  Mail, 
  Share2, 
  X,
  CreditCard,
  Check
} from "lucide-react";
import { AppDatabase } from "../data";
import { Invoice, Payment, PaymentStatus } from "../types";
import { formatCurrency } from "./DashboardView";

interface InvoicesViewProps {
  db: AppDatabase;
  onUpdateDb: (updater: (db: AppDatabase) => void) => void;
  onSetToast: (toast: { message: string; type: "success" | "error" }) => void;
}

export default function InvoicesView({ db, onUpdateDb, onSetToast }: InvoicesViewProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string>("inv_1");
  
  // Payment recorder states
  const [isRecordPaymentOpen, setIsRecordPaymentOpen] = useState(false);
  const [recordAmount, setRecordAmount] = useState("");
  const [recordMethod, setRecordMethod] = useState("UPI QR");
  
  const [showQrCheckout, setShowQrCheckout] = useState(false);

  // Computations
  const invoiceStats = useMemo(() => {
    let paidTotal = 0;
    let pendingTotal = 0;
    let grandTotal = 0;

    db.invoices.forEach(inv => {
      grandTotal += inv.total;
      paidTotal += inv.paid;
      pendingTotal += inv.balance;
    });

    return {
      paidTotal,
      pendingTotal,
      grandTotal,
      paidPercent: grandTotal > 0 ? Math.floor((paidTotal / grandTotal) * 100) : 0
    };
  }, [db.invoices]);

  const filteredInvoices = useMemo(() => {
    return db.invoices.filter(inv => {
      const customer = db.customers.find(c => c.id === inv.customerId);
      const matchesSearch = 
        inv.invoiceNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        customer?.name.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesStatus = statusFilter === "All" || inv.status === statusFilter;
      
      return matchesSearch && matchesStatus;
    });
  }, [db.invoices, searchQuery, statusFilter]);

  const activeInvoice = useMemo(() => {
    return db.invoices.find(inv => inv.id === selectedInvoiceId) || db.invoices[0] || null;
  }, [db.invoices, selectedInvoiceId]);

  const activeInvoiceCustomer = useMemo(() => {
    if (!activeInvoice) return null;
    return db.customers.find(c => c.id === activeInvoice.customerId) || null;
  }, [activeInvoice, db.customers]);

  const activeInvoiceOrder = useMemo(() => {
    if (!activeInvoice) return null;
    return db.orders.find(o => o.id === activeInvoice.orderId) || null;
  }, [activeInvoice, db.orders]);

  // Actions
  const handleRecordPayment = () => {
    if (!activeInvoice) return;
    const amt = parseFloat(recordAmount);
    if (!amt || isNaN(amt) || amt <= 0 || amt > activeInvoice.balance) {
      onSetToast({ message: "Please enter a valid, positive payment amount within outstanding balance.", type: "error" });
      return;
    }

    onUpdateDb(draft => {
      const idx = draft.invoices.findIndex(inv => inv.id === activeInvoice.id);
      if (idx !== -1) {
        const inv = draft.invoices[idx];
        inv.paid += amt;
        inv.balance = inv.total - inv.paid;
        
        const isPaidNow = inv.balance <= 0;
        inv.status = isPaidNow ? "Paid" : "Partial";

        // Record payment entry
        draft.payments.unshift({
          id: `p_rec_${Date.now()}`,
          orderId: inv.orderId,
          customerId: inv.customerId,
          amount: amt,
          type: isPaidNow ? "Full" : "Pending",
          method: recordMethod === "UPI QR" ? "QR" : (recordMethod as any),
          date: new Date().toISOString().split("T")[0],
          invoiceNumber: inv.invoiceNumber
        });

        // Update main order paymentStatus state
        const ordIdx = draft.orders.findIndex(o => o.id === inv.orderId);
        if (ordIdx !== -1) {
          draft.orders[ordIdx].advancePaid += amt;
          draft.orders[ordIdx].paymentStatus = isPaidNow ? PaymentStatus.PAID : PaymentStatus.PARTIAL;
        }

        // Update customer spending
        const custIdx = draft.customers.findIndex(c => c.id === inv.customerId);
        if (custIdx !== -1) {
          draft.customers[custIdx].lifetimeSpending += amt;
        }
      }
    });

    setIsRecordPaymentOpen(false);
    setRecordAmount("");
    onSetToast({ message: `Successfully recorded payment of ${formatCurrency(amt)} via ${recordMethod}!`, type: "success" });
  };

  const handlePrint = () => {
    onSetToast({ message: "Connecting to Thermal Invoice Desk... Printing Receipt!", type: "success" });
  };

  const handleDownloadPdf = () => {
    if (!activeInvoice || !activeInvoiceCustomer) {
      onSetToast({ message: "No active invoice selected to download.", type: "error" });
      return;
    }

    const businessName = db.session.user?.businessName || "Royal Heritage Tailors";
    const ownerName = db.session.user?.ownerName || "Master Tailor";
    
    // Let's build a beautiful receipt text block
    let txt = `=========================================\n`;
    txt += `          ${businessName.toUpperCase()}\n`;
    txt += `         Premium Bespoke Atelier\n`;
    txt += `=========================================\n`;
    txt += `Invoice No:   ${activeInvoice.invoiceNumber}\n`;
    txt += `Date:         ${activeInvoice.issueDate || activeInvoice.date}\n`;
    txt += `Due Date:     ${activeInvoice.dueDate}\n`;
    txt += `Status:       ${activeInvoice.status.toUpperCase()}\n`;
    txt += `-----------------------------------------\n`;
    txt += `CLIENT DETAILS:\n`;
    txt += `Name:         ${activeInvoiceCustomer.name}\n`;
    txt += `Phone:        ${activeInvoiceCustomer.phone}\n`;
    txt += `Email:        ${activeInvoiceCustomer.email}\n`;
    txt += `Address:      ${activeInvoiceCustomer.address}\n`;
    txt += `-----------------------------------------\n`;
    txt += `GARMENT DETAILS:\n`;
    if (activeInvoiceOrder) {
      txt += `Order Ref:    ${activeInvoiceOrder.orderNumber}\n`;
      txt += `Garment:      ${activeInvoiceOrder.favoriteStyle || "Custom Stitching"}\n`;
      txt += `Base Labor:   ₹${activeInvoiceOrder.totalAmount - (activeInvoiceOrder.advancePaid || 0)}\n`;
    } else {
      txt += `Item:         Bespoke Design Fitting\n`;
    }
    txt += `-----------------------------------------\n`;
    txt += `FINANCIALS:\n`;
    txt += `Subtotal:     ₹${activeInvoice.subtotal}\n`;
    txt += `Atelier Tax:  ₹${activeInvoice.tax} (18% GST)\n`;
    txt += `Total Price:  ₹${activeInvoice.total}\n`;
    txt += `Paid Advance: ₹${activeInvoice.paid}\n`;
    txt += `Balance Due:  ₹${activeInvoice.balance}\n`;
    txt += `=========================================\n`;
    txt += `      Thank you for your patronage!\n`;
    txt += `   Design. Detail. Distinction. 👑\n`;
    txt += `=========================================\n`;

    // Create a Blob and trigger a real browser file download
    const blob = new Blob([txt], { type: "text/plain;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `Invoice_${activeInvoice.invoiceNumber}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    onSetToast({ message: `Invoice ${activeInvoice.invoiceNumber} downloaded successfully!`, type: "success" });
  };

  return (
    <div className="space-y-6" id="invoices-view-container">
      
      {/* Header section */}
      <div className="border-b border-slate-100 pb-5">
        <h1 className="text-xl font-bold tracking-tight text-slate-900">Payments & Invoicing</h1>
        <p className="text-xs text-slate-500 mt-1">Audit accounts receivable, accept payments, dispatch receipts & generate dynamic UPI QR checkout codes.</p>
      </div>

      {/* Totals dashboard banner */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="p-4 bg-white border border-slate-200/80 rounded-2xl shadow-sm flex items-center space-x-4">
          <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600"><TrendingUp className="w-5 h-5" /></div>
          <div>
            <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wider">Total Receivable</span>
            <span className="text-base font-extrabold text-slate-900 mt-0.5 block">{formatCurrency(invoiceStats.grandTotal)}</span>
          </div>
        </div>
        <div className="p-4 bg-white border border-slate-200/80 rounded-2xl shadow-sm flex items-center space-x-4">
          <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600"><CheckCircle className="w-5 h-5" /></div>
          <div>
            <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wider">Payments Collected</span>
            <span className="text-base font-extrabold text-slate-900 mt-0.5 block">{formatCurrency(invoiceStats.paidTotal)}</span>
          </div>
        </div>
        <div className="p-4 bg-white border border-slate-200/80 rounded-2xl shadow-sm flex items-center space-x-4">
          <div className="p-2.5 rounded-xl bg-rose-50 text-rose-600"><AlertTriangle className="w-5 h-5" /></div>
          <div>
            <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wider">Outstanding Balance</span>
            <span className="text-base font-extrabold text-slate-900 mt-0.5 block">{formatCurrency(invoiceStats.pendingTotal)}</span>
          </div>
        </div>
        <div className="p-4 bg-slate-900 text-white rounded-2xl border border-slate-800 flex items-center justify-between">
          <div>
            <span className="text-[10px] text-slate-400 font-bold uppercase block tracking-wider">Collection Rate</span>
            <span className="text-lg font-black text-indigo-400 mt-0.5 block">{invoiceStats.paidPercent}%</span>
          </div>
          <div className="w-12 h-12 rounded-full border-4 border-indigo-500/20 border-t-indigo-400 flex items-center justify-center font-bold text-xs text-indigo-400">
            {invoiceStats.paidPercent}%
          </div>
        </div>
      </div>

      {/* Primary splitting layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Side: Invoice Register Table */}
        <div className="lg:col-span-1 bg-white border border-slate-200/85 rounded-2xl p-4 shadow-sm flex flex-col h-[calc(100vh-270px)]">
          <div className="mb-4">
            <h3 className="font-bold text-xs text-slate-800 uppercase tracking-wide">Invoices Archive</h3>
          </div>

          <div className="relative mb-3">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search invoice #, customer..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none"
            />
          </div>

          <div className="flex gap-1.5 overflow-x-auto pb-3 shrink-0">
            {["All", "Paid", "Partial", "Unpaid"].map(st => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase border transition ${
                  statusFilter === st 
                    ? "bg-slate-900 border-slate-900 text-white" 
                    : "bg-slate-50 border-slate-200 text-slate-500"
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          {/* List */}
          <div className="flex-1 overflow-y-auto space-y-2 pr-1">
            {filteredInvoices.map(inv => {
              const cust = db.customers.find(c => c.id === inv.customerId);
              return (
                <div
                  key={inv.id}
                  onClick={() => setSelectedInvoiceId(inv.id)}
                  className={`p-3 rounded-xl border cursor-pointer transition flex justify-between items-center text-xs ${
                    selectedInvoiceId === inv.id 
                      ? "bg-indigo-50/50 border-indigo-200" 
                      : "bg-white border-slate-100 hover:bg-slate-50/50"
                  }`}
                >
                  <div>
                    <span className="font-mono font-bold text-slate-900 block">{inv.invoiceNumber}</span>
                    <span className="text-[10px] text-slate-400 block mt-0.5 truncate max-w-[130px]">{cust?.name || "Client"}</span>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-bold text-slate-800 block">{formatCurrency(inv.total)}</span>
                    <span className={`text-[9px] font-extrabold uppercase mt-0.5 inline-block px-1.5 py-0.5 rounded-full ${
                      inv.status === "Paid" ? "bg-emerald-50 text-emerald-600" : inv.status === "Partial" ? "bg-amber-50 text-amber-600" : "bg-rose-50 text-rose-600"
                    }`}>
                      {inv.status}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Side: Invoice Statement inspection */}
        <div className="lg:col-span-2 bg-white border border-slate-200/85 rounded-2xl p-5 shadow-sm h-[calc(100vh-270px)] overflow-y-auto">
          {activeInvoice ? (
            <div className="space-y-6">
              
              {/* Top controls */}
              <div className="flex flex-wrap justify-between items-center gap-3 border-b border-slate-100 pb-4">
                <div className="flex items-center space-x-2.5">
                  <span className="p-2 bg-slate-50 border border-slate-200 text-slate-700 rounded-xl font-mono font-bold text-xs">{activeInvoice.invoiceNumber}</span>
                  <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                    activeInvoice.status === "Paid" ? "bg-emerald-50 text-emerald-600" : activeInvoice.status === "Partial" ? "bg-amber-50 text-amber-600" : "bg-rose-50 text-rose-600"
                  }`}>
                    {activeInvoice.status} Statement
                  </span>
                </div>

                <div className="flex items-center space-x-2">
                  <button 
                    id="record-sub-payment-btn"
                    onClick={() => setIsRecordPaymentOpen(true)}
                    className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition flex items-center space-x-1.5"
                  >
                    <CreditCard className="w-3.5 h-3.5" />
                    <span>Record Payment</span>
                  </button>
                  <button 
                    id="invoice-download-btn"
                    onClick={handleDownloadPdf}
                    className="p-1.5 border border-slate-200 hover:bg-slate-50 text-slate-500 hover:text-slate-900 rounded-xl transition"
                    title="Download Statement PDF"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Invoice Printable View layout mockup */}
              <div className="p-5 border border-slate-150 rounded-2xl bg-slate-50/50 space-y-5 text-xs">
                
                {/* Invoice header */}
                <div className="flex justify-between items-start gap-4">
                  <div>
                    <h4 className="font-extrabold text-sm text-slate-900 uppercase tracking-tight">Royal Heritage Atelier</h4>
                    <span className="text-[10px] text-slate-400 block mt-0.5">Custom Tailors & Dressmakers</span>
                    <span className="text-[10px] text-slate-400 block">Delhi NCR, India | GSTIN: 07AAAFR1290K1Z5</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">DATE OF DISPATCH</span>
                    <span className="font-bold text-slate-800 block mt-0.5">{activeInvoice.date}</span>
                    <span className="text-[10px] text-slate-400 block mt-2">DUE DATE: {activeInvoice.dueDate}</span>
                  </div>
                </div>

                {/* Billing details */}
                <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-100">
                  <div>
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block mb-1">BILLED CLIENT</span>
                    <span className="font-bold text-slate-900 block">{activeInvoiceCustomer?.name || "Premium Client"}</span>
                    <span className="text-[10px] text-slate-500 block mt-0.5">{activeInvoiceCustomer?.phone}</span>
                    <span className="text-[10px] text-slate-400 block truncate max-w-[200px]">{activeInvoiceCustomer?.address}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block mb-1">BESPOKE WORKORDER ID</span>
                    <span className="font-mono font-bold text-indigo-600 block">{activeInvoiceOrder?.orderNumber || "TOS-2000"}</span>
                    <span className="text-[10px] text-slate-500 block mt-0.5">Job Stage: {activeInvoiceOrder?.status}</span>
                  </div>
                </div>

                {/* Billing items breakdown */}
                <table className="w-full text-xs border-t border-b border-slate-150 py-3 my-4">
                  <thead>
                    <tr className="text-slate-400 font-bold uppercase text-[9px] border-b border-slate-100">
                      <th className="py-2 text-left">Garment Job Line Items</th>
                      <th className="py-2 text-center">Qty</th>
                      <th className="py-2 text-right">Bespoke price</th>
                      <th className="py-2 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    <tr>
                      <td className="py-2.5 font-medium">Bespoke Stitching, Trial fitting & Material fabric for Custom Suit / Blazer</td>
                      <td className="py-2.5 text-center">1 Set</td>
                      <td className="py-2.5 text-right">{formatCurrency(activeInvoice.subtotal)}</td>
                      <td className="py-2.5 text-right">{formatCurrency(activeInvoice.subtotal)}</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 font-medium text-slate-400">Atelier IGST Tax surcharge (18%)</td>
                      <td className="py-2.5 text-center text-slate-400">18%</td>
                      <td className="py-2.5 text-right text-slate-400">{formatCurrency(activeInvoice.tax)}</td>
                      <td className="py-2.5 text-right text-slate-400">{formatCurrency(activeInvoice.tax)}</td>
                    </tr>
                  </tbody>
                </table>

                {/* Bottom billing calculations */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  {/* Dynamic checkout link */}
                  <div>
                    <button 
                      id="invoice-qr-btn"
                      onClick={() => setShowQrCheckout(!showQrCheckout)}
                      className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-[10px] flex items-center space-x-1.5 transition"
                    >
                      <QrCode className="w-4 h-4" />
                      <span>{showQrCheckout ? "Hide Scan Checkout" : "Show UPI QR Checkout"}</span>
                    </button>
                  </div>

                  <div className="text-right space-y-1.5 w-full sm:w-48">
                    <div className="flex justify-between items-center">
                      <span className="text-slate-400 font-medium">Statement Total:</span>
                      <span className="font-bold text-slate-800">{formatCurrency(activeInvoice.total)}</span>
                    </div>
                    <div className="flex justify-between items-center text-emerald-600 font-bold">
                      <span>Deposited/Paid:</span>
                      <span>-{formatCurrency(activeInvoice.paid)}</span>
                    </div>
                    <div className="flex justify-between items-center text-rose-500 font-bold border-t border-slate-200 pt-1 text-sm">
                      <span>Remaining Balance:</span>
                      <span>{formatCurrency(activeInvoice.balance)}</span>
                    </div>
                  </div>
                </div>

                {/* Show QR Code dynamic checkout simulator */}
                {showQrCheckout && (
                  <div className="p-5 rounded-2xl border border-dashed border-indigo-200 bg-indigo-50/55 flex flex-col items-center justify-center text-center space-y-3 max-w-sm mx-auto">
                    <div className="p-2 bg-slate-950 border border-slate-800 rounded-2xl shadow-xl relative w-48 h-48 flex items-center justify-center overflow-hidden">
                      {/* High-Fidelity Custom SVG UPI QR Scanner matching user's specific glow and gold logo layout */}
                      <svg viewBox="0 0 120 120" className="w-40 h-40" xmlns="http://www.w3.org/2000/svg">
                        <defs>
                          {/* Inner soft radial glow */}
                          <radialGradient id="bgGrad" cx="50%" cy="50%" r="65%">
                            <stop offset="0%" stopColor="#1a1c24" />
                            <stop offset="60%" stopColor="#0e1014" />
                            <stop offset="100%" stopColor="#08090c" />
                          </radialGradient>

                          {/* Outer Neon Glow circles simulating camera flare & neon aurora corners */}
                          <radialGradient id="neonGlowTop" cx="15%" cy="15%" r="45%">
                            <stop offset="0%" stopColor="#10b981" stopOpacity="0.3" />
                            <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
                          </radialGradient>
                          <radialGradient id="neonGlowBottomLeft" cx="15%" cy="85%" r="45%">
                            <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.3" />
                            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
                          </radialGradient>
                          <radialGradient id="neonGlowBottomRight" cx="85%" cy="85%" r="45%">
                            <stop offset="0%" stopColor="#ec4899" stopOpacity="0.35" />
                            <stop offset="100%" stopColor="#ec4899" stopOpacity="0" />
                          </radialGradient>
                        </defs>

                        {/* Background Container */}
                        <rect x="0" y="0" width="120" height="120" rx="14" fill="url(#bgGrad)" />

                        {/* Ambient Neon Atmosphere */}
                        <circle cx="15" cy="15" r="45" fill="url(#neonGlowTop)" />
                        <circle cx="15" cy="105" r="45" fill="url(#neonGlowBottomLeft)" />
                        <circle cx="105" cy="105" r="45" fill="url(#neonGlowBottomRight)" />

                        {/* QR Finder Patterns (Crisp White) */}
                        {/* Top-Left Finder */}
                        <path d="M12,12 H32 V32 H12 Z M16,16 H28 V28 H16 Z" fill="#ffffff" />
                        <rect x="19" y="19" width="6" height="6" rx="1" fill="#ffffff" />

                        {/* Top-Right Finder */}
                        <path d="M88,12 H108 V32 H88 Z M92,16 H104 V28 H92 Z" fill="#ffffff" />
                        <rect x="95" y="19" width="6" height="6" rx="1" fill="#ffffff" />

                        {/* Bottom-Left Finder */}
                        <path d="M12,88 H32 V108 H12 Z M16,92 H28 V104 H16 Z" fill="#ffffff" />
                        <rect x="19" y="95" width="6" height="6" rx="1" fill="#ffffff" />

                        {/* Simulated high-fidelity complex QR Code data paths */}
                        <rect x="38" y="12" width="6" height="6" fill="#ffffff" />
                        <rect x="50" y="12" width="14" height="4" fill="#ffffff" />
                        <rect x="70" y="12" width="12" height="6" fill="#ffffff" />
                        
                        <rect x="38" y="22" width="14" height="6" fill="#ffffff" />
                        <rect x="58" y="22" width="6" height="14" fill="#ffffff" />
                        <rect x="70" y="24" width="12" height="4" fill="#ffffff" />

                        <rect x="38" y="32" width="6" height="6" fill="#ffffff" />
                        <rect x="76" y="34" width="6" height="12" fill="#ffffff" />
                        
                        <rect x="12" y="38" width="14" height="6" fill="#ffffff" />
                        <rect x="12" y="50" width="6" height="12" fill="#ffffff" />
                        <rect x="22" y="48" width="10" height="6" fill="#ffffff" />
                        <rect x="12" y="68" width="6" height="14" fill="#ffffff" />
                        <rect x="22" y="68" width="10" height="6" fill="#ffffff" />

                        <rect x="38" y="48" width="6" height="14" fill="#ffffff" />
                        <rect x="50" y="52" width="16" height="6" fill="#ffffff" />
                        <rect x="72" y="48" width="10" height="6" fill="#ffffff" />
                        
                        <rect x="88" y="38" width="14" height="6" fill="#ffffff" />
                        <rect x="94" y="48" width="14" height="6" fill="#ffffff" />
                        <rect x="88" y="58" width="6" height="14" fill="#ffffff" />
                        <rect x="100" y="58" width="8" height="6" fill="#ffffff" />
                        <rect x="88" y="78" width="12" height="6" fill="#ffffff" />

                        <rect x="38" y="76" width="14" height="6" fill="#ffffff" />
                        <rect x="38" y="88" width="22" height="14" fill="#ffffff" rx="1" />
                        <rect x="44" y="94" width="6" height="6" fill="#0e1014" />
                        <rect x="52" y="94" width="4" height="4" fill="#ffffff" />
                        
                        <rect x="68" y="80" width="14" height="6" fill="#ffffff" />
                        <rect x="68" y="92" width="6" height="14" fill="#ffffff" />
                        <rect x="80" y="92" width="12" height="4" fill="#ffffff" />
                        <rect x="80" y="102" width="22" height="6" fill="#ffffff" rx="1" />
                        <rect x="106" y="92" width="6" height="6" fill="#ffffff" />
                        <rect x="106" y="76" width="6" height="6" fill="#ffffff" />

                        {/* Center circular badge with gold accents and flying wings/bird emblem */}
                        <g transform="translate(48,48)">
                          {/* Inner dark badge disk with dual golden boundary rings */}
                          <circle cx="12" cy="12" r="12" fill="#1b1712" stroke="#cca150" strokeWidth="1.2" />
                          <circle cx="12" cy="12" r="10" fill="#1b1712" stroke="#0b0907" strokeWidth="0.8" />
                          
                          {/* Stylized custom gold bird logo (matches PhonePe / elegant flying wings style) */}
                          <path d="M6.5,14.5 C6.5,14.5 10,13.5 13.5,10 C16.5,6.5 17.5,6 17.5,6 C17.5,6 16.5,8 13,11.5 C10,14.5 8,15.2 6.5,15.2 Z" fill="#fbc02d" />
                          <path d="M8,15.8 C8,15.8 11,15.3 14,12.5 C16.5,10 17,10 17,10 C17,10 16,11.5 13,14 C10.5,16.2 9,16.4 8,16.4" fill="#f9a825" opacity="0.85" />
                          <circle cx="10" cy="12" r="0.75" fill="#ffffff" opacity="0.9" />
                        </g>
                      </svg>
                      
                      {/* Stylized Scan Target Corner Frames */}
                      <div className="absolute inset-2 border border-indigo-500/20 rounded-xl pointer-events-none"></div>
                      <div className="absolute top-2.5 left-2.5 w-3.5 h-3.5 border-t-2 border-l-2 border-indigo-500/60"></div>
                      <div className="absolute top-2.5 right-2.5 w-3.5 h-3.5 border-t-2 border-r-2 border-indigo-500/60"></div>
                      <div className="absolute bottom-2.5 left-2.5 w-3.5 h-3.5 border-b-2 border-l-2 border-indigo-500/60"></div>
                      <div className="absolute bottom-2.5 right-2.5 w-3.5 h-3.5 border-b-2 border-r-2 border-indigo-500/60"></div>
                    </div>
                    <div>
                      <span className="font-bold text-indigo-950 text-xs block">Scan with any UPI App</span>
                      <span className="text-[10px] text-slate-500 block mt-0.5">Dynamically linked to merchant ID: <strong className="text-slate-800">heritage@okaxis</strong></span>
                      <span className="text-[10px] text-indigo-650 font-extrabold block mt-1.5 bg-indigo-50 border border-indigo-100 rounded-lg py-1 px-2">
                        Checkout Amount: {formatCurrency(activeInvoice.balance)}
                      </span>
                    </div>
                  </div>
                )}

              </div>

            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-20 text-center h-full">
              <span className="text-slate-300 font-bold text-base block mb-1">Invoice Registers Empty</span>
              <span className="text-xs text-slate-400">No transactions recorded.</span>
            </div>
          )}
        </div>

      </div>

      {/* RECORD PAYMENT MODAL DIALOG */}
      {isRecordPaymentOpen && activeInvoice && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 border border-slate-150 shadow-2xl relative">
            <button 
              id="close-record-payment"
              onClick={() => setIsRecordPaymentOpen(false)} 
              className="absolute top-4 right-4 p-1 rounded-lg text-slate-400 hover:text-slate-600 transition"
            >
              <X className="w-4.5 h-4.5" />
            </button>
            <h3 className="font-bold text-sm text-slate-950 mb-3.5 flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-indigo-600" />
              <span>Record Client Payment</span>
            </h3>

            <div className="space-y-4">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Invoice balance due</span>
                <span className="text-lg font-black text-rose-500 block">{formatCurrency(activeInvoice.balance)}</span>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Specify Payment Amount (₹ INR) *</label>
                <input
                  type="text"
                  placeholder="e.g. 5000"
                  value={recordAmount}
                  onChange={(e) => setRecordAmount(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-xs"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Payment Channel *</label>
                <select
                  value={recordMethod}
                  onChange={(e) => setRecordMethod(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs bg-white text-slate-800"
                >
                  <option value="UPI QR">UPI scan QR Code</option>
                  <option value="Cash">Cash Handover</option>
                  <option value="Bank Transfer">Direct Bank Transfer</option>
                  <option value="Card Thermal">Pos Card Swipe</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 mt-5 border-t border-slate-150 pt-4">
              <button 
                id="cancel-record"
                onClick={() => setIsRecordPaymentOpen(false)} 
                className="px-4 py-2 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-xl text-xs font-semibold transition"
              >
                Cancel
              </button>
              <button 
                id="confirm-record"
                onClick={handleRecordPayment} 
                className="px-4.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition shadow-lg shadow-indigo-600/10"
              >
                Apply Payment
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
