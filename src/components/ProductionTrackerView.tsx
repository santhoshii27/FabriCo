/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from "react";
import { 
  Layers, 
  Search, 
  User, 
  Scissors, 
  Clock, 
  CheckCircle, 
  AlertTriangle,
  Play,
  Check,
  Undo2,
  ChevronRight,
  Sparkles,
  Shirt,
  Flame,
  Wrench,
  TrendingUp,
  SlidersHorizontal,
  Calendar
} from "lucide-react";
import { AppDatabase } from "../data";
import { Order, ProductionStage, Employee, Customer } from "../types";
import { formatCurrency } from "./DashboardView";

interface ProductionTrackerViewProps {
  db: AppDatabase;
  onUpdateDb: (updater: (db: AppDatabase) => void) => void;
  onSetToast: (toast: { message: string; type: "success" | "error" }) => void;
  onNavigate?: (tab: string) => void;
}

// Stage configuration for nice colors and badges
const STAGE_METADATA: Record<ProductionStage, { label: string; bg: string; text: string; iconBg: string; group: string }> = {
  [ProductionStage.ORDER_CREATED]: { label: "Order Created", bg: "bg-slate-50", text: "text-slate-700", iconBg: "bg-slate-100", group: "Planning" },
  [ProductionStage.FABRIC_PENDING]: { label: "Fabric Pending", bg: "bg-amber-50", text: "text-amber-800", iconBg: "bg-amber-100", group: "Material" },
  [ProductionStage.FABRIC_RECEIVED]: { label: "Fabric Received", bg: "bg-blue-50", text: "text-blue-800", iconBg: "bg-blue-100", group: "Material" },
  [ProductionStage.MEASUREMENT_CONFIRMED]: { label: "Measurements Checked", bg: "bg-emerald-50", text: "text-emerald-800", iconBg: "bg-emerald-100", group: "Planning" },
  [ProductionStage.PATTERN_MAKING]: { label: "Pattern Drafting", bg: "bg-violet-50", text: "text-violet-800", iconBg: "bg-violet-100", group: "Workshop" },
  [ProductionStage.FABRIC_CUT]: { label: "Fabric Cut Done", bg: "bg-orange-50", text: "text-orange-800", iconBg: "bg-orange-100", group: "Workshop" },
  [ProductionStage.EMBROIDERY]: { label: "Embroidery/Zardozi", bg: "bg-fuchsia-50", text: "text-fuchsia-800", iconBg: "bg-fuchsia-100", group: "Workshop" },
  [ProductionStage.STITCHING]: { label: "Stitching Process", bg: "bg-sky-50", text: "text-sky-800", iconBg: "bg-sky-100", group: "Workshop" },
  [ProductionStage.TRIAL]: { label: "First Fitting Trial", bg: "bg-yellow-50", text: "text-yellow-800", iconBg: "bg-yellow-100", group: "Quality & Fit" },
  [ProductionStage.ALTERATION]: { label: "Alterations Adjusting", bg: "bg-rose-50", text: "text-rose-800", iconBg: "bg-rose-100", group: "Quality & Fit" },
  [ProductionStage.IRONING]: { label: "Steam Press/Ironing", bg: "bg-teal-50", text: "text-teal-800", iconBg: "bg-teal-100", group: "Quality & Fit" },
  [ProductionStage.QUALITY_CHECK]: { label: "Quality Inspection", bg: "bg-indigo-50", text: "text-indigo-800", iconBg: "bg-indigo-100", group: "Quality & Fit" },
  [ProductionStage.PACKED]: { label: "Garment Packed", bg: "bg-pink-50", text: "text-pink-800", iconBg: "bg-pink-100", group: "Dispatch Ready" },
  [ProductionStage.READY]: { label: "Ready For Pickup", bg: "bg-emerald-50", text: "text-emerald-850", iconBg: "bg-emerald-100", group: "Dispatch Ready" },
  [ProductionStage.DELIVERED]: { label: "Delivered to Client", bg: "bg-slate-100", text: "text-slate-500", iconBg: "bg-slate-200", group: "Completed" }
};

