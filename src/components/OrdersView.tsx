/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from "react";
import { 
  Plus, 
  Search, 
  SlidersHorizontal, 
  Sliders, 
  Trash, 
  Edit3, 
  CheckCircle, 
  Clock, 
  AlertTriangle, 
  QrCode, 
  User, 
  Scissors, 
  Image as ImageIcon, 
  FileText, 
  Layers, 
  ArrowRight,
  Sparkles,
  X,
  ChevronRight,
  Undo2
} from "lucide-react";
import { AppDatabase } from "../data";
import { Order, ProductionStage, OrderPriority, PaymentStatus, Customer, Employee } from "../types";
import { formatCurrency } from "./DashboardView";

interface OrdersViewProps {
  db: AppDatabase;
  onUpdateDb: (updater: (db: AppDatabase) => void) => void;
  onSetToast: (toast: { message: string; type: "success" | "error" }) => void;
  onOpenScanner?: () => void;
}

export default function OrdersView({ db, onUpdateDb, onSetToast, onOpenScanner }: OrdersViewProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [kanbanMode, setKanbanMode] = useState(true);

  // Modals state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  // Form states
  const [formData, setFormData] = useState({
    customerId: "",
    assignedTailorId: "",
    priority: OrderPriority.MEDIUM,
    trialDate: "",
    deliveryDate: "",
    totalAmount: "",
    advancePaid: "",
    notes: "",
    referencePhoto: "",
    fabricPhoto: ""
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, field: "referencePhoto" | "fabricPhoto") => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({
          ...prev,
          [field]: reader.result as string
        }));
        onSetToast({ message: `${field === "referencePhoto" ? "Design Reference" : "Fabric"} photo uploaded successfully!`, type: "success" });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent, field: "referencePhoto" | "fabricPhoto") => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({
          ...prev,
          [field]: reader.result as string
        }));
        onSetToast({ message: `${field === "referencePhoto" ? "Design Reference" : "Fabric"} photo uploaded via Drag & Drop!`, type: "success" });
      };
      reader.readAsDataURL(file);
    }
  };

  // Memoized filters
  const filteredOrders = useMemo(() => {
    return db.orders.filter((o) => {
      const customer = db.customers.find((c) => c.id === o.customerId);
      const matchesSearch = 
        o.orderNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        customer?.name.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesPriority = priorityFilter === "All" || o.priority === priorityFilter;
      return matchesSearch && matchesPriority;
    });
  }, [db.orders, searchQuery, priorityFilter]);

  // Kanban Columns configuration
  const columns = [
    { title: "Incoming", stages: [ProductionStage.ORDER_CREATED, ProductionStage.FABRIC_PENDING, ProductionStage.FABRIC_RECEIVED] },
    { title: "Pattern / Cut", stages: [ProductionStage.MEASUREMENT_CONFIRMED, ProductionStage.PATTERN_MAKING, ProductionStage.FABRIC_CUT] },
    { title: "Embroidery & Stitching", stages: [ProductionStage.EMBROIDERY, ProductionStage.STITCHING] },
    { title: "Trial Session", stages: [ProductionStage.TRIAL, ProductionStage.ALTERATION] },
    { title: "Ready for Pickup", stages: [ProductionStage.IRONING, ProductionStage.QUALITY_CHECK, ProductionStage.PACKED, ProductionStage.READY] },
    { title: "Delivered", stages: [ProductionStage.DELIVERED] }
  ];

  // Action: Single-click status progress transitions
  const handleProgressStage = (orderId: string, nextStage: ProductionStage) => {
    onUpdateDb((draft) => {
      const idx = draft.orders.findIndex((o) => o.id === orderId);
      if (idx !== -1) {
        const order = draft.orders[idx];
        
        // Push to Undo stack
        order.undoStack = [...(order.undoStack || []), order.status];
        
        // Update stage
        order.status = nextStage;
        
        // Append to logs
        order.timeline.push({
          stage: nextStage,
          timestamp: new Date().toISOString().split("T")[0],
          updatedBy: "Front Desk Admin",
          note: `Advanced stage to "${nextStage}"`
        });

        // Trigger automated in-app status notification
        const customer = draft.customers.find((c) => c.id === order.customerId);
        draft.notifications.unshift({
          id: `n_${Date.now()}`,
          title: `Stage Update: Order ${order.orderNumber}`,
          description: `Order ${order.orderNumber} for ${customer?.name || "Client"} advanced to: ${nextStage}`,
          timestamp: new Date().toISOString().split("T")[0],
          read: false,
          category: "status",
          orderId: order.id,
          emailTemplate: {
            subject: `Garment Update: ${nextStage}`,
            body: `Dear ${customer?.name},\n\nWe are pleased to inform you that your order ${order.orderNumber} is now in the "${nextStage}" phase.`
          },
          whatsappTemplate: {
            body: `Hi ${customer?.name}! 👋 Your order *${order.orderNumber}* is now: *${nextStage}*.`
          }
        });
      }
    });
    onSetToast({ message: `Order updated successfully to stage: ${nextStage}`, type: "success" });
  };

  // Action: Revert Stage (Undo capability)
  const handleUndoStage = (orderId: string) => {
    onUpdateDb((draft) => {
      const idx = draft.orders.findIndex((o) => o.id === orderId);
      if (idx !== -1) {
        const order = draft.orders[idx];
        if (order.undoStack && order.undoStack.length > 0) {
          const prevStage = order.undoStack.pop() as ProductionStage;
          order.status = prevStage;
          order.timeline.push({
            stage: prevStage,
            timestamp: new Date().toISOString().split("T")[0],
            updatedBy: "Front Desk Admin",
            note: `Reverted back to previous stage: "${prevStage}"`
          });
        }
      }
    });
    onSetToast({ message: "Stage changes reverted successfully (Undo)", type: "success" });
  };

  // Form handlers
  const handleOpenCreate = () => {
    const today = new Date().toISOString().split("T")[0];
    const defaultTrial = new Date();
    defaultTrial.setDate(defaultTrial.getDate() + 7);
    const defaultDelivery = new Date();
    defaultDelivery.setDate(defaultDelivery.getDate() + 14);

    setFormData({
      customerId: db.customers[0]?.id || "",
      assignedTailorId: db.employees[0]?.id || "",
      priority: OrderPriority.MEDIUM,
      trialDate: defaultTrial.toISOString().split("T")[0],
      deliveryDate: defaultDelivery.toISOString().split("T")[0],
      totalAmount: "12500",
      advancePaid: "5000",
      notes: "Using gold zari threading. Standard double margin for trials.",
      referencePhoto: "https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&q=80&w=300",
      fabricPhoto: "https://images.unsplash.com/photo-1593030103066-0093718efeb9?auto=format&fit=crop&q=80&w=300"
    });
    setFormErrors({});
    setIsCreateOpen(true);
  };

  const validateForm = () => {
    const errors: Record<string, string> = {};
    if (!formData.customerId) errors.customerId = "Customer is required";
    if (!formData.assignedTailorId) errors.assignedTailorId = "Tailor assignment is required";
    if (!formData.trialDate) errors.trialDate = "Trial date is required";
    if (!formData.deliveryDate) errors.deliveryDate = "Delivery date is required";
    if (!formData.totalAmount || isNaN(Number(formData.totalAmount))) errors.totalAmount = "Valid total amount is required";
    if (!formData.advancePaid || isNaN(Number(formData.advancePaid))) errors.advancePaid = "Valid advance paid is required";
    
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSaveCreate = () => {
    if (!validateForm()) return;

    const tot = parseFloat(formData.totalAmount);
    const adv = parseFloat(formData.advancePaid);
    let payStat = PaymentStatus.UNPAID;
    if (adv >= tot) payStat = PaymentStatus.PAID;
    else if (adv > 0) payStat = PaymentStatus.PARTIAL;

    const nextId = `o_${Date.now()}`;
    const nextOrderNum = `TOS-${2300 - db.orders.length}`;

    const newOrder: Order = {
      id: nextId,
      customerId: formData.customerId,
      orderNumber: nextOrderNum,
      priority: formData.priority,
      status: ProductionStage.ORDER_CREATED,
      trialDate: formData.trialDate,
      deliveryDate: formData.deliveryDate,
      assignedTailorId: formData.assignedTailorId,
      notes: formData.notes,
      totalAmount: tot,
      advancePaid: adv,
      paymentStatus: payStat,
      qrCode: `QR-ORD-${nextId}-${nextOrderNum}`,
      timeline: [
        { stage: ProductionStage.ORDER_CREATED, timestamp: new Date().toISOString().split("T")[0], updatedBy: "Front Desk Admin" }
      ],
      undoStack: []
    };

    if (formData.referencePhoto) newOrder.referencePhoto = formData.referencePhoto;
    if (formData.fabricPhoto) newOrder.fabricPhoto = formData.fabricPhoto;

    onUpdateDb((draft) => {
      draft.orders.unshift(newOrder);

      // Create linked payment log
      if (adv > 0) {
        draft.payments.unshift({
          id: `p_adv_${Date.now()}`,
          orderId: nextId,
          customerId: formData.customerId,
          amount: adv,
          type: "Advance",
          method: "UPI",
          date: new Date().toISOString().split("T")[0],
          invoiceNumber: `INV-${3000 + draft.payments.length}`
        });
      }

      // Create linked invoice log
      draft.invoices.unshift({
        id: `inv_${Date.now()}`,
        invoiceNumber: `INV-${3000 + draft.invoices.length}`,
        date: new Date().toISOString().split("T")[0],
        dueDate: formData.deliveryDate,
        orderId: nextId,
        customerId: formData.customerId,
        subtotal: Math.floor(tot / 1.18),
        tax: tot - Math.floor(tot / 1.18),
        total: tot,
        paid: adv,
        balance: tot - adv,
        status: payStat === PaymentStatus.PAID ? "Paid" : payStat === PaymentStatus.PARTIAL ? "Partial" : "Unpaid"
      });
    });

    setIsCreateOpen(false);
    onSetToast({ message: `Order ${nextOrderNum} created and synchronized successfully!`, type: "success" });
  };

  const handleOpenDetails = (order: Order) => {
    setSelectedOrder(order);
    setIsDetailsOpen(true);
  };

  return (
    <div className="space-y-6" id="orders-view-container">
      
      {/* Upper header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-5">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Bespoke Orders & Kanban Board</h1>
          <p className="text-xs text-slate-500 mt-1">Manage tailor queues, track garment pipelines, and dispatch QR labels.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          {/* View switcher */}
          <button 
            id="orders-toggle-kanban"
            onClick={() => setKanbanMode(!kanbanMode)}
            className="px-3.5 py-2 bg-white border border-slate-200 text-slate-700 text-xs font-semibold rounded-xl hover:bg-slate-50 transition"
          >
            {kanbanMode ? "Show Standard List" : "Show Kanban Board"}
          </button>
          <button 
            id="orders-create-btn"
            onClick={handleOpenCreate}
            className="px-4 py-2 text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl transition flex items-center space-x-1 shadow-md shadow-indigo-600/10"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Order</span>
          </button>
        </div>
      </div>

      {/* Registers Filter Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search order ID, client name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none transition"
          />
        </div>

        <div className="flex items-center space-x-2 shrink-0 w-full sm:w-auto justify-end">
          <span className="text-[11px] text-slate-400 font-semibold uppercase tracking-wider">Priority:</span>
          {["All", "High", "Medium", "Low"].map((p) => (
            <button
              key={p}
              onClick={() => setPriorityFilter(p)}
              className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide border transition ${
                priorityFilter === p 
                  ? "bg-slate-900 border-slate-900 text-white" 
                  : "bg-white border-slate-200 text-slate-500 hover:bg-slate-50"
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* KANBAN BOARD VIEW */}
      {kanbanMode ? (
        <div className="flex gap-4 overflow-x-auto pb-4 items-start select-none h-[calc(100vh-250px)]">
          {columns.map((col, colIdx) => {
            const colOrders = filteredOrders.filter((o) => col.stages.includes(o.status));
            return (
              <div key={colIdx} className="w-72 bg-slate-50 border border-slate-200/80 rounded-2xl flex flex-col max-h-full shrink-0">
                <div className="p-3 border-b border-slate-200/60 flex justify-between items-center bg-slate-100/50 rounded-t-2xl">
                  <span className="font-bold text-xs text-slate-800 uppercase tracking-wide">{col.title}</span>
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 text-slate-600 font-mono">
                    {colOrders.length}
                  </span>
                </div>

                <div className="p-3 space-y-3 overflow-y-auto flex-1">
                  {colOrders.length > 0 ? (
                    colOrders.map((order) => {
                      const customer = db.customers.find((c) => c.id === order.customerId);
                      const tailor = db.employees.find((e) => e.id === order.assignedTailorId);
                      const isOverdue = new Date(order.deliveryDate) < new Date() && order.status !== ProductionStage.DELIVERED;
                      
                      // Identify next stages
                      const currentIdx = col.stages.indexOf(order.status);
                      const nextStage = order.status === ProductionStage.DELIVERED ? null : 
                        order.status === ProductionStage.READY ? ProductionStage.DELIVERED : 
                        order.status === ProductionStage.STITCHING ? ProductionStage.TRIAL : 
                        order.status === ProductionStage.TRIAL ? ProductionStage.READY : 
                        order.status === ProductionStage.ORDER_CREATED ? ProductionStage.FABRIC_RECEIVED : 
                        order.status === ProductionStage.FABRIC_RECEIVED ? ProductionStage.MEASUREMENT_CONFIRMED :
                        order.status === ProductionStage.MEASUREMENT_CONFIRMED ? ProductionStage.PATTERN_MAKING :
                        order.status === ProductionStage.PATTERN_MAKING ? ProductionStage.FABRIC_CUT :
                        order.status === ProductionStage.FABRIC_CUT ? ProductionStage.STITCHING : ProductionStage.READY;

                      return (
                        <div 
                          key={order.id} 
                          className="p-3.5 bg-white border border-slate-200 rounded-xl hover:shadow-md transition space-y-3 cursor-pointer relative"
                          onClick={() => handleOpenDetails(order)}
                        >
                          {/* Top order line */}
                          <div className="flex justify-between items-center text-[10px]">
                            <span className="font-mono font-extrabold text-indigo-600 block">{order.orderNumber}</span>
                            <span className={`px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                              order.priority === "High" ? "bg-rose-50 text-rose-600 border border-rose-100 animate-pulse" : "bg-slate-100 text-slate-500"
                            }`}>
                              {order.priority}
                            </span>
                          </div>

                          <div>
                            <span className="font-bold text-slate-800 text-xs block">{customer?.name || "Bespoke Client"}</span>
                            <span className="text-[10px] text-slate-400 block mt-0.5">Assigned to: <strong>{tailor?.name.split(" ")[1] || "Master"}</strong></span>
                          </div>

                          {/* Quick single-click status workflow button */}
                          {nextStage && (
                            <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-1.5" onClick={(e) => e.stopPropagation()}>
                              <button 
                                id={`quick-adv-btn-${order.id}`}
                                onClick={() => handleProgressStage(order.id, nextStage)}
                                className="flex-1 py-1 px-2.5 bg-indigo-50 hover:bg-indigo-600 text-indigo-600 hover:text-white text-[10px] font-bold rounded-lg transition text-center truncate"
                              >
                                {order.status === ProductionStage.STITCHING ? "Complete Stitching" : 
                                 order.status === ProductionStage.TRIAL ? "Complete Trial" : 
                                 order.status === ProductionStage.READY ? "Mark Delivered" : `Advance to ${nextStage.split(" ")[0]}`}
                              </button>
                              
                              {order.undoStack && order.undoStack.length > 0 && (
                                <button
                                  id={`quick-undo-btn-${order.id}`}
                                  onClick={() => handleUndoStage(order.id)}
                                  className="p-1.5 rounded-lg bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-500 hover:text-slate-900 transition"
                                  title="Revert previous stage (Undo)"
                                >
                                  <Undo2 className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          )}

                          {/* Card foot */}
                          <div className="pt-2 border-t border-slate-100 flex justify-between items-center text-[10px]">
                            <span className={`flex items-center gap-1 ${isOverdue ? "text-rose-500 font-bold" : "text-slate-400"}`}>
                              <Clock className="w-3.5 h-3.5" />
                              <span>{order.deliveryDate}</span>
                            </span>
                            <span className="font-bold text-slate-700">{formatCurrency(order.totalAmount)}</span>
                          </div>

                        </div>
                      );
                    })
                  ) : (
                    <div className="py-12 text-center text-[10px] text-slate-400">No active items in these stages.</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* STANDARD REGISTER LIST VIEW */
        <div className="bg-white border border-slate-200/85 rounded-2xl overflow-hidden shadow-sm">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-400 font-bold uppercase tracking-wider border-b border-slate-100">
              <tr>
                <th className="px-5 py-3">Order Number</th>
                <th className="px-5 py-3">Client</th>
                <th className="px-5 py-3">Stage</th>
                <th className="px-5 py-3">Workload Tailor</th>
                <th className="px-5 py-3">Trial Target</th>
                <th className="px-5 py-3">Amount</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-150 text-slate-700">
              {filteredOrders.map((o) => {
                const customer = db.customers.find((c) => c.id === o.customerId);
                const tailor = db.employees.find((e) => e.id === o.assignedTailorId);
                return (
                  <tr key={o.id} className="hover:bg-slate-50/50 transition">
                    <td className="px-5 py-3 font-mono font-bold text-indigo-600">{o.orderNumber}</td>
                    <td className="px-5 py-3 font-semibold text-slate-900">{customer?.name}</td>
                    <td className="px-5 py-3">
                      <span className="px-2 py-0.5 bg-indigo-50 border border-indigo-100 text-indigo-700 rounded-full font-bold uppercase tracking-wider text-[9px]">
                        {o.status}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-slate-500">{tailor?.name}</td>
                    <td className="px-5 py-3 text-slate-500">{o.trialDate}</td>
                    <td className="px-5 py-3 font-bold text-slate-900">{formatCurrency(o.totalAmount)}</td>
                    <td className="px-5 py-3 text-right">
                      <button 
                        id={`list-view-details-${o.id}`}
                        onClick={() => handleOpenDetails(o)}
                        className="px-3 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-lg font-semibold transition"
                      >
                        Inspect Details
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* CREATE NEW ORDER MODAL DIALOG */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 border border-slate-150 shadow-2xl relative">
            <button 
              id="close-order-create"
              onClick={() => setIsCreateOpen(false)} 
              className="absolute top-4 right-4 p-1 rounded-lg text-slate-400 hover:text-slate-600 transition"
            >
              <X className="w-4.5 h-4.5" />
            </button>
            <h3 className="font-bold text-base text-slate-900 border-b border-slate-100 pb-3 mb-4 flex items-center gap-2">
              <FileText className="w-5 h-5 text-indigo-600" />
              <span>Create Bespoke Order</span>
            </h3>

            <div className="space-y-4 max-h-[calc(100vh-220px)] overflow-y-auto pr-1">
              
              {/* Customer Selector */}
              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Select Client *</label>
                <select
                  value={formData.customerId}
                  onChange={(e) => setFormData({...formData, customerId: e.target.value})}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs bg-white text-slate-800 font-medium"
                >
                  <option value="">-- Choose Client --</option>
                  {db.customers.map((c) => (
                    <option key={c.id} value={c.id}>{c.name} ({c.phone})</option>
                  ))}
                </select>
                {formErrors.customerId && <span className="text-[10px] text-rose-500 block mt-1">{formErrors.customerId}</span>}
              </div>

              {/* Tailor Selector */}
              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Assign Master Seamstress / Tailor *</label>
                <select
                  value={formData.assignedTailorId}
                  onChange={(e) => setFormData({...formData, assignedTailorId: e.target.value})}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs bg-white text-slate-800 font-medium"
                >
                  <option value="">-- Assign Seamstress --</option>
                  {db.employees.map((e) => (
                    <option key={e.id} value={e.id}>{e.name} ({e.role})</option>
                  ))}
                </select>
                {formErrors.assignedTailorId && <span className="text-[10px] text-rose-500 block mt-1">{formErrors.assignedTailorId}</span>}
              </div>

              {/* Dates */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Trial/Fitting Appointment *</label>
                  <input
                    type="date"
                    value={formData.trialDate}
                    onChange={(e) => setFormData({...formData, trialDate: e.target.value})}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs"
                  />
                  {formErrors.trialDate && <span className="text-[10px] text-rose-500 block mt-1">{formErrors.trialDate}</span>}
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Target Delivery Deadline *</label>
                  <input
                    type="date"
                    value={formData.deliveryDate}
                    onChange={(e) => setFormData({...formData, deliveryDate: e.target.value})}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs"
                  />
                  {formErrors.deliveryDate && <span className="text-[10px] text-rose-500 block mt-1">{formErrors.deliveryDate}</span>}
                </div>
              </div>

              {/* Pricing & Advance */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Total Pricing Amount (₹ INR) *</label>
                  <input
                    type="text"
                    placeholder="e.g. 15000"
                    value={formData.totalAmount}
                    onChange={(e) => setFormData({...formData, totalAmount: e.target.value})}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs"
                  />
                  {formErrors.totalAmount && <span className="text-[10px] text-rose-500 block mt-1">{formErrors.totalAmount}</span>}
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Advance Deposited (₹ INR) *</label>
                  <input
                    type="text"
                    placeholder="e.g. 5000"
                    value={formData.advancePaid}
                    onChange={(e) => setFormData({...formData, advancePaid: e.target.value})}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs"
                  />
                  {formErrors.advancePaid && <span className="text-[10px] text-rose-500 block mt-1">{formErrors.advancePaid}</span>}
                </div>
              </div>

              {/* Upload reference photo as requested: "also in new order page i want to also add the reference pictue to upload in that" */}
              <div className="border border-slate-100 p-3.5 rounded-2xl bg-slate-50/50">
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">Design Reference Photo *</label>
                
                {/* Drag and Drop Container */}
                <div 
                  onDragOver={handleDragOver}
                  onDrop={(e) => handleDrop(e, "referencePhoto")}
                  className="border-2 border-dashed border-slate-200 hover:border-blue-400 bg-white rounded-xl p-4 text-center cursor-pointer transition flex flex-col items-center justify-center gap-1.5 group"
                  onClick={() => document.getElementById("ref-file-input")?.click()}
                >
                  <input 
                    type="file" 
                    id="ref-file-input" 
                    accept="image/*" 
                    className="hidden" 
                    onChange={(e) => handleFileChange(e, "referencePhoto")}
                  />
                  {formData.referencePhoto ? (
                    <div className="relative w-full max-h-36 overflow-hidden rounded-lg">
                      <img 
                        src={formData.referencePhoto} 
                        alt="Design Preview" 
                        className="w-full h-auto max-h-36 object-contain mx-auto rounded-lg"
                      />
                      <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white text-[11px] font-semibold">
                        Change Photo
                      </div>
                    </div>
                  ) : (
                    <>
                      <ImageIcon className="w-6 h-6 text-slate-400 group-hover:text-blue-500 transition-colors" />
                      <div>
                        <span className="text-xs font-semibold text-slate-700 block">Drag & Drop or click to upload</span>
                        <span className="text-[10px] text-slate-400 block mt-0.5">Supports PNG, JPG, WEBP</span>
                      </div>
                    </>
                  )}
                </div>

                <div className="mt-3 flex gap-2 items-center">
                  <span className="text-[10px] text-slate-400 font-bold uppercase">Or URL:</span>
                  <input
                    type="text"
                    placeholder="Provide image link..."
                    value={formData.referencePhoto}
                    onChange={(e) => setFormData({...formData, referencePhoto: e.target.value})}
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* Fabric Attachment Selector */}
              <div className="border border-slate-100 p-3.5 rounded-2xl bg-slate-50/50">
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">Fabric Sample Attachment</label>
                
                {/* Drag and Drop Container */}
                <div 
                  onDragOver={handleDragOver}
                  onDrop={(e) => handleDrop(e, "fabricPhoto")}
                  className="border-2 border-dashed border-slate-200 hover:border-blue-400 bg-white rounded-xl p-4 text-center cursor-pointer transition flex flex-col items-center justify-center gap-1.5 group"
                  onClick={() => document.getElementById("fabric-file-input")?.click()}
                >
                  <input 
                    type="file" 
                    id="fabric-file-input" 
                    accept="image/*" 
                    className="hidden" 
                    onChange={(e) => handleFileChange(e, "fabricPhoto")}
                  />
                  {formData.fabricPhoto ? (
                    <div className="relative w-full max-h-36 overflow-hidden rounded-lg">
                      <img 
                        src={formData.fabricPhoto} 
                        alt="Fabric Preview" 
                        className="w-full h-auto max-h-36 object-contain mx-auto rounded-lg"
                      />
                      <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white text-[11px] font-semibold">
                        Change Fabric Photo
                      </div>
                    </div>
                  ) : (
                    <>
                      <Layers className="w-6 h-6 text-slate-400 group-hover:text-blue-500 transition-colors" />
                      <div>
                        <span className="text-xs font-semibold text-slate-700 block">Drag & Drop or click to upload fabric cloth</span>
                        <span className="text-[10px] text-slate-400 block mt-0.5">Supports PNG, JPG, WEBP</span>
                      </div>
                    </>
                  )}
                </div>

                <div className="mt-3 flex gap-2 items-center">
                  <span className="text-[10px] text-slate-400 font-bold uppercase">Or URL:</span>
                  <input
                    type="text"
                    placeholder="Provide cloth image link..."
                    value={formData.fabricPhoto}
                    onChange={(e) => setFormData({...formData, fabricPhoto: e.target.value})}
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* Priority */}
              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">Order Priority Queue</label>
                <div className="flex gap-2">
                  {[OrderPriority.LOW, OrderPriority.MEDIUM, OrderPriority.HIGH].map((p) => (
                    <button
                      key={p}
                      type="button"
                      id={`priority-opt-${p}`}
                      onClick={() => setFormData({...formData, priority: p})}
                      className={`flex-1 py-2 rounded-xl text-xs font-bold border transition ${
                        formData.priority === p 
                          ? "bg-slate-900 border-slate-900 text-white" 
                          : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Fit adjustments & remarks</label>
                <textarea
                  rows={2}
                  value={formData.notes}
                  onChange={(e) => setFormData({...formData, notes: e.target.value})}
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none transition resize-none"
                />
              </div>

            </div>

            <div className="flex justify-end gap-2.5 mt-5 border-t border-slate-100 pt-4">
              <button 
                id="cancel-order-btn"
                onClick={() => setIsCreateOpen(false)} 
                className="px-4 py-2 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-xl text-xs font-semibold transition"
              >
                Cancel
              </button>
              <button 
                id="confirm-order-btn"
                onClick={handleSaveCreate} 
                className="px-4.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition shadow-md shadow-indigo-600/15"
              >
                Submit Bespoke Order
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DETAIL DRAWER / INSPECTION MODAL */}
      {isDetailsOpen && selectedOrder && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 border border-slate-150 shadow-2xl relative">
            <button 
              id="close-details-drawer"
              onClick={() => setIsDetailsOpen(false)} 
              className="absolute top-4 right-4 p-1 rounded-lg text-slate-400 hover:text-slate-600 transition"
            >
              <X className="w-4.5 h-4.5" />
            </button>
            <div className="flex justify-between items-center border-b border-slate-100 pb-3 mb-4">
              <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
                <QrCode className="w-5 h-5 text-indigo-600" />
                <span>Bespoke Order Inspection ({selectedOrder.orderNumber})</span>
              </h3>
            </div>

            <div className="space-y-4 max-h-[calc(100vh-200px)] overflow-y-auto pr-1 text-xs">
              
              {/* QR and top section */}
              <div className="flex flex-col sm:flex-row gap-4 items-center sm:items-start p-4 bg-slate-50 border border-slate-150 rounded-2xl">
                {/* QR Generation simulation */}
                <div className="w-28 h-28 bg-white border border-slate-200 p-2 rounded-xl flex flex-col items-center justify-center shadow-inner shrink-0 relative">
                  <QrCode className="w-16 h-16 text-slate-900" />
                  <span className="text-[8px] font-mono font-extrabold text-slate-400 mt-2">SCAN WORKFLOW</span>
                </div>
                
                <div className="space-y-1 text-center sm:text-left flex-1">
                  <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Bespoke Identifier</span>
                  <h4 className="text-sm font-bold text-slate-900">{db.customers.find(c => c.id === selectedOrder.customerId)?.name || "Client"}</h4>
                  <p className="text-slate-500">Expected Delivery: <strong>{selectedOrder.deliveryDate}</strong></p>
                  <p className="text-slate-500">Workflow Stage: <strong className="text-indigo-600">{selectedOrder.status}</strong></p>
                  <div className="pt-2">
                    <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-600 font-bold border border-emerald-100 text-[10px] uppercase">
                      Payment: {selectedOrder.paymentStatus}
                    </span>
                  </div>
                </div>
              </div>

              {/* Attachments preview */}
              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Reference Style Sketch</span>
                  {selectedOrder.referencePhoto ? (
                    <img 
                      src={selectedOrder.referencePhoto} 
                      alt="Style Ref" 
                      className="w-full h-24 object-cover rounded-xl border border-slate-200"
                    />
                  ) : (
                    <div className="w-full h-24 bg-slate-50 rounded-xl border border-dashed border-slate-200 flex items-center justify-center text-slate-400">
                      No Sketch Linked
                    </div>
                  )}
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Fabric cloth Sample</span>
                  {selectedOrder.fabricPhoto ? (
                    <img 
                      src={selectedOrder.fabricPhoto} 
                      alt="Fabric Sample" 
                      className="w-full h-24 object-cover rounded-xl border border-slate-200"
                    />
                  ) : (
                    <div className="w-full h-24 bg-slate-50 rounded-xl border border-dashed border-slate-200 flex items-center justify-center text-slate-400">
                      No Fabric Linked
                    </div>
                  )}
                </div>
              </div>

              {/* Progress Logs */}
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase block mb-2">Detailed Production logs</span>
                <div className="space-y-2 max-h-32 overflow-y-auto border border-slate-150 p-3 bg-slate-50/50 rounded-xl">
                  {selectedOrder.timeline.map((log, idx) => (
                    <div key={idx} className="flex justify-between items-center text-[10px]">
                      <span className="text-slate-500">📅 {log.timestamp}</span>
                      <span className="font-semibold text-slate-800">{log.stage}</span>
                      <span className="text-slate-400">{log.updatedBy}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Note */}
              {selectedOrder.notes && (
                <div className="p-3.5 bg-indigo-50/40 rounded-xl border border-indigo-100/30">
                  <span className="font-bold block text-[10px] text-indigo-950 mb-1">Special Alteration Notes</span>
                  <p className="text-slate-600 font-normal">{selectedOrder.notes}</p>
                </div>
              )}

            </div>

            <div className="flex justify-end gap-2 mt-5 border-t border-slate-100 pt-4">
              <button 
                id="close-details-btn"
                onClick={() => setIsDetailsOpen(false)} 
                className="px-4.5 py-2.5 bg-slate-900 hover:bg-slate-850 text-white font-semibold rounded-xl text-xs transition shadow-md"
              >
                Acknowledge Inspection
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
