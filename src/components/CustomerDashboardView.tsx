/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, Fragment } from "react";
import { 
  Scissors, 
  FileText, 
  IndianRupee, 
  User, 
  Calendar, 
  Bell, 
  LogOut, 
  CheckCircle, 
  Clock, 
  Shirt, 
  Package, 
  Eye, 
  Download, 
  ChevronRight, 
  List, 
  Lock, 
  Check, 
  Send, 
  AlertCircle, 
  ArrowLeft, 
  RefreshCw, 
  Sparkles, 
  Layers,
  Sparkle,
  X
} from "lucide-react";
import { motion } from "motion/react";
import { AppDatabase } from "../data";
import { Customer, Order, Measurement, Invoice, ProductionStage, PRODUCTION_STAGES_ORDER, PaymentStatus, OrderPriority } from "../types";

interface CustomerDashboardViewProps {
  db: AppDatabase;
  customerId: string;
  onLogout: () => void;
  onSetToast: (toast: { message: string; type: "success" | "error" }) => void;
  onUpdateDb?: (updater: (db: AppDatabase) => void) => void;
}

export default function CustomerDashboardView({
  db,
  customerId,
  onLogout,
  onSetToast,
  onUpdateDb
}: CustomerDashboardViewProps) {
  const [activeSubTab, setActiveSubTab] = useState<"home" | "tracking" | "passport" | "billing">("home");
  const [selectedOrderForTracking, setSelectedOrderForTracking] = useState<string | null>(null);
  const [selectedInvoiceForModal, setSelectedInvoiceForModal] = useState<Invoice | null>(null);
  const [activeMeasurementTemplate, setActiveMeasurementTemplate] = useState<string | null>(null);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<"upi" | "card" | "netbanking">("upi");

  const handleDownloadInvoice = (inv: Invoice) => {
    const content = `==================================================
                 TAX INVOICE
==================================================
Atelier: Royal Heritage Tailors
Address: Connaught Place, New Delhi - 110001
GSTIN: 07AAAAT1234F1Z1
--------------------------------------------------
Invoice Number : ${inv.invoiceNumber}
Date Issued    : ${inv.date}
Order Ref      : ${inv.orderId}
--------------------------------------------------
Billed To Patron:
Name           : ${customer?.name || "Patron"}
Phone          : ${customer?.phone || ""}
Address        : ${customer?.address || ""}
--------------------------------------------------
Description: Premium Bespoke Commission Fabric & Stitching
Qty        : 1
Subtotal   : INR ${inv.subtotal.toLocaleString()}
GST (18%)  : INR ${inv.tax.toLocaleString()}
--------------------------------------------------
Total Tax Inclusive : INR ${inv.total.toLocaleString()}
Amount Settled      : INR ${(inv.total - inv.balance).toLocaleString()}
Outstanding Balance : INR ${inv.balance.toLocaleString()}
Status              : ${inv.balance === 0 ? "FULLY PAID" : "PARTIAL OUTSTANDING"}
==================================================
Thank you for your valued patronage!
==================================================`;

    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Invoice-${inv.invoiceNumber}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    onSetToast({ message: `Invoice ${inv.invoiceNumber} downloaded as text file!`, type: "success" });
  };

  const handleSettlePayment = (inv: Invoice) => {
    if (onUpdateDb) {
      onUpdateDb((draft) => {
        const invIndex = draft.invoices.findIndex(i => i.id === inv.id);
        if (invIndex !== -1) {
          draft.invoices[invIndex].balance = 0;
          // also set order paymentStatus to "PAID" if relevant
          const orderId = draft.invoices[invIndex].orderId;
          const orderIndex = draft.orders.findIndex(o => o.id === orderId);
          if (orderIndex !== -1) {
            draft.orders[orderIndex].paymentStatus = PaymentStatus.PAID;
          }
        }
      });
      setSelectedInvoiceForModal({
        ...inv,
        balance: 0
      });
      onSetToast({ message: `Successfully settled payment for Invoice ${inv.invoiceNumber}! Status is now fully paid.`, type: "success" });
    } else {
      onSetToast({ message: "No database updater configured.", type: "error" });
    }
  };

  // 1. Resolve Customer Data Safely
  const customer = db.customers.find(c => c.id === customerId);
  if (!customer) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-6 text-center text-white font-sans">
        <div className="bg-slate-950 border border-slate-800 p-8 rounded-3xl max-w-md shadow-2xl">
          <AlertCircle className="w-12 h-12 text-rose-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold mb-2">Workspace Isolation Error</h2>
          <p className="text-sm text-slate-400 mb-6">Your customer profile could not be located in the active boutique catalog. Please contact your tailoring shop.</p>
          <button onClick={onLogout} className="px-6 py-2.5 bg-indigo-650 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition">
            Exit Portal
          </button>
        </div>
      </div>
    );
  }

  // 2. Resolve Orders & Financial Aggregates
  const clientOrders = db.orders.filter(o => o.customerId === customerId);
  const clientInvoices = db.invoices.filter(i => i.customerId === customerId);
  const activeOrders = clientOrders.filter(o => o.status !== ProductionStage.DELIVERED);
  
  const totalInvoiced = clientInvoices.reduce((acc, inv) => acc + inv.total, 0);
  const totalPaid = clientInvoices.reduce((acc, inv) => acc + (inv.total - inv.balance), 0);
  const remainingDue = clientInvoices.reduce((acc, inv) => acc + inv.balance, 0);

  // Resolve Customer Passport Data
  const clientMeasurements = db.measurements.filter(m => m.customerId === customerId);

  // If active template isn't set, select first one available
  if (!activeMeasurementTemplate && clientMeasurements.length > 0) {
    setActiveMeasurementTemplate(clientMeasurements[0].template);
  }

  // Default Artisan Lookup
  const getTailorName = (tailorId: string) => {
    const emp = db.employees.find(e => e.id === tailorId);
    return emp ? emp.name : "Senior Atelier Artisan";
  };

  const getTailorAvatar = (tailorId: string) => {
    const emp = db.employees.find(e => e.id === tailorId);
    return emp ? emp.avatar : "👔";
  };

  // 3. Resolve Customer-Specific Alerts / Notifications
  // Filter alerts by checking if titles or descriptions mention customer's orders or the customer's name
  const clientAlerts = db.notifications.filter(n => {
    if (n.orderId) {
      return clientOrders.some(o => o.id === n.orderId);
    }
    const nameLower = customer.name.toLowerCase();
    return n.description.toLowerCase().includes(nameLower) || n.title.toLowerCase().includes(nameLower);
  });

  // Highlight Current Order Stage Helpers
  const getStageIndex = (stage: ProductionStage): number => {
    return PRODUCTION_STAGES_ORDER.indexOf(stage);
  };

  // Trigger simulated invoice print
  const handlePrintInvoice = (invoice: Invoice) => {
    window.print();
    onSetToast({ message: "Dispatched print layout configuration to device spool.", type: "success" });
  };

  // Copy WhatsApp alert draft for current user simulation
  const handleWhatsAppAlertCopy = (notifBody: string) => {
    navigator.clipboard.writeText(notifBody);
    onSetToast({ message: "WhatsApp message draft compiled & copied to clipboard!", type: "success" });
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800 font-sans flex flex-col md:flex-row select-none" id="customer-portal-shell">
      
      {/* Mobile Header Banner */}
      <div className="md:hidden bg-slate-900 text-white p-4 flex items-center justify-between border-b border-slate-800 sticky top-0 z-40">
        <div 
          onClick={() => setActiveSubTab("home")}
          className="flex items-center space-x-2.5 cursor-pointer hover:opacity-90 active:scale-95 transition-transform"
          title="Go to Patron Summary"
        >
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center">
            <Scissors className="w-4 h-4 text-white" />
          </div>
          <div>
            <span className="font-extrabold text-xs tracking-tight block text-white">AI FabriCo</span>
            <span className="text-[9px] text-indigo-300 block">Patron Tracking Portal</span>
          </div>
        </div>
        <button 
          onClick={onLogout} 
          className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white transition"
          title="Sign Out"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>

      {/* Interactive Mobile Nav Bar */}
      <div className="md:hidden bg-white border-t border-slate-200 fixed bottom-0 left-0 right-0 z-40 grid grid-cols-4 p-1.5 shadow-xl">
        {[
          { id: "home", label: "Home", icon: <User className="w-4 h-4" /> },
          { id: "tracking", label: "Track", icon: <Clock className="w-4 h-4" /> },
          { id: "passport", label: "Fit ID", icon: <Scissors className="w-4 h-4" /> },
          { id: "billing", label: "Invoices", icon: <IndianRupee className="w-4 h-4" /> }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveSubTab(tab.id as any)}
            className={`flex flex-col items-center justify-center py-1 rounded-xl text-[9px] font-bold transition-all ${
              activeSubTab === tab.id 
                ? "text-indigo-650 bg-indigo-50/70" 
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            {tab.icon}
            <span className="mt-0.5">{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-64 bg-slate-900 text-white flex-col justify-between select-none flex-shrink-0 h-screen sticky top-0" id="customer-sidebar">
        <div>
          {/* Brand Identity */}
          <div className="p-5 border-b border-slate-800 flex items-center justify-between">
            <div 
              onClick={() => setActiveSubTab("home")}
              className="flex items-center space-x-2.5 cursor-pointer hover:opacity-90 active:scale-95 transition-transform"
              title="Go to Patron Summary"
            >
              <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-600/30">
                <Scissors className="w-4.5 h-4.5 text-white" />
              </div>
              <div>
                <span className="font-extrabold text-sm tracking-tight text-white block">AI FabriCo</span>
                <span className="text-[10px] text-indigo-300 font-semibold block leading-none">Patron Portal</span>
              </div>
            </div>
            <div className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[8px] font-bold tracking-wider uppercase">
              Secure Live
            </div>
          </div>

          {/* Patron profile widget in sidebar */}
          <div className="p-4 border-b border-slate-800 bg-slate-950/40">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex items-center justify-center font-extrabold text-base shadow-inner">
                {customer.name.charAt(0).toUpperCase()}
              </div>
              <div className="overflow-hidden">
                <span className="font-bold text-xs text-slate-100 block truncate">{customer.name}</span>
                <span className="text-[9px] text-indigo-300 block truncate font-mono mt-0.5">{customer.phone}</span>
              </div>
            </div>
          </div>

          {/* Nav Links */}
          <nav className="p-3 space-y-1 mt-3">
            {[
              { id: "home", label: "Patron Summary", icon: <User className="w-4 h-4" /> },
              { id: "tracking", label: "Live Order Tracking", icon: <Clock className="w-4 h-4" /> },
              { id: "passport", label: "Measurement Fit ID", icon: <Scissors className="w-4 h-4" /> },
              { id: "billing", label: "My Invoices & Receipts", icon: <IndianRupee className="w-4 h-4" /> }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveSubTab(tab.id as any)}
                className={`w-full flex items-center space-x-3.5 py-2.5 px-4 rounded-xl text-xs font-semibold tracking-wide transition ${
                  activeSubTab === tab.id 
                    ? "bg-indigo-600 text-white font-bold border border-indigo-500/50 shadow-md shadow-indigo-650/20" 
                    : "text-slate-400 hover:bg-slate-800 hover:text-white"
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>

        {/* Sidebar Footer Logout */}
        <div className="p-4 border-t border-slate-800">
          <button 
            onClick={onLogout}
            className="w-full flex items-center justify-center space-x-2 py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-rose-950/50 hover:text-rose-400 hover:border-rose-900 border border-slate-700/60 text-xs font-bold text-slate-300 transition"
          >
            <LogOut className="w-3.5 h-3.5 text-rose-400" />
            <span>Sign Out Securely</span>
          </button>
        </div>
      </aside>

      {/* Main Content Pane */}
      <main className="flex-1 p-4 md:p-8 overflow-y-auto pb-24 md:pb-8">
        
        {/* Desktop Top Bar */}
        <div className="hidden md:flex items-center justify-between mb-8 pb-4 border-b border-slate-200">
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900">Welcome Back, {customer.name}</h1>
            <p className="text-xs text-slate-500">Real-time bespoke tailoring telemetry synchronized directly with master artisans.</p>
          </div>
          <div className="flex items-center space-x-4">
            <div className="bg-white px-3 py-1.5 rounded-xl border border-slate-200 text-right">
              <span className="text-[10px] text-slate-400 block uppercase font-bold tracking-wider">Preferred Fit</span>
              <span className="text-xs font-bold text-indigo-600">{customer.preferredFit || "Regular Custom Fit"}</span>
            </div>
            <div className="bg-white px-3 py-1.5 rounded-xl border border-slate-200 text-right">
              <span className="text-[10px] text-slate-400 block uppercase font-bold tracking-wider">Patron Status</span>
              <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                <CheckCircle className="w-3.5 h-3.5" /> Synchronized
              </span>
            </div>
          </div>
        </div>

        {/* RENDER ACTIVE TAB VIEW */}
        <div className="w-full">
          
          {/* ==================== HOME SUBTAB ==================== */}
          {activeSubTab === "home" && (
            <div className="space-y-6 animate-in fade-in duration-200">
              
              {/* Profile Card & Key Aggregates Block */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Profile Widget */}
                <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs flex flex-col items-center text-center relative overflow-hidden">
                  <div className="absolute top-0 right-0 px-3 py-1.5 bg-indigo-50 border-bl border-indigo-100 rounded-bl-2xl text-[10px] font-black text-indigo-650 tracking-wider">
                    PATRON # {customer.id}
                  </div>
                  
                  {/* Photo or Initials */}
                  <div className="relative mt-4 mb-4">
                    <div className="w-24 h-24 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex items-center justify-center font-black text-3xl shadow-lg border-4 border-white">
                      {customer.name.charAt(0).toUpperCase()}
                    </div>
                    <span className="absolute bottom-1 right-1 w-5 h-5 rounded-full bg-emerald-500 border-2 border-white flex items-center justify-center">
                      <span className="w-2 h-2 rounded-full bg-white animate-pulse"></span>
                    </span>
                  </div>

                  <h3 className="text-lg font-black text-slate-800">{customer.name}</h3>
                  <span className="text-xs font-bold text-indigo-650 bg-indigo-50/80 px-2.5 py-1 rounded-full mt-1.5">{customer.favoriteStyle || "Couture Patron"}</span>
                  
                  <div className="grid grid-cols-2 gap-4 w-full mt-6 pt-6 border-t border-slate-100 text-left">
                    <div>
                      <span className="text-[9px] font-bold uppercase text-slate-400 tracking-wider">Email Address</span>
                      <span className="text-xs font-semibold text-slate-700 block truncate mt-0.5">{customer.email}</span>
                    </div>
                    <div>
                      <span className="text-[9px] font-bold uppercase text-slate-400 tracking-wider">Phone contact</span>
                      <span className="text-xs font-semibold text-slate-700 block mt-0.5">{customer.phone}</span>
                    </div>
                    <div>
                      <span className="text-[9px] font-bold uppercase text-slate-400 tracking-wider">Atelier Since</span>
                      <span className="text-xs font-semibold text-slate-700 block mt-0.5">{customer.customerSince}</span>
                    </div>
                    <div>
                      <span className="text-[9px] font-bold uppercase text-slate-400 tracking-wider">Favorite Fabric</span>
                      <span className="text-xs font-semibold text-slate-700 block mt-0.5">{customer.favoriteFabric || "Cashmere Blend"}</span>
                    </div>
                  </div>
                </div>

                {/* Dashboard Metrics */}
                <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  
                  <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Tailoring Active Orders</span>
                      <span className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
                        <Clock className="w-4 h-4" />
                      </span>
                    </div>
                    <div className="mt-4">
                      <span className="text-4xl font-extrabold text-slate-800 block tracking-tight">{activeOrders.length}</span>
                      <span className="text-xs text-slate-500 block mt-1">In continuous handcrafted production</span>
                    </div>
                    <button 
                      onClick={() => setActiveSubTab("tracking")}
                      className="mt-6 flex items-center justify-between text-xs font-bold text-indigo-600 hover:text-indigo-700 pt-3 border-t border-slate-100 text-left"
                    >
                      <span>Track progress lines</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Couture Passport Status</span>
                      <span className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
                        <Scissors className="w-4 h-4" />
                      </span>
                    </div>
                    <div className="mt-4">
                      <span className="text-4xl font-extrabold text-slate-800 block tracking-tight">{clientMeasurements.length}</span>
                      <span className="text-xs text-slate-500 block mt-1">Garment templates locked in database</span>
                    </div>
                    <button 
                      onClick={() => setActiveSubTab("passport")}
                      className="mt-6 flex items-center justify-between text-xs font-bold text-emerald-600 hover:text-emerald-700 pt-3 border-t border-slate-100 text-left"
                    >
                      <span>View Fit Measurement specs</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs sm:col-span-2 grid grid-cols-3 gap-4">
                    <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
                      <span className="text-[9px] font-bold text-slate-400 uppercase block tracking-wider">Total Orders</span>
                      <span className="text-xl font-extrabold text-slate-800 block mt-1">{clientOrders.length}</span>
                    </div>
                    <div className="p-3 bg-indigo-50/40 rounded-2xl border border-indigo-100/30">
                      <span className="text-[9px] font-bold text-indigo-500 uppercase block tracking-wider">Total Paid</span>
                      <span className="text-xl font-extrabold text-indigo-650 block mt-1">₹{totalPaid.toLocaleString()}</span>
                    </div>
                    <div className="p-3 bg-rose-50 rounded-2xl border border-rose-100">
                      <span className="text-[9px] font-bold text-rose-500 uppercase block tracking-wider">Pending Balance</span>
                      <span className="text-xl font-extrabold text-rose-700 block mt-1">₹{remainingDue.toLocaleString()}</span>
                    </div>
                  </div>

                </div>

              </div>

              {/* Quick Tracking Overview / Highlighting Current Orders */}
              <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="font-extrabold text-sm text-slate-800">My Active Couture Queue</h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">Real-time status updates of active orders currently undergoing stitching.</p>
                  </div>
                  <span className="px-2.5 py-1 bg-indigo-50 text-indigo-650 border border-indigo-100 rounded-lg text-[10px] font-black">
                    {activeOrders.length} Active Workloads
                  </span>
                </div>

                {activeOrders.length > 0 ? (
                  <div className="space-y-4">
                    {activeOrders.map((order) => {
                      const completedCount = getStageIndex(order.status) + 1;
                      const totalCount = PRODUCTION_STAGES_ORDER.length;
                      const pct = Math.round((completedCount / totalCount) * 100);
                      
                      return (
                        <div key={order.id} className="p-4 bg-slate-50/70 border border-slate-200/80 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
                          <div>
                            <div className="flex items-center space-x-2">
                              <span className="font-bold text-xs text-slate-800">{order.orderNumber}</span>
                              <span className="px-2 py-0.5 bg-indigo-100 text-indigo-700 border border-indigo-200 text-[9px] font-extrabold rounded">
                                {order.status}
                              </span>
                              {order.priority === OrderPriority.HIGH && (
                                <span className="px-2 py-0.5 bg-rose-100 text-rose-700 border border-rose-200 text-[9px] font-extrabold rounded">
                                  Urgent Priority
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-slate-500 block mt-1.5">
                              Assigned Master: <strong className="text-slate-700">{getTailorName(order.assignedTailorId)}</strong> | Est. Delivery: <strong className="text-indigo-600">{order.deliveryDate}</strong>
                            </span>
                          </div>

                          <div className="flex items-center space-x-4">
                            <div className="w-32 bg-slate-200 h-1.5 rounded-full overflow-hidden">
                              <div className="bg-emerald-500 h-full rounded-full transition-all duration-300" style={{ width: `${pct}%` }}></div>
                            </div>
                            <span className="text-xs font-black text-slate-700">{pct}%</span>
                            
                            <button
                              onClick={() => {
                                setSelectedOrderForTracking(order.id);
                                setActiveSubTab("tracking");
                              }}
                              className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-indigo-50 hover:text-indigo-600 rounded-xl text-[10px] font-bold text-slate-600 transition flex items-center gap-1"
                            >
                              <Eye className="w-3 h-3" /> Track Order
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-8 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                    <CheckCircle className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                    <span className="font-bold text-xs text-slate-600 block">No Active Orders</span>
                    <p className="text-[10px] text-slate-400 mt-1">All of your garments have been fully completed and delivered!</p>
                  </div>
                )}
              </div>

            </div>
          )}


          {/* ==================== TRACKING SUBTAB ==================== */}
          {activeSubTab === "tracking" && (
            <div className="space-y-6 animate-in fade-in duration-200">
              
              {/* Filter / Selector */}
              <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="font-extrabold text-sm text-slate-800">Live Stage Stepper Tracking</h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">Select from your listed commissions to view direct workshop assembly line updates.</p>
                </div>

                <div className="flex gap-2">
                  <select
                    className="bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 rounded-xl px-3 py-2 focus:outline-none"
                    value={selectedOrderForTracking || ""}
                    onChange={(e) => setSelectedOrderForTracking(e.target.value || null)}
                  >
                    <option value="">-- Choose Order --</option>
                    {clientOrders.map((order) => (
                      <option key={order.id} value={order.id}>
                        {order.orderNumber} ({order.status})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Stepper Logic Container */}
              {selectedOrderForTracking ? (
                (() => {
                  const order = clientOrders.find(o => o.id === selectedOrderForTracking);
                  if (!order) return null;
                  const currentIdx = getStageIndex(order.status);
                  
                  return (
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                      
                      {/* Left: Garment summary details card */}
                      <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs space-y-4">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-black uppercase text-indigo-600 tracking-wider">Commission Details</span>
                          <span className="px-2 py-0.5 bg-slate-100 text-slate-600 text-[10px] font-mono rounded">
                            {order.id}
                          </span>
                        </div>

                        <div className="space-y-2">
                          <h4 className="text-base font-black text-slate-800">{order.orderNumber}</h4>
                          <span className="text-xs text-slate-500 block">Assigned Tailor Master: <strong className="text-slate-700">{getTailorName(order.assignedTailorId)}</strong></span>
                          <span className="text-xs text-slate-500 block">Est. Delivery Target: <strong className="text-indigo-600">{order.deliveryDate}</strong></span>
                          <span className="text-xs text-slate-500 block">Fitting Trial Target: <strong className="text-indigo-600">{order.trialDate}</strong></span>
                        </div>

                        <div className="pt-4 border-t border-slate-100">
                          <span className="text-[10px] font-bold text-slate-400 block uppercase mb-1.5">Aesthetic Specs</span>
                          <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-2 text-xs">
                            {order.notes ? (
                              <p className="text-slate-600 leading-relaxed italic">"{order.notes}"</p>
                            ) : (
                              <span className="text-slate-400">No custom styling specifications recorded.</span>
                            )}
                          </div>
                        </div>

                        {/* Pictures */}
                        <div className="grid grid-cols-2 gap-2 pt-2">
                          {order.fabricPhoto && (
                            <div className="space-y-1">
                              <span className="text-[9px] font-bold text-slate-400 block uppercase">Fabric swatch</span>
                              <img src={order.fabricPhoto} alt="fabric" className="w-full h-24 object-cover rounded-xl border border-slate-200" referrerPolicy="no-referrer" />
                            </div>
                          )}
                          {order.referencePhoto && (
                            <div className="space-y-1">
                              <span className="text-[9px] font-bold text-slate-400 block uppercase">Reference style</span>
                              <img src={order.referencePhoto} alt="reference" className="w-full h-24 object-cover rounded-xl border border-slate-200" referrerPolicy="no-referrer" />
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Right: Vertical Timeline Stepper */}
                      <div className="lg:col-span-2 bg-white border border-slate-200 rounded-3xl p-6 shadow-xs">
                        <span className="text-[10px] font-black text-indigo-650 uppercase tracking-widest block mb-4">Direct Workshop assembly line tracking</span>
                        
                        <div className="space-y-4 max-h-[550px] overflow-y-auto pr-2">
                          {PRODUCTION_STAGES_ORDER.map((stage, idx) => {
                            const isCompleted = idx < currentIdx;
                            const isCurrent = idx === currentIdx;
                            const isUpcoming = idx > currentIdx;

                            return (
                              <div key={stage} className="flex items-start gap-4 relative">
                                
                                {/* Vertical connection lines */}
                                {idx < PRODUCTION_STAGES_ORDER.length - 1 && (
                                  <div className={`absolute left-4.5 top-7 bottom-[-20px] w-0.5 z-0 ${
                                    idx < currentIdx ? "bg-emerald-500" : "bg-slate-200"
                                  }`}></div>
                                )}

                                {/* Dot status indicator */}
                                <div className="z-10 shrink-0">
                                  {isCompleted ? (
                                    <div className="w-9 h-9 rounded-full bg-emerald-50 border-2 border-emerald-500 flex items-center justify-center text-emerald-600">
                                      <Check className="w-4 h-4" />
                                    </div>
                                  ) : isCurrent ? (
                                    <div className="w-9 h-9 rounded-full bg-indigo-50 border-2 border-indigo-600 flex items-center justify-center text-indigo-600 ring-4 ring-indigo-100 animate-pulse">
                                      <div className="w-2.5 h-2.5 rounded-full bg-indigo-600"></div>
                                    </div>
                                  ) : (
                                    <div className="w-9 h-9 rounded-full bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-300">
                                      <span className="text-[10px] font-bold">{idx + 1}</span>
                                    </div>
                                  )}
                                </div>

                                {/* Detail blocks */}
                                <div className="pt-1 select-text">
                                  <span className={`text-xs font-extrabold block ${
                                    isCompleted ? "text-slate-650 font-semibold" : isCurrent ? "text-indigo-650 font-black" : "text-slate-400"
                                  }`}>
                                    {stage}
                                  </span>
                                  {isCurrent && (
                                    <span className="inline-block mt-1 px-2 py-0.5 bg-indigo-50 text-indigo-700 border border-indigo-150 text-[9px] font-black rounded uppercase animate-pulse">
                                      Garment is actively at this workstation now
                                    </span>
                                  )}
                                  {isCompleted && (
                                    <span className="text-[10px] text-slate-400 block mt-0.5">Stage cleared successfully by master tailoring workshop team.</span>
                                  )}
                                </div>

                              </div>
                            );
                          })}
                        </div>
                      </div>

                    </div>
                  );
                })()
              ) : (
                <div className="text-center py-16 bg-white border border-slate-200 rounded-3xl p-6 shadow-xs">
                  <Clock className="w-12 h-12 text-indigo-400 mx-auto mb-3" />
                  <span className="font-extrabold text-sm text-slate-800 block">No Commission Active for Stepper Tracking</span>
                  <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">Please pick one of your order references from the dropdown above to view direct stage-by-stage assembly tracking details.</p>
                </div>
              )}

            </div>
          )}


          {/* ==================== PASSPORT SUBTAB ==================== */}
          {activeSubTab === "passport" && (
            <div className="space-y-6 animate-in fade-in duration-200">
              
              {/* Header explanation */}
              <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="font-extrabold text-sm text-slate-800">Your Digital Measurement Passport ID</h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">Your official tailors keep these exact measurements locked inside database vault records. Read-Only.</p>
                </div>

                <div className="flex gap-1.5 overflow-x-auto shrink-0 pb-1">
                  {clientMeasurements.map((m) => (
                    <button
                      key={m.id}
                      onClick={() => setActiveMeasurementTemplate(m.template)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap capitalize cursor-pointer ${
                        activeMeasurementTemplate === m.template
                          ? "bg-indigo-600 text-white shadow"
                          : "bg-slate-100 hover:bg-slate-200 text-slate-600"
                      }`}
                    >
                      {m.template} specs
                    </button>
                  ))}
                </div>
              </div>

              {activeMeasurementTemplate ? (
                (() => {
                  const mRecord = clientMeasurements.find(m => m.template === activeMeasurementTemplate);
                  if (!mRecord) return null;

                  return (
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                      
                      {/* Central passport values display */}
                      <div className="lg:col-span-2 bg-white border border-slate-200 rounded-3xl p-6 shadow-xs">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-6">
                          <div>
                            <span className="text-[10px] font-black text-indigo-650 block uppercase tracking-wider">Spec Values</span>
                            <h4 className="font-black text-base text-slate-800 capitalize">{mRecord.template} Passport</h4>
                          </div>
                          <span className="text-[10px] text-slate-400 font-medium">Last synced: <strong>{mRecord.lastUpdated}</strong></span>
                        </div>

                        {/* Measurements Grid display */}
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                          {Object.entries(mRecord.values).map(([key, value]) => (
                            <div key={key} className="p-3 bg-slate-50 border border-slate-150 rounded-2xl">
                              <span className="text-[10px] font-bold text-slate-400 block uppercase truncate">{key}</span>
                              <span className="text-lg font-black text-indigo-650 block mt-1">{value} <span className="text-xs text-slate-400 font-medium font-sans">inches</span></span>
                            </div>
                          ))}
                        </div>

                        {mRecord.notes && (
                          <div className="mt-6 p-4 bg-amber-50/50 border border-amber-100 rounded-2xl text-xs text-amber-800">
                            <strong>Atelier Special Craftsman Notes:</strong>
                            <p className="mt-1 leading-relaxed italic">"{mRecord.notes}"</p>
                          </div>
                        )}
                      </div>

                      {/* Right: Version history records */}
                      <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs">
                        <div className="border-b border-slate-100 pb-3 mb-4 flex justify-between items-center">
                          <span className="font-extrabold text-xs text-slate-800 block">Version Changelogs</span>
                          <span className="px-2 py-0.5 bg-slate-50 text-slate-500 text-[9px] font-bold rounded">
                            {mRecord.history?.length || 0} Saved Fits
                          </span>
                        </div>

                        {mRecord.history && mRecord.history.length > 0 ? (
                          <div className="space-y-4 max-h-[380px] overflow-y-auto pr-1">
                            {mRecord.history.map((hist, hIdx) => (
                              <div key={hIdx} className="p-3 bg-slate-50 rounded-xl border border-slate-150 space-y-2">
                                <div className="flex items-center justify-between text-[10px]">
                                  <span className="font-bold text-slate-600">{hist.timestamp}</span>
                                  <span className="px-1.5 py-0.5 bg-slate-200 text-slate-500 font-medium rounded text-[8px]">
                                    by {hist.updatedBy}
                                  </span>
                                </div>
                                
                                <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[11px] pt-1">
                                  {Object.entries(hist.values).map(([hk, hv]) => (
                                    <div key={hk} className="flex justify-between border-b border-dashed border-slate-200 py-0.5">
                                      <span className="text-slate-400 truncate">{hk}</span>
                                      <span className="font-extrabold text-slate-700">{hv}"</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="text-center py-8 text-slate-400 text-xs">
                            No prior versions available. This is the master lock fitting passport.
                          </div>
                        )}
                      </div>

                    </div>
                  );
                })()
              ) : (
                <div className="text-center py-16 bg-white border border-slate-200 rounded-3xl shadow-xs p-6">
                  <Scissors className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                  <span className="font-extrabold text-sm text-slate-800 block">No Custom Fit Profile Registered</span>
                  <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto">Your boutique has not generated a digital measurement passport for your profile yet. Please contact your master tailor.</p>
                </div>
              )}

            </div>
          )}


          {/* ==================== BILLING SUBTAB ==================== */}
          {activeSubTab === "billing" && (
            <div className="space-y-6 animate-in fade-in duration-200">
              
              {/* Aggregate values */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
                  <span className="text-[10px] font-bold text-slate-400 block uppercase">Total Invoiced Commissions</span>
                  <span className="text-2xl font-black text-slate-800 block mt-1.5">₹{totalInvoiced.toLocaleString()}</span>
                </div>
                <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
                  <span className="text-[10px] font-bold text-indigo-500 block uppercase">Advance Settled</span>
                  <span className="text-2xl font-black text-indigo-650 block mt-1.5">₹{totalPaid.toLocaleString()}</span>
                </div>
                <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
                  <span className="text-[10px] font-bold text-rose-500 block uppercase">Outstanding Atelier Balance</span>
                  <span className="text-2xl font-black text-rose-700 block mt-1.5">₹{remainingDue.toLocaleString()}</span>
                </div>
              </div>

              {/* Invoices List table */}
              <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="font-extrabold text-sm text-slate-800">My Invoices Ledger</h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">Tax invoices compiled including GST breakdowns, ready for download receipt.</p>
                  </div>
                </div>

                {clientInvoices.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-slate-100 text-slate-400 font-bold">
                          <th className="py-3 px-2">Invoice #</th>
                          <th className="py-3 px-2">Date Issued</th>
                          <th className="py-3 px-2">Subtotal</th>
                          <th className="py-3 px-2">GST (18%)</th>
                          <th className="py-3 px-2">Total Tax Inclusive</th>
                          <th className="py-3 px-2">Settled</th>
                          <th className="py-3 px-2">Outstanding</th>
                          <th className="py-3 px-2 text-right">Receipt Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {clientInvoices.map((inv) => (
                          <tr key={inv.id} className="border-b border-slate-100 hover:bg-slate-50 transition">
                            <td className="py-3 px-2 font-bold text-slate-800">{inv.invoiceNumber}</td>
                            <td className="py-3 px-2 text-slate-500">{inv.date}</td>
                            <td className="py-3 px-2 text-slate-600">₹{inv.subtotal.toLocaleString()}</td>
                            <td className="py-3 px-2 text-slate-500">₹{inv.tax.toLocaleString()}</td>
                            <td className="py-3 px-2 font-extrabold text-slate-800">₹{inv.total.toLocaleString()}</td>
                            <td className="py-3 px-2 text-emerald-600 font-semibold">₹{(inv.total - inv.balance).toLocaleString()}</td>
                            <td className="py-3 px-2 text-rose-600 font-bold">
                              {inv.balance > 0 ? `₹${inv.balance.toLocaleString()}` : <span className="text-emerald-600 flex items-center gap-1"><Check className="w-3.5 h-3.5" /> Full Paid</span>}
                            </td>
                            <td className="py-3 px-2 text-right">
                              <div className="flex items-center justify-end gap-1.5 flex-wrap">
                                <button
                                  onClick={() => setSelectedInvoiceForModal(inv)}
                                  className="p-1.5 px-2.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-650 text-[10px] font-extrabold rounded-lg transition inline-flex items-center gap-1 cursor-pointer"
                                  title="View Invoice Details"
                                >
                                  <FileText className="w-3 h-3" /> View
                                </button>
                                
                                <button
                                  onClick={() => handleDownloadInvoice(inv)}
                                  className="p-1.5 px-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-extrabold rounded-lg transition inline-flex items-center gap-1 cursor-pointer"
                                  title="Download Invoice Text"
                                >
                                  <Download className="w-3 h-3" /> Download
                                </button>

                                {inv.balance > 0 && (
                                  <button
                                    onClick={() => handleSettlePayment(inv)}
                                    className="p-1.5 px-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[10px] font-extrabold rounded-lg transition inline-flex items-center gap-1 cursor-pointer animate-pulse"
                                    title="Settle Outstanding Balance"
                                  >
                                    <IndianRupee className="w-3 h-3" /> Pay Now
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-12 text-slate-400">
                    No invoicing details logged against your accounts.
                  </div>
                )}
              </div>

            </div>
          )}




        </div>

      </main>

      {/* DETAILED RECEIPT / INVOICE PREVIEW MODAL */}
      {selectedInvoiceForModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl border border-slate-200 w-full max-w-2xl shadow-2xl relative p-6 sm:p-8 select-text">
            
            {/* Close */}
            <button
              onClick={() => setSelectedInvoiceForModal(null)}
              className="absolute top-4 right-4 p-1.5 rounded-xl text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition"
              title="Close receipt View"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Receipt layout */}
            <div id="invoice-print-spool" className="space-y-6">
              
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-100 pb-5">
                <div>
                  <h3 className="font-black text-lg text-slate-800 tracking-tight flex items-center gap-1.5">
                    <Scissors className="w-5 h-5 text-indigo-650" /> Royal Heritage Tailors
                  </h3>
                  <span className="text-[11px] text-slate-400 block mt-0.5">Connaught Place, New Delhi - 110001</span>
                  <span className="text-[11px] text-slate-400 block">GSTIN: 07AAAAT1234F1Z1</span>
                </div>
                <div className="sm:text-right">
                  <span className="px-2.5 py-1 bg-indigo-50 text-indigo-700 border border-indigo-100 text-[10px] font-black rounded uppercase tracking-wider">
                    TAX INVOICE RECORD
                  </span>
                  <span className="text-sm font-extrabold text-slate-700 block mt-2">{selectedInvoiceForModal.invoiceNumber}</span>
                  <span className="text-[10px] text-slate-400 block mt-0.5">Date Issued: {selectedInvoiceForModal.date}</span>
                </div>
              </div>

              {/* Bill To & Order references */}
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Billed To Patron</span>
                  <span className="font-bold text-slate-800 block mt-1">{customer.name}</span>
                  <span className="text-slate-500 block mt-0.5">{customer.phone}</span>
                  <span className="text-slate-400 block mt-0.5 truncate max-w-xs">{customer.address}</span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Atelier Details</span>
                  <span className="font-semibold text-slate-700 block mt-1">Payment Method: UPI / Card</span>
                  <span className="text-slate-500 block mt-0.5">Invoice Status: <strong className={selectedInvoiceForModal.balance === 0 ? "text-emerald-600" : "text-amber-600"}>{selectedInvoiceForModal.balance === 0 ? "FULLY PAID" : "PARTIAL OUTSTANDING"}</strong></span>
                  <span className="text-slate-400 block mt-0.5">Order Ref: {selectedInvoiceForModal.orderId}</span>
                </div>
              </div>

              {/* Items Table */}
              <div className="border border-slate-100 rounded-2xl overflow-hidden mt-4">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-slate-500 font-bold border-b border-slate-100">
                      <th className="py-2.5 px-3">Description of Bespoke Garment Commissions</th>
                      <th className="py-2.5 px-3 text-right">Qty</th>
                      <th className="py-2.5 px-3 text-right">Taxable Subtotal</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-slate-100">
                      <td className="py-3 px-3">
                        <span className="font-bold text-slate-800">Premium Bespoke Commission Fabric & Stitching</span>
                        <span className="text-[10px] text-slate-400 block mt-0.5">Made to exact Passport sizes using {customer.favoriteFabric || "Egyptian Cotton"}</span>
                      </td>
                      <td className="py-3 px-3 text-right text-slate-600 font-medium">1</td>
                      <td className="py-3 px-3 text-right text-slate-700 font-bold">₹{selectedInvoiceForModal.subtotal.toLocaleString()}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Totals Box */}
              <div className="flex justify-end pt-2">
                <div className="w-64 space-y-1.5 text-xs">
                  <div className="flex justify-between text-slate-500">
                    <span>Taxable Subtotal (Base)</span>
                    <span>₹{selectedInvoiceForModal.subtotal.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-slate-500">
                    <span>CGST + SGST (18%)</span>
                    <span>₹{selectedInvoiceForModal.tax.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between font-extrabold text-slate-800 border-t border-slate-100 pt-2 text-sm">
                    <span>Total Tax Inclusive</span>
                    <span>₹{selectedInvoiceForModal.total.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between font-semibold text-emerald-600">
                    <span>Paid to Date (Advance)</span>
                    <span>₹{(selectedInvoiceForModal.total - selectedInvoiceForModal.balance).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between font-bold text-rose-600 border-t border-dashed border-slate-200 pt-2">
                    <span>Outstanding Balance Due</span>
                    <span>₹{selectedInvoiceForModal.balance.toLocaleString()}</span>
                  </div>
                </div>
              </div>

               {/* Payment Section (Shows if balance > 0) */}
              {selectedInvoiceForModal.balance > 0 && (
                <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 mt-6 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-slate-800 flex items-center gap-1.5">
                      <IndianRupee className="w-4 h-4 text-indigo-600" /> Settle Balance Payment Option
                    </span>
                    <span className="text-[10px] bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded border border-amber-200 animate-pulse">
                      Simulated Checkout
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Settle your outstanding balance of <strong className="text-slate-800">₹{selectedInvoiceForModal.balance.toLocaleString()}</strong> instantly using any of our digital options.
                  </p>
                  
                  {/* Payment method selector */}
                  <div className="grid grid-cols-3 gap-2 pt-1">
                    {[
                      { id: "upi", label: "Instant UPI" },
                      { id: "card", label: "Credit/Debit Card" },
                      { id: "netbanking", label: "Net Banking" }
                    ].map((method) => (
                      <button
                        key={method.id}
                        type="button"
                        onClick={() => setSelectedPaymentMethod(method.id as any)}
                        className={`py-2 text-[10px] font-bold rounded-lg border transition cursor-pointer text-center ${
                          selectedPaymentMethod === method.id
                            ? "bg-indigo-600 text-white border-indigo-650 shadow-xs"
                            : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                        }`}
                      >
                        {method.label}
                      </button>
                    ))}
                  </div>

                  <div className="pt-2 flex items-center justify-between gap-3 flex-wrap">
                    <div className="text-[10px] text-slate-400">
                      Safe & Secure Simulated Gateway
                    </div>
                    <button
                      onClick={() => handleSettlePayment(selectedInvoiceForModal)}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[11px] font-bold transition flex items-center gap-1 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" /> Pay ₹{selectedInvoiceForModal.balance.toLocaleString()} Now
                    </button>
                  </div>
                </div>
              )}

              {/* Footer Stamp */}
              <div className="border-t border-slate-100 pt-5 text-center text-[10px] text-slate-400 space-y-1">
                <span>Thank you for your valued patronage at Royal Heritage Tailors.</span>
                <span className="block font-medium">Subject to New Delhi jurisdiction. This is a computer generated document. No signature is required.</span>
              </div>

            </div>

            {/* Action buttons inside modal */}
            <div className="mt-8 flex justify-end gap-3 border-t border-slate-100 pt-4">
              <button
                onClick={() => handleDownloadInvoice(selectedInvoiceForModal)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition flex items-center gap-1 cursor-pointer"
              >
                <Download className="w-4 h-4" /> Download Text Invoice
              </button>
              
              <button
                onClick={() => setSelectedInvoiceForModal(null)}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-750 text-white rounded-xl text-xs font-bold transition cursor-pointer"
              >
                Close Receipt
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