const ORDERED_STAGES = [
  ProductionStage.ORDER_CREATED,
  ProductionStage.FABRIC_PENDING,
  ProductionStage.FABRIC_RECEIVED,
  ProductionStage.MEASUREMENT_CONFIRMED,
  ProductionStage.PATTERN_MAKING,
  ProductionStage.FABRIC_CUT,
  ProductionStage.EMBROIDERY,
  ProductionStage.STITCHING,
  ProductionStage.TRIAL,
  ProductionStage.ALTERATION,
  ProductionStage.IRONING,
  ProductionStage.QUALITY_CHECK,
  ProductionStage.PACKED,
  ProductionStage.READY,
  ProductionStage.DELIVERED
];

export default function ProductionTrackerView({ db, onUpdateDb, onSetToast, onNavigate }: ProductionTrackerViewProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStageFilter, setSelectedStageFilter] = useState<ProductionStage | "all">("all");
  const [selectedTailorFilter, setSelectedTailorFilter] = useState<string | "all">("all");
  const [activeTabSub, setActiveTabSub] = useState<"pipeline" | "workloads" | "logs">("pipeline");

  // State for adding a manual production log note
  const [logNoteOrderId, setLogNoteOrderId] = useState<string | null>(null);
  const [newLogNote, setNewLogNote] = useState("");

  // Memoized lists
  const filteredActiveOrders = useMemo(() => {
    return db.orders.filter(order => {
      // Don't show delivered unless requested
      const isDelivered = order.status === ProductionStage.DELIVERED;
      
      const customer = db.customers.find(c => c.id === order.customerId);
      const customerName = customer?.name || "Client";
      
      const matchesSearch = 
        order.orderNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        customerName.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesStage = selectedStageFilter === "all" || order.status === selectedStageFilter;
      const matchesTailor = selectedTailorFilter === "all" || order.assignedTailorId === selectedTailorFilter;

      return matchesSearch && matchesStage && matchesTailor;
    });
  }, [db.orders, db.customers, searchQuery, selectedStageFilter, selectedTailorFilter]);

  // Aggregate stats
  const stageStats = useMemo(() => {
    const counts: Record<ProductionStage, number> = {} as any;
    ORDERED_STAGES.forEach(s => {
      counts[s] = db.orders.filter(o => o.status === s).length;
    });
    return counts;
  }, [db.orders]);

  // Next stage solver
  const getNextStage = (current: ProductionStage): ProductionStage | null => {
    const idx = ORDERED_STAGES.indexOf(current);
    if (idx !== -1 && idx < ORDERED_STAGES.length - 1) {
      return ORDERED_STAGES[idx + 1];
    }
    return null;
  };

  // Status stage trigger with audit logging
  const handleStageAdvance = (orderId: string) => {
    onUpdateDb(draft => {
      const order = draft.orders.find(o => o.id === orderId);
      if (!order) return;
      const current = order.status;
      const next = getNextStage(current);
      if (next) {
        // save undo
        if (!order.undoStack) order.undoStack = [];
        order.undoStack.push(current);
        order.status = next;

        // Add history log item
        const loggerName = draft.session.user?.name || "Production Manager";
        order.timeline.unshift({
          stage: next,
          timestamp: new Date().toISOString().split("T")[0],
          updatedBy: loggerName,
          note: `Advanced from ${STAGE_METADATA[current].label} to ${STAGE_METADATA[next].label}`
        });

        // Add to general notifications
        draft.notifications.unshift({
          id: `notif_${Date.now()}`,
          title: `Order Progress Updates`,
          description: `Order ${order.orderNumber} is now in ${STAGE_METADATA[next].label} stage.`,
          timestamp: new Date().toISOString().split("T")[0],
          read: false,
          category: "status"
        });

        onSetToast({ message: `Order ${order.orderNumber} advanced to ${STAGE_METADATA[next].label}!`, type: "success" });
      }
    });
  };

  // Revert stage change
  const handleStageRevert = (orderId: string) => {
    onUpdateDb(draft => {
      const order = draft.orders.find(o => o.id === orderId);
      if (!order || !order.undoStack || order.undoStack.length === 0) {
        onSetToast({ message: "No history stack available to undo for this order", type: "error" });
        return;
      }
      const previous = order.undoStack.pop() as ProductionStage;
      const current = order.status;
      order.status = previous;

      // Log revert action
      const loggerName = draft.session.user?.name || "Production Manager";
      order.timeline.unshift({
        stage: previous,
        timestamp: new Date().toISOString().split("T")[0],
        updatedBy: loggerName,
        note: `Reverted stage from ${STAGE_METADATA[current].label} back to ${STAGE_METADATA[previous].label}`
      });

      onSetToast({ message: `Order ${order.orderNumber} stage reverted back to ${STAGE_METADATA[previous].label}!`, type: "success" });
    });
  };

  // Re-assign tailor in production
  const handleReassignTailor = (orderId: string, employeeId: string) => {
    onUpdateDb(draft => {
      const order = draft.orders.find(o => o.id === orderId);
      const emp = draft.employees.find(e => e.id === employeeId);
      if (!order || !emp) return;

      order.assignedTailorId = employeeId;
      order.timeline.unshift({
        stage: order.status,
        timestamp: new Date().toISOString().split("T")[0],
        updatedBy: draft.session.user?.name || "Manager",
        note: `Bespoke workshop duty assigned to ${emp.name}`
      });
      onSetToast({ message: `Bespoke tailoring duty assigned to ${emp.name}`, type: "success" });
    });
  };

  // Add custom production log remark
  const handleAddLogNote = (e: React.FormEvent, orderId: string) => {
    e.preventDefault();
    if (!newLogNote.trim()) return;

    onUpdateDb(draft => {
      const order = draft.orders.find(o => o.id === orderId);
      if (!order) return;

      order.timeline.unshift({
        stage: order.status,
        timestamp: new Date().toISOString().split("T")[0],
        updatedBy: draft.session.user?.name || "Production Desk",
        note: newLogNote
      });
      onSetToast({ message: "Custom tailoring remark logged!", type: "success" });
    });

    setNewLogNote("");
    setLogNoteOrderId(null);
  };

  return (
    <div className="space-y-6" id="production-tracker-view">
      
      {/* Banner Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900 leading-tight">Master Production & Workshop Tracker</h1>
            <p className="text-xs text-slate-500">Supervise active fabrication workloads, tailor queues, and stage progressions</p>
          </div>
        </div>

        {/* Tab switchers */}
        <div className="flex bg-slate-150 p-1 rounded-xl text-xs font-semibold">
          <button 
            onClick={() => setActiveTabSub("pipeline")}
            className={`px-3 py-1.5 rounded-lg transition ${activeTabSub === "pipeline" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
          >
            Active Pipeline
          </button>
          <button 
            onClick={() => setActiveTabSub("workloads")}
            className={`px-3 py-1.5 rounded-lg transition ${activeTabSub === "workloads" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
          >
            Tailor Workloads
          </button>
          <button 
            onClick={() => setActiveTabSub("logs")}
            className={`px-3 py-1.5 rounded-lg transition ${activeTabSub === "logs" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
          >
            Bespoke Progress Logs
          </button>
        </div>
      </div>

      {/* STAGE COUNT CARDS AT A GLANCE */}
      <div className="grid grid-cols-2 md:grid-cols-5 lg:grid-cols-7 gap-3">
        {ORDERED_STAGES.filter(s => s !== ProductionStage.DELIVERED).map(s => {
          const count = stageStats[s] || 0;
          const isSelected = selectedStageFilter === s;
          const meta = STAGE_METADATA[s];
          return (
            <div 
              key={s}
              onClick={() => setSelectedStageFilter(isSelected ? "all" : s)}
              className={`p-3 rounded-xl border transition cursor-pointer text-center flex flex-col justify-between ${
                isSelected 
                  ? "border-blue-600 bg-blue-50/50 shadow-sm" 
                  : "border-slate-200 bg-white hover:bg-slate-50"
              }`}
            >
              <div>
                <span className="text-[10px] text-slate-400 font-bold block uppercase truncate">{meta.group}</span>
                <span className="text-xs font-bold text-slate-800 block mt-0.5 truncate">{meta.label}</span>
              </div>
              <div className="mt-2.5 flex items-center justify-center">
                <span className={`w-6 h-6 rounded-lg text-xs font-black flex items-center justify-center ${
                  count > 0 ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-400"
                }`}>
                  {count}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* FILTER SEARCH SLATE */}
      <div className="bg-white p-4.5 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input 
              type="text" 
              placeholder="Search workorders, clients..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 pr-3.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-[11px] focus:outline-none focus:ring-1 focus:ring-blue-500 w-52 text-slate-700"
            />
          </div>

          <div className="flex items-center space-x-1.5">
            <span className="text-[10px] text-slate-400 font-bold uppercase">Tailor Duty:</span>
            <select 
              value={selectedTailorFilter}
              onChange={(e) => setSelectedTailorFilter(e.target.value)}
              className="px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-[11px] text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="all">All Tailors & Seamstresses</option>
              {db.employees.map(e => (
                <option key={e.id} value={e.id}>{e.name} ({e.role})</option>
              ))}
            </select>
          </div>

          {selectedStageFilter !== "all" && (
            <span className="px-2.5 py-1 bg-blue-50 text-blue-700 font-semibold rounded-lg text-[10px] border border-blue-100 flex items-center gap-1">
              <span>Stage: {STAGE_METADATA[selectedStageFilter].label}</span>
              <button onClick={() => setSelectedStageFilter("all")} className="hover:text-blue-900 font-black">×</button>
            </span>
          )}
        </div>

        <div className="text-[11px] text-slate-500 font-semibold">
          Showing <span className="text-slate-800 font-extrabold">{filteredActiveOrders.length}</span> active production profiles
        </div>
      </div>

      {/* ACTIVE SUB VIEW ROUTER */}
      {activeTabSub === "pipeline" && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
            <h3 className="font-extrabold text-xs text-slate-800 uppercase tracking-wider">Active Workshop Workloads</h3>
            <span className="text-[10px] font-bold text-slate-400 uppercase">Single-Click stage progressions & overrides</span>
          </div>

          {filteredActiveOrders.length > 0 ? (
            <div className="divide-y divide-slate-100">
              {filteredActiveOrders.map(order => {
                const customer = db.customers.find(c => c.id === order.customerId);
                const tailor = db.employees.find(e => e.id === order.assignedTailorId);
                const next = getNextStage(order.status);
                const canUndo = order.undoStack && order.undoStack.length > 0;
                
                // percentage math
                const stageIdx = ORDERED_STAGES.indexOf(order.status);
                const percent = Math.floor((stageIdx / (ORDERED_STAGES.length - 1)) * 100);

                return (
                  <div key={order.id} className="p-5 hover:bg-slate-50/50 transition flex flex-col lg:flex-row lg:items-center justify-between gap-5 text-xs">
                    
                    {/* Workorder Brief */}
                    <div className="lg:w-1/4 space-y-2">
                      <div className="flex items-center space-x-2">
                        <span className="px-2 py-0.5 font-mono text-[9px] font-extrabold bg-slate-100 border border-slate-200 text-slate-800 rounded-md shadow-sm">
                          {order.orderNumber}
                        </span>
                        <span className={`px-2 py-0.5 text-[9px] font-black uppercase rounded-md tracking-wider border ${
                          order.priority === "High" ? "bg-rose-50 border-rose-100 text-rose-700" : "bg-slate-50 border-slate-150 text-slate-600"
                        }`}>
                          {order.priority}
                        </span>
                      </div>
                      
                      <div>
                        <span className="font-extrabold text-slate-900 text-sm block leading-none">{customer?.name}</span>
                        <span className="text-[10px] text-slate-400 font-medium block mt-1.5">
                          Style: <strong className="text-slate-600">{order.notes.split("\n")[0] || "Custom Tailored Fit"}</strong>
                        </span>
                      </div>

                      {order.referencePhoto && (
                        <div className="w-12 h-12 rounded-lg overflow-hidden border border-slate-100 bg-slate-50">
                          <img src={order.referencePhoto} alt="Ref Sketch" className="w-full h-full object-cover" />
                        </div>
                      )}
                    </div>

                    {/* Progress Slider Track */}
                    <div className="flex-1 space-y-2">
                      <div className="flex justify-between items-center text-[10px]">
                        <span className="text-slate-500 font-semibold">Production Status:</span>
                        <span className={`px-2 py-0.5 rounded-full font-black uppercase tracking-wider text-[9px] border ${STAGE_METADATA[order.status].bg} ${STAGE_METADATA[order.status].text}`}>
                          {STAGE_METADATA[order.status].label}
                        </span>
                      </div>
                      
                      {/* Bar */}
                      <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                        <div 
                          className="bg-blue-600 h-full rounded-full transition-all duration-300"
                          style={{ width: `${percent}%` }}
                        ></div>
                      </div>

                      <div className="flex justify-between items-center text-[9px] text-slate-400">
                        <span>Ordered: {order.trialDate ? "Yes" : "Pending"}</span>
                        <span>Stage {stageIdx + 1} of {ORDERED_STAGES.length} ({percent}% complete)</span>
                      </div>
                    </div>

                    {/* Assignment dropdown */}
                    <div className="lg:w-48 space-y-1">
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Assigned Tailor:</span>
                      <div className="flex items-center space-x-1">
                        <User className="w-3.5 h-3.5 text-slate-400" />
                        <select
                          value={order.assignedTailorId}
                          onChange={(e) => handleReassignTailor(order.id, e.target.value)}
                          className="w-full bg-white border border-slate-200 rounded-lg py-1 px-1.5 text-[11px] text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500"
                        >
                          {db.employees.map(e => (
                            <option key={e.id} value={e.id}>{e.name.split(" ")[0]} ({e.role.split(" ")[0]})</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Controls Actions */}
                    <div className="lg:w-48 flex items-center justify-end gap-1.5">
                      {canUndo && (
                        <button 
                          onClick={() => handleStageRevert(order.id)}
                          className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-slate-100 rounded-xl transition border border-slate-200 bg-white shadow-sm"
                          title="Undo / Revert last status transition"
                        >
                          <Undo2 className="w-3.5 h-3.5" />
                        </button>
                      )}

                      {next ? (
                        <button 
                          onClick={() => handleStageAdvance(order.id)}
                          className="flex-1 px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-extrabold rounded-xl transition flex items-center justify-center gap-1 shadow-md shadow-blue-100"
                        >
                          <span>Advance</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <span className="flex-1 px-2.5 py-1.5 bg-emerald-50 border border-emerald-100 text-emerald-700 font-extrabold rounded-xl text-center flex items-center justify-center gap-1">
                          <Check className="w-3.5 h-3.5" />
                          <span>Finished</span>
                        </span>
                      )}

                      <button 
                        onClick={() => setLogNoteOrderId(logNoteOrderId === order.id ? null : order.id)}
                        className="p-1.5 border border-slate-200 bg-slate-50 hover:bg-slate-100 rounded-xl text-slate-600"
                        title="Add production remark note"
                      >
                        <Wrench className="w-3.5 h-3.5" />
                      </button>
                    </div>

                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-12 text-center text-slate-400 font-medium">
              No active bespoke garments matching search criteria.
            </div>
          )}
        </div>
      )}

      {/* TAILOR WORKLOADS ANALYSIS BOARD */}
      {activeTabSub === "workloads" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
            <h3 className="font-extrabold text-sm text-slate-900 border-b border-slate-100 pb-2">Seamstress Queue Allocation</h3>
            
            <div className="space-y-4">
              {db.employees.map(tailor => {
                const assignedOrders = db.orders.filter(o => o.assignedTailorId === tailor.id && o.status !== ProductionStage.DELIVERED);
                const workloadPercent = Math.min((assignedOrders.length / 6) * 100, 100);

                return (
                  <div key={tailor.id} className="p-4 rounded-xl border border-slate-100 hover:border-slate-200 bg-slate-50/40 transition space-y-3.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2.5">
                        <span className="text-2xl">{tailor.avatar}</span>
                        <div>
                          <h4 className="font-extrabold text-slate-900 text-xs leading-none">{tailor.name}</h4>
                          <span className="text-[10px] text-slate-400 block mt-1">{tailor.role}</span>
                        </div>
                      </div>
                      <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase ${
                        assignedOrders.length >= 4 
                          ? "bg-rose-50 text-rose-700 border border-rose-100" 
                          : assignedOrders.length >= 2 
                            ? "bg-amber-50 text-amber-700 border border-amber-100" 
                            : "bg-emerald-50 text-emerald-700 border border-emerald-100"
                      }`}>
                        {assignedOrders.length} Active Jobs
                      </span>
                    </div>

                    {/* Progress Workload Cap */}
                    <div className="space-y-1">
                      <div className="flex justify-between items-center text-[10px]">
                        <span className="text-slate-400">Duty Capacity usage:</span>
                        <span className="font-bold text-slate-700">{assignedOrders.length}/6 Garments</span>
                      </div>
                      <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                        <div 
                          className={`h-full rounded-full transition-all duration-300 ${
                            assignedOrders.length >= 4 ? "bg-rose-500" : "bg-blue-600"
                          }`}
                          style={{ width: `${workloadPercent}%` }}
                        ></div>
                      </div>
                    </div>

                    {/* Specific orders listed */}
                    {assignedOrders.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                        {assignedOrders.map(o => (
                          <div 
                            key={o.id}
                            className="bg-white border border-slate-150 p-2 rounded-lg flex justify-between items-center text-[10px]"
                          >
                            <div>
                              <span className="font-mono font-bold text-slate-800">{o.orderNumber}</span>
                              <span className="text-[10px] text-slate-450 block truncate max-w-[120px]">
                                {db.customers.find(c => c.id === o.customerId)?.name}
                              </span>
                            </div>
                            <span className="px-1.5 py-0.5 bg-slate-50 border border-slate-150 text-slate-600 text-[8px] font-bold rounded uppercase">
                              {o.status.split(" ")[0]}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <span className="text-[9px] text-slate-400 italic block">Currently idle. Awaiting cutting assignment.</span>
                    )}

                  </div>
                );
              })}
            </div>
          </div>

          {/* Quick instructions & bottleneck diagnostics */}
          <div className="space-y-6">
            <div className="bg-gradient-to-br from-slate-900 to-slate-950 text-white p-5 rounded-2xl border border-slate-800 space-y-3 shadow-sm">
              <span className="p-1 bg-amber-500 rounded-lg text-slate-950 inline-block"><Flame className="w-4 h-4" /></span>
              <h3 className="font-extrabold text-sm text-white mt-2">Active Bottleneck Alerter</h3>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                Our Gemini workload balancer tracks tailor capacities. Avoid assigning more than 4 complex Sherwanis or Suits to a single master tailor to ensure precise stitching and avoid delayed delivery.
              </p>
              <div className="bg-slate-900/60 p-3 rounded-xl border border-slate-800 text-[10px] text-slate-300 space-y-1">
                <span className="font-bold text-amber-400 block">Critical Alerters:</span>
                <span>• 2 items overdue in "Stitching"</span>
                <span className="block">• Suresh Kumar has 0 active jobs (Idle capacity)</span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3.5">
              <h4 className="font-extrabold text-xs text-slate-900 uppercase tracking-wider block">Daily Production Targets</h4>
              <div className="space-y-3 text-xs">
                <div className="flex justify-between items-center py-1 border-b border-slate-50">
                  <span className="text-slate-600 font-medium">Fabric Cutting Goal</span>
                  <span className="font-bold text-slate-900">4 / 5 Complete</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-50">
                  <span className="text-slate-600 font-medium">Completed Stitching Jobs</span>
                  <span className="font-bold text-slate-900">8 / 10 Complete</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-50">
                  <span className="text-slate-600 font-medium">Quality Checked Dispatches</span>
                  <span className="font-bold text-slate-900">3 / 4 Complete</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CUSTOM PROGRESS LOG NOTE LOGGING */}
      {activeTabSub === "logs" && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
            <h3 className="font-extrabold text-xs text-slate-800 uppercase tracking-wider">Historical Tailoring Logs</h3>
            <span className="text-[10px] font-bold text-slate-400 uppercase">Chronological logs of garment updates & alteration remarks</span>
          </div>

          <div className="p-6">
            <div className="space-y-6 max-h-[500px] overflow-y-auto pr-2">
              {db.orders.slice(0, 8).map(order => {
                const customer = db.customers.find(c => c.id === order.customerId);
                return (
                  <div key={order.id} className="border-l-2 border-slate-200 pl-4 space-y-2 relative">
                    <span className="absolute left-[-5.5px] top-1.5 w-2.5 h-2.5 rounded-full bg-blue-600 ring-4 ring-blue-50"></span>
                    <div className="flex items-center space-x-2">
                      <span className="font-mono text-[10px] font-black text-blue-600">{order.orderNumber}</span>
                      <span className="text-xs font-extrabold text-slate-800">{customer?.name}</span>
                    </div>
                    
                    <div className="bg-slate-50 border border-slate-100 rounded-xl p-3.5 space-y-2">
                      {order.timeline && order.timeline.length > 0 ? (
                        <div className="space-y-2.5">
                          {order.timeline.map((log, idx) => (
                            <div key={idx} className="text-[11px] leading-relaxed">
                              <div className="flex justify-between items-center">
                                <span className="font-bold text-slate-700">{log.updatedBy}</span>
                                <span className="text-slate-400 font-mono">{log.timestamp}</span>
                              </div>
                              <p className="text-slate-600 mt-0.5 bg-white border border-slate-50 rounded p-1.5 italic">
                                {log.note || `Garment updated to ${STAGE_METADATA[log.stage]?.label || log.stage}`}
                              </p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <span className="text-[10px] text-slate-400 italic">No production logs recorded yet.</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* MANUALLY ENTER LOG REMARK DIALOG */}
      {logNoteOrderId && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 border border-slate-150 shadow-2xl">
            <h3 className="font-extrabold text-sm text-slate-900 mb-3 flex items-center gap-1.5">
              <Wrench className="w-4 h-4 text-blue-600" />
              <span>Add Custom Tailoring Log Note</span>
            </h3>
            
            <p className="text-[11px] text-slate-500 mb-4">
              Write a production remark for this garment (e.g. "Alter shoulder line by 0.5 inches", "Embroidery thread change requested by client").
            </p>

            <form onSubmit={(e) => handleAddLogNote(e, logNoteOrderId)} className="space-y-4">
              <textarea 
                rows={3}
                placeholder="Specify precise tailoring remarks, adjustments, or workshop logs..."
                value={newLogNote}
                onChange={(e) => setNewLogNote(e.target.value)}
                className="w-full border border-slate-200 rounded-xl p-3 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                required
              />

              <div className="flex justify-end gap-2 text-xs">
                <button 
                  type="button"
                  onClick={() => { setLogNoteOrderId(null); setNewLogNote(""); }}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-extrabold shadow-sm"
                >
                  Log Remark
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
