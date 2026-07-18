/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { 
  Scissors, 
  LayoutDashboard, 
  Users, 
  FileText, 
  Layers, 
  QrCode, 
  IndianRupee, 
  UserSquare, 
  Calendar, 
  TrendingUp, 
  Settings, 
  Bell, 
  HelpCircle,
  LogOut,
  Moon,
  Sun,
  Home,
  Menu,
  X
} from "lucide-react";
import { AppDatabase } from "../data";

interface SidebarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  db: AppDatabase;
  onLogout: () => void;
}

export default function Sidebar({ 
  currentTab, 
  setCurrentTab, 
  db, 
  onLogout
}: SidebarProps) {
  const unreadNotificationsCount = db.notifications.filter(n => !n.read).length;

  const adminMenu = [
    { id: "dashboard", label: "Dashboard", icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: "customers", label: "Customers", icon: <Users className="w-4 h-4" /> },
    { id: "measurements", label: "Measurement Passport", icon: <Scissors className="w-4 h-4" /> },
    { id: "orders", label: "Orders / Kanban", icon: <FileText className="w-4 h-4" /> },
    { id: "production", label: "Production Tracker", icon: <Layers className="w-4 h-4" /> },
    { id: "payments", label: "Payments & Invoices", icon: <IndianRupee className="w-4 h-4" /> },
    { id: "employees", label: "Tailors & Productivity", icon: <UserSquare className="w-4 h-4" /> },
    { id: "calendar", label: "Calendar Schedule", icon: <Calendar className="w-4 h-4" /> },
    { id: "analytics", label: "Interactive Analytics", icon: <TrendingUp className="w-4 h-4" /> },
    { id: "settings", label: "Atelier Settings", icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <aside className="w-64 bg-white border-r border-slate-200 flex flex-col justify-between text-slate-800 select-none flex-shrink-0 h-screen" id="sidebar-container">
      {/* Brand Header */}
      <div>
        <div className="p-5 border-b border-slate-200 flex items-center justify-between">
          <div 
            onClick={() => setCurrentTab("dashboard")}
            className="flex items-center space-x-2.5 cursor-pointer hover:opacity-80 transition"
            title="Go to Homepage"
          >
            <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-100">
              <Scissors className="w-4.5 h-4.5 text-white" />
            </div>
            <div>
              <span className="font-bold text-sm tracking-tight text-slate-900 block">FabriCo AI</span>
              <span className="text-[10px] text-slate-400 font-medium block leading-none">v2.5 Professional</span>
            </div>
          </div>
        </div>

        {/* Workspace Quick-Selector */}
        <div className="p-4 border-b border-slate-200">
          <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
            <div className="flex items-center space-x-2">
              <span className="text-sm flex items-center justify-center w-6 h-6 rounded-lg bg-indigo-50 border border-indigo-100">
                {db.session.user?.logoUrl && db.session.user.logoUrl.startsWith("http") ? (
                  <img src={db.session.user.logoUrl} alt="logo" className="w-5 h-5 rounded-md object-cover" referrerPolicy="no-referrer" />
                ) : (
                  db.session.user?.logoUrl || "👑"
                )}
              </span>
              <div className="overflow-hidden">
                <span className="font-semibold text-xs text-slate-900 block truncate">{db.session.user?.businessName || "Royal Heritage Tailors"}</span>
                <span className="text-[10px] text-slate-400 block truncate">{db.session.user?.email}</span>
              </div>
            </div>
            <div className="mt-2.5 pt-2 border-t border-slate-200 flex items-center justify-between">
              <span className="text-[10px] text-slate-400 font-medium tracking-wide uppercase">Active Session</span>
              <span className="px-2 py-0.5 rounded-full text-[9px] bg-blue-50 text-blue-600 border border-blue-100 font-bold uppercase tracking-wider">ADMIN</span>
            </div>
          </div>
        </div>

        {/* Sidebar Navigation */}
        <nav className="p-3 space-y-1 overflow-y-auto max-h-[calc(100vh-250px)] mt-2">
          {adminMenu.map((item) => (
            <button
              key={item.id}
              id={`sidebar-item-${item.id}`}
              onClick={() => setCurrentTab(item.id)}
              className={`w-full flex items-center justify-between py-2 px-3.5 rounded-xl text-xs font-medium tracking-wide transition ${
                currentTab === item.id 
                  ? "bg-blue-50 text-blue-600 font-semibold border border-blue-100 shadow-sm" 
                  : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <div className="flex items-center space-x-3">
                {item.icon}
                <span>{item.label}</span>
              </div>
              {item.id === "dashboard" && unreadNotificationsCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-rose-500 text-white animate-pulse">
                  {unreadNotificationsCount}
                </span>
              )}
            </button>
          ))}
        </nav>
      </div>

      {/* Sidebar Footer Controls */}
      <div className="p-4 border-t border-slate-200">
        <button 
          id="logout-action-btn"
          onClick={onLogout}
          className="w-full flex items-center justify-center space-x-2 py-2.5 px-3 rounded-xl bg-slate-50 hover:bg-red-50 hover:text-red-600 hover:border-red-200 border border-slate-200 text-xs font-semibold text-slate-600 transition"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Exit Account</span>
        </button>
      </div>
    </aside>
  );
}
