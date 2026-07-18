/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from "react";
import { 
  ChevronLeft, 
  ChevronRight, 
  Calendar as CalendarIcon, 
  Clock, 
  Plus, 
  X, 
  Scissors, 
  FileText, 
  Check, 
  Truck, 
  AlertCircle,
  Users,
  Search,
  Filter
} from "lucide-react";
import { AppDatabase } from "../data";
import { Order, ProductionStage, OrderPriority } from "../types";
import { formatCurrency } from "./DashboardView";

interface CalendarViewProps {
  db: AppDatabase;
  onUpdateDb: (updater: (db: AppDatabase) => void) => void;
  onSetToast: (toast: { message: string; type: "success" | "error" }) => void;
  onOpenQuickOrder?: () => void;
}

export default function CalendarView({ db, onUpdateDb, onSetToast, onOpenQuickOrder }: CalendarViewProps) {
  const [viewDate, setViewDate] = useState(new Date());
  const [selectedDayStr, setSelectedDayStr] = useState<string | null>(
    new Date().toISOString().split("T")[0]
  );
  const [filterType, setFilterType] = useState<"all" | "trial" | "delivery" | "urgent">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [inspectingOrder, setInspectingOrder] = useState<Order | null>(null);

  // Calendar math
  const year = viewDate.getFullYear();
  const month = viewDate.getMonth(); // 0-indexed

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  // First day of month (0 = Sunday, 6 = Saturday)
  const firstDayIndex = new Date(year, month, 1).getDay();
  // Total days in current month
  const totalDays = new Date(year, month + 1, 0).getDate();
  // Total days in previous month
  const prevTotalDays = new Date(year, month, 0).getDate();

  // Navigation
  const handlePrevMonth = () => {
    setViewDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setViewDate(new Date(year, month + 1, 1));
  };

  const handleGoToToday = () => {
    const today = new Date();
    setViewDate(today);
    setSelectedDayStr(today.toISOString().split("T")[0]);
  };

  // Helper to construct YYYY-MM-DD
  const getCellDateStr = (day: number, isPrev = false, isNext = false) => {
    let y = year;
    let m = month;
    if (isPrev) {
      m--;
      if (m < 0) { m = 11; y--; }
    } else if (isNext) {
      m++;
      if (m > 11) { m = 0; y++; }
    }
    const mm = String(m + 1).padStart(2, "0");
    const dd = String(day).padStart(2, "0");
    return `${y}-${mm}-${dd}`;
  };

  // Generate grid cells (42 total to represent 6 rows of 7 days)
  const gridCells = useMemo(() => {
    const cells = [];
    
    // Previous month's trailing days
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      const d = prevTotalDays - i;
      cells.push({
        day: d,
        isPrevMonth: true,
        isNextMonth: false,
        dateStr: getCellDateStr(d, true, false)
      });
    }

    // Current month's days
    for (let d = 1; d <= totalDays; d++) {
      cells.push({
        day: d,
        isPrevMonth: false,
        isNextMonth: false,
        dateStr: getCellDateStr(d, false, false)
      });
    }

    // Next month's leading days
    const remaining = 42 - cells.length;
    for (let d = 1; d <= remaining; d++) {
      cells.push({
        day: d,
        isPrevMonth: false,
        isNextMonth: true,
        dateStr: getCellDateStr(d, false, true)
      });
    }

    return cells;
  }, [year, month, firstDayIndex, totalDays, prevTotalDays]);

  // Map orders to their respective dates
  const calendarEvents = useMemo(() => {
    const events: Record<string, { trialOrders: Order[]; deliveryOrders: Order[] }> = {};

    db.orders.forEach(order => {
      const customer = db.customers.find(c => c.id === order.customerId);
      const customerName = customer?.name || "Client";
      const matchesSearch = 
        order.orderNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        customerName.toLowerCase().includes(searchQuery.toLowerCase());

      if (!matchesSearch) return;

      // Filter types checks
      const isUrgent = order.priority === OrderPriority.HIGH;
      
      // 1. Trial Event
      if (order.trialDate) {
        if (filterType === "all" || filterType === "trial" || (filterType === "urgent" && isUrgent)) {
          if (!events[order.trialDate]) {
            events[order.trialDate] = { trialOrders: [], deliveryOrders: [] };
          }
          events[order.trialDate].trialOrders.push(order);
        }
      }

      // 2. Delivery Event
      if (order.deliveryDate) {
        if (filterType === "all" || filterType === "delivery" || (filterType === "urgent" && isUrgent)) {
          if (!events[order.deliveryDate]) {
            events[order.deliveryDate] = { trialOrders: [], deliveryOrders: [] };
          }
          events[order.deliveryDate].deliveryOrders.push(order);
        }
      }
    });

    return events;
  }, [db.orders, db.customers, filterType, searchQuery]);

  // Selected Day Details
  const selectedDayEvents = useMemo(() => {
    if (!selectedDayStr) return { trials: [], deliveries: [] };
    const dateData = calendarEvents[selectedDayStr];
    return {
      trials: dateData?.trialOrders || [],
      deliveries: dateData?.deliveryOrders || []
    };
  }, [selectedDayStr, calendarEvents]);

  // All events this month for summary list
  const monthSummaryEvents = useMemo(() => {
    const list: { order: Order; type: "trial" | "delivery"; dateStr: string }[] = [];
    gridCells.forEach(cell => {
      // Only summarize current month's days
      if (cell.isPrevMonth || cell.isNextMonth) return;
      const data = calendarEvents[cell.dateStr];
      if (data) {
        data.trialOrders.forEach(o => list.push({ order: o, type: "trial", dateStr: cell.dateStr }));
        data.deliveryOrders.forEach(o => list.push({ order: o, type: "delivery", dateStr: cell.dateStr }));
      }
    });
    // Sort by dateStr ascending
    return list.sort((a, b) => a.dateStr.localeCompare(b.dateStr));
  }, [gridCells, calendarEvents]);

  const todayStr = new Date().toISOString().split("T")[0];

  return (
    <div className="space-y-6" id="calendar-schedule-view">
      {/* Top action section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl">
            <CalendarIcon className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900 leading-tight">Operational Calendar Schedule</h1>
            <p className="text-xs text-slate-500">Real-time scheduling of trials, fits & delivery deadlines</p>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input 
              type="text" 
              placeholder="Search orders, clients..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-[11px] focus:outline-none focus:ring-1 focus:ring-blue-500 w-44"
            />
          </div>

          <button 
            onClick={() => setFilterType("all")}
            className={`px-3 py-1.5 rounded-xl font-semibold transition ${filterType === "all" ? "bg-slate-900 text-white" : "bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200"}`}
          >
            All Events
          </button>
          <button 
            onClick={() => setFilterType("trial")}
            className={`px-3 py-1.5 rounded-xl font-semibold transition flex items-center gap-1 ${filterType === "trial" ? "bg-amber-100 text-amber-800 border border-amber-200" : "bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200"}`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
            Fitting Sessions
          </button>
          <button 
            onClick={() => setFilterType("delivery")}
            className={`px-3 py-1.5 rounded-xl font-semibold transition flex items-center gap-1 ${filterType === "delivery" ? "bg-emerald-100 text-emerald-800 border border-emerald-200" : "bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200"}`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
            Deadlines
          </button>
          <button 
            onClick={() => setFilterType("urgent")}
            className={`px-3 py-1.5 rounded-xl font-semibold transition flex items-center gap-1 ${filterType === "urgent" ? "bg-rose-100 text-rose-800 border border-rose-200" : "bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200"}`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse"></span>
            Urgent Only
          </button>
        </div>
      </div>

      {/* Main Layout Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Column: Calendar Main Grid */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
          
          {/* Calendar Month Header */}
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center space-x-1">
              <span className="text-base font-bold text-slate-900">{monthNames[month]} {year}</span>
              <span className="text-xs text-slate-400 font-mono font-medium">({totalDays} Days)</span>
            </div>
            
            <div className="flex items-center space-x-1">
              <button 
                onClick={handlePrevMonth}
                className="p-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-slate-600 transition"
                title="Previous Month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button 
                onClick={handleGoToToday}
                className="px-3 py-1 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 transition"
              >
                Today
              </button>
              <button 
                onClick={handleNextMonth}
                className="p-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-slate-600 transition"
                title="Next Month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Days of week header */}
          <div className="grid grid-cols-7 bg-slate-50/70 border-b border-slate-100 text-center py-2 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
            <span>Sun</span>
            <span>Mon</span>
            <span>Tue</span>
            <span>Wed</span>
            <span>Thu</span>
            <span>Fri</span>
            <span>Sat</span>
          </div>

          {/* Calendar Grid Cells */}
          <div className="grid grid-cols-7 divide-x divide-y divide-slate-100 border-b border-slate-100">
            {gridCells.map((cell, idx) => {
              const eventsOnDay = calendarEvents[cell.dateStr] || { trialOrders: [], deliveryOrders: [] };
              const trialsCount = eventsOnDay.trialOrders.length;
              const delivCount = eventsOnDay.deliveryOrders.length;
              const hasEvents = trialsCount > 0 || delivCount > 0;
              
              const isToday = cell.dateStr === todayStr;
              const isSelected = cell.dateStr === selectedDayStr;

              return (
                <div 
                  key={idx}
                  onClick={() => setSelectedDayStr(cell.dateStr)}
                  className={`min-h-[105px] p-2 flex flex-col justify-between transition cursor-pointer select-none ${
                    cell.isPrevMonth || cell.isNextMonth ? "bg-slate-50/40 text-slate-350" : "bg-white text-slate-800"
                  } ${isSelected ? "ring-2 ring-blue-500 ring-inset z-10" : "hover:bg-slate-50/50"}`}
                >
                  <div className="flex justify-between items-center">
                    <span className={`text-[11px] font-bold ${
                      isToday 
                        ? "w-5 h-5 bg-blue-600 text-white rounded-full flex items-center justify-center font-black" 
                        : isSelected ? "text-blue-600 font-extrabold" : ""
                    }`}>
                      {cell.day}
                    </span>
                    
                    {hasEvents && (
                      <div className="flex gap-1">
                        {trialsCount > 0 && (
                          <span className="w-1.5 h-1.5 bg-amber-500 rounded-full" title={`${trialsCount} TrialFitting`}></span>
                        )}
                        {delivCount > 0 && (
                          <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full" title={`${delivCount} Delivery`}></span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* List maximum of 2 small events inside the grid cell */}
                  <div className="mt-1.5 space-y-1 overflow-hidden">
                    {eventsOnDay.trialOrders.slice(0, 2).map(o => {
                      const cust = db.customers.find(c => c.id === o.customerId);
                      return (
                        <div 
                          key={`t-${o.id}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setInspectingOrder(o);
                          }}
                          className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-50 text-amber-800 border border-amber-100 truncate flex items-center gap-0.5 hover:bg-amber-100"
                        >
                          <Scissors className="w-2 h-2 text-amber-600 flex-shrink-0" />
                          <span>Fit: {cust?.name.split(" ")[0]}</span>
                        </div>
                      );
                    })}
                    {eventsOnDay.deliveryOrders.slice(0, 2).map(o => {
                      const cust = db.customers.find(c => c.id === o.customerId);
                      return (
                        <div 
                          key={`d-${o.id}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setInspectingOrder(o);
                          }}
                          className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-100 truncate flex items-center gap-0.5 hover:bg-emerald-100"
                        >
                          <Truck className="w-2 h-2 text-emerald-600 flex-shrink-0" />
                          <span>Del: {cust?.name.split(" ")[0]}</span>
                        </div>
                      );
                    })}
                    {(trialsCount + delivCount) > 2 && (
                      <div className="text-[8px] text-slate-400 font-bold text-center">
                        + {(trialsCount + delivCount) - 2} more
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Selected Day Operations / Bento summary */}
        <div className="lg:col-span-4 space-y-6">
          
          {/* Selected Day Agenda Box */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col">
            <div className="border-b border-slate-100 pb-3.5 mb-4 flex justify-between items-center">
              <div>
                <span className="text-[10px] text-slate-400 font-extrabold uppercase block tracking-wider">SELECTED AGENDA</span>
                <h3 className="text-sm font-extrabold text-slate-900 mt-0.5">
                  {selectedDayStr ? new Date(selectedDayStr).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' }) : "No Day Selected"}
                </h3>
              </div>
              {onOpenQuickOrder && (
                <button 
                  onClick={onOpenQuickOrder}
                  className="p-1.5 bg-blue-50 hover:bg-blue-100 text-blue-600 rounded-lg transition"
                  title="Create order for this day"
                >
                  <Plus className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="space-y-4 max-h-[280px] overflow-y-auto pr-1">
              {/* Trials List */}
              <div>
                <div className="flex items-center space-x-1.5 mb-2">
                  <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                  <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Fittings & Trials ({selectedDayEvents.trials.length})</h4>
                </div>
                {selectedDayEvents.trials.length > 0 ? (
                  <div className="space-y-2">
                    {selectedDayEvents.trials.map(o => {
                      const cust = db.customers.find(c => c.id === o.customerId);
                      const tailor = db.employees.find(e => e.id === o.assignedTailorId);
                      return (
                        <div 
                          key={o.id}
                          onClick={() => setInspectingOrder(o)}
                          className="p-3 bg-amber-50/40 border border-amber-100 hover:border-amber-200 rounded-xl transition cursor-pointer flex justify-between items-center"
                        >
                          <div>
                            <span className="font-mono text-[9px] font-extrabold text-amber-700 block">{o.orderNumber}</span>
                            <span className="text-xs font-bold text-slate-900 block mt-0.5">{cust?.name}</span>
                            <span className="text-[10px] text-slate-500 block leading-none mt-1">Assigned Tailor: {tailor?.name}</span>
                          </div>
                          <span className="px-2 py-0.5 bg-white border border-amber-200 text-amber-800 text-[9px] font-bold uppercase rounded-md shadow-sm">
                            {o.status}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <span className="text-[10px] text-slate-400 font-medium block bg-slate-50/50 rounded-xl p-3 text-center border border-dashed border-slate-100">
                    No fitting sessions scheduled
                  </span>
                )}
              </div>

              {/* Deliveries List */}
              <div>
                <div className="flex items-center space-x-1.5 mb-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                  <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Delivery Deadlines ({selectedDayEvents.deliveries.length})</h4>
                </div>
                {selectedDayEvents.deliveries.length > 0 ? (
                  <div className="space-y-2">
                    {selectedDayEvents.deliveries.map(o => {
                      const cust = db.customers.find(c => c.id === o.customerId);
                      const tailor = db.employees.find(e => e.id === o.assignedTailorId);
                      return (
                        <div 
                          key={o.id}
                          onClick={() => setInspectingOrder(o)}
                          className="p-3 bg-emerald-50/40 border border-emerald-100 hover:border-emerald-200 rounded-xl transition cursor-pointer flex justify-between items-center"
                        >
                          <div>
                            <span className="font-mono text-[9px] font-extrabold text-emerald-700 block">{o.orderNumber}</span>
                            <span className="text-xs font-bold text-slate-900 block mt-0.5">{cust?.name}</span>
                            <span className="text-[10px] text-slate-500 block leading-none mt-1">Total: {formatCurrency(o.totalAmount)}</span>
                          </div>
                          <span className="px-2 py-0.5 bg-white border border-emerald-200 text-emerald-800 text-[9px] font-bold uppercase rounded-md shadow-sm">
                            {o.status}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <span className="text-[10px] text-slate-400 font-medium block bg-slate-50/50 rounded-xl p-3 text-center border border-dashed border-slate-100">
                    No delivery deadlines scheduled
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Month Summary Overview List */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            <div className="border-b border-slate-100 pb-3 mb-3 flex justify-between items-center">
              <div>
                <h4 className="text-[10px] text-slate-450 font-extrabold uppercase tracking-wider block">MONTHLY PIPELINE</h4>
                <span className="text-xs font-bold text-slate-700">Total Month Milestones ({monthSummaryEvents.length})</span>
              </div>
            </div>

            <div className="space-y-3.5 max-h-[220px] overflow-y-auto pr-1 text-xs">
              {monthSummaryEvents.length > 0 ? (
                monthSummaryEvents.map((item, i) => {
                  const cust = db.customers.find(c => c.id === item.order.customerId);
                  const isTrial = item.type === "trial";
                  return (
                    <div key={`${item.order.id}-${item.type}-${i}`} className="flex items-start justify-between py-1.5 border-b border-slate-50/80 last:border-0">
                      <div className="flex items-start space-x-2 overflow-hidden">
                        <span className={`p-1.5 rounded-lg flex-shrink-0 mt-0.5 ${isTrial ? "bg-amber-50 text-amber-600" : "bg-emerald-50 text-emerald-600"}`}>
                          {isTrial ? <Scissors className="w-3.5 h-3.5" /> : <Truck className="w-3.5 h-3.5" />}
                        </span>
                        <div className="overflow-hidden">
                          <span className="font-extrabold text-slate-800 block truncate">{cust?.name}</span>
                          <span className="text-[10px] text-slate-450 block truncate">
                            {isTrial ? "Fitting Session" : "Delivery Deadline"} • <span className="font-mono">{item.order.orderNumber}</span>
                          </span>
                        </div>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <span className="text-[10px] font-bold text-slate-800 block">{item.dateStr.split("-").slice(1).join("/")}</span>
                        <span className="text-[9px] text-slate-400 block font-medium uppercase">{item.order.priority}</span>
                      </div>
                    </div>
                  );
                })
              ) : (
                <span className="text-[11px] text-slate-400 block text-center py-6 leading-relaxed font-medium">
                  No active orders recorded for {monthNames[month]}
                </span>
              )}
            </div>
          </div>

        </div>
      </div>

      {/* INSPECT DETAIL MODAL */}
      {inspectingOrder && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 border border-slate-150 shadow-2xl relative">
            <button 
              onClick={() => setInspectingOrder(null)} 
              className="absolute top-4 right-4 p-1 text-slate-400 hover:text-slate-600 transition"
            >
              <X className="w-4.5 h-4.5" />
            </button>
            
            <span className="px-2.5 py-1 rounded-full text-[9px] font-bold uppercase bg-blue-50 text-blue-600 border border-blue-100 tracking-wider">
              {inspectingOrder.priority} Priority Workorder
            </span>
            
            <h3 className="font-extrabold text-base text-slate-900 mt-2 flex items-center gap-2">
              <FileText className="w-5 h-5 text-indigo-600" />
              <span>Order Details {inspectingOrder.orderNumber}</span>
            </h3>

            <div className="mt-4 space-y-3 text-xs border-t border-b border-slate-100 py-4">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="text-[9px] text-slate-400 font-bold uppercase block">Customer Client</span>
                  <span className="font-bold text-slate-900 text-sm block mt-0.5">
                    {db.customers.find(c => c.id === inspectingOrder.customerId)?.name || "Client"}
                  </span>
                </div>
                <div>
                  <span className="text-[9px] text-slate-400 font-bold uppercase block">Seamstress Assigned</span>
                  <span className="font-semibold text-slate-800 block mt-0.5">
                    {db.employees.find(e => e.id === inspectingOrder.assignedTailorId)?.name || "Tailor"}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="text-[9px] text-slate-400 font-bold uppercase block">Fitting Session Date</span>
                  <span className="font-mono font-bold text-amber-700 block mt-0.5">{inspectingOrder.trialDate}</span>
                </div>
                <div>
                  <span className="text-[9px] text-slate-400 font-bold uppercase block">Delivery Target Deadline</span>
                  <span className="font-mono font-bold text-emerald-700 block mt-0.5">{inspectingOrder.deliveryDate}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="text-[9px] text-slate-400 font-bold uppercase block">Order Status Stage</span>
                  <span className="font-extrabold text-blue-600 uppercase block mt-0.5">{inspectingOrder.status}</span>
                </div>
                <div>
                  <span className="text-[9px] text-slate-400 font-bold uppercase block">Bespoke Amount</span>
                  <span className="font-bold text-slate-900 block mt-0.5">{formatCurrency(inspectingOrder.totalAmount)}</span>
                </div>
              </div>

              {inspectingOrder.notes && (
                <div>
                  <span className="text-[9px] text-slate-400 font-bold uppercase block">Tailoring Instructions</span>
                  <p className="bg-slate-50 rounded-lg p-2.5 text-[11px] text-slate-600 mt-1 leading-relaxed border border-slate-100">
                    {inspectingOrder.notes}
                  </p>
                </div>
              )}

              {inspectingOrder.referencePhoto && (
                <div>
                  <span className="text-[9px] text-slate-400 font-bold uppercase block mb-1">Attached Reference Image</span>
                  <img 
                    src={inspectingOrder.referencePhoto} 
                    alt="Bespoke Reference" 
                    className="w-full max-h-36 object-contain rounded-xl border border-slate-100 bg-slate-50"
                  />
                </div>
              )}
            </div>

            <div className="mt-5 flex justify-end gap-2 text-xs">
              <button 
                onClick={() => setInspectingOrder(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold"
              >
                Close Details
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
