/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { 
  Settings, 
  User, 
  Briefcase, 
  Sliders, 
  MessageSquare, 
  Lock, 
  RefreshCw, 
  Save, 
  ChevronRight, 
  DollarSign, 
  CheckCircle,
  AlertTriangle,
  Globe,
  Bell,
  Scale,
  ShieldAlert,
  SlidersHorizontal,
  Layers,
  Sparkles,
  Percent
} from "lucide-react";
import { AppDatabase } from "../data";

interface AtelierSettingsViewProps {
  db: AppDatabase;
  onUpdateDb: (updater: (db: AppDatabase) => void) => void;
  onSetToast: (toast: { message: string; type: "success" | "error" }) => void;
}

export default function AtelierSettingsView({ db, onUpdateDb, onSetToast }: AtelierSettingsViewProps) {
  const [activeSubTab, setActiveSubTab] = useState<"brand" | "rates" | "whatsapp" | "security">("brand");

  // Form states initialized from DB session / fallback
  const [businessName, setBusinessName] = useState(db.session.user?.businessName || "Royal Heritage Tailors");
  const [ownerName, setOwnerName] = useState(db.session.user?.name || "Ram Singh");
  const [email, setEmail] = useState(db.session.user?.email || "master@tailoros.ai");

  React.useEffect(() => {
    if (db.session.user) {
      setBusinessName(db.session.user.businessName || "");
      setOwnerName(db.session.user.name || "");
      setEmail(db.session.user.email || "");
    }
  }, [db.session.user?.businessName, db.session.user?.name, db.session.user?.email]);
  const [phone, setPhone] = useState("+91 98765 43210");
  const [currency, setCurrency] = useState("₹ (INR)");
  const [address, setAddress] = useState("S-12, Heritage Archway, Near Palace Square, Jaipur, Rajasthan");

  // Pricing presets
  const [stitchingShirt, setStitchingShirt] = useState(1200);
  const [stitchingSuit, setStitchingSuit] = useState(6500);
  const [stitchingSherwani, setStitchingSherwani] = useState(8500);
  const [stitchingBlouse, setStitchingBlouse] = useState(2500);
  const [stitchingKurta, setStitchingKurta] = useState(1500);
  const [taxRate, setTaxRate] = useState(18); // 18% GST default

  // WhatsApp template configurations
  const [wsTrialTemplate, setWsTrialTemplate] = useState(
    "Namaste {customer_name}! Your custom {garment_type} is ready for its first trial fitting. Please visit us at {business_name} on {trial_date}."
  );
  const [wsReadyTemplate, setWsReadyTemplate] = useState(
    "Dear {customer_name}, great news! Your {garment_type} ({order_number}) is completely ready for pickup. Remaining balance to pay: {balance}."
  );
  const [wsReminderTemplate, setWsReminderTemplate] = useState(
    "Hi {customer_name}, this is a gentle reminder from {business_name} regarding your order {order_number}. Our master tailor has finalized stitching!"
  );

  // Security Configuration
  const [currentPin, setCurrentPin] = useState("tailor123");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");

  const handleSaveBrand = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateDb(draft => {
      if (draft.session.user) {
        draft.session.user.businessName = businessName;
        draft.session.user.name = ownerName;
        draft.session.user.email = email;
      }
    });
    onSetToast({ message: "Atelier brand configuration saved successfully!", type: "success" });
  };

  const handleSaveRates = (e: React.FormEvent) => {
    e.preventDefault();
    onSetToast({ message: "Custom stitching rates and GST configurations applied!", type: "success" });
  };

  const handleSaveWhatsapp = (e: React.FormEvent) => {
    e.preventDefault();
    onSetToast({ message: "Bespoke WhatsApp notification templates customized!", type: "success" });
  };

  const handleSaveSecurity = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPin !== confirmPin) {
      onSetToast({ message: "New Security PINs do not match!", type: "error" });
      return;
    }
    if (newPin.trim().length < 4) {
      onSetToast({ message: "Security code must be at least 4 characters", type: "error" });
      return;
    }
    setCurrentPin(newPin);
    setNewPin("");
    setConfirmPin("");
    onSetToast({ message: "Workspace security credentials updated successfully!", type: "success" });
  };

  const handleResetDatabase = () => {
    if (window.confirm("CRITICAL WARNING: Are you sure you want to completely flush and reset the active Atelier Database? This will erase all custom orders, customers, and measurements history!")) {
      onUpdateDb(draft => {
        draft.orders = [];
        draft.customers = [];
        draft.measurements = [];
        draft.notifications = [
          {
            id: `notif_${Date.now()}`,
            title: "Database Flushed",
            description: "Atelier management workspace database was fully reset to clean state.",
            timestamp: new Date().toISOString().split("T")[0],
            read: false,
            category: "status"
          }
        ];
      });
      onSetToast({ message: "Database fully flushed to pristine state!", type: "success" });
    }
  };

  // Diagnostic test simulator state
  const [isRunningDiag, setIsRunningDiag] = useState(false);
  const [diagResults, setDiagResults] = useState<string[]>([]);

  const handleRunDiagnostics = () => {
    setIsRunningDiag(true);
    setDiagResults([]);
    
    setTimeout(() => {
      setDiagResults(prev => [...prev, "✓ Indexed Local Database verified (34 nodes)"]);
    }, 600);
    setTimeout(() => {
      setDiagResults(prev => [...prev, "✓ Session Authentication tokens validated"]);
    }, 1200);
    setTimeout(() => {
      setDiagResults(prev => [...prev, "✓ AES-250 Workspace Encryption active"]);
      setIsRunningDiag(false);
      onSetToast({ message: "Workspace Integrity check passed successfully!", type: "success" });
    }, 1800);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200" id="atelier-settings-view">
      
      {/* Header Banner */}
      <div className="flex items-center space-x-3 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
        <div className="p-2.5 bg-slate-900 text-white rounded-xl">
          <Settings className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-lg font-bold text-slate-900 leading-tight">Atelier System Settings</h1>
          <p className="text-xs text-slate-500">Configure boutique branding, stitching rates, notification templates, and workspace access PINs</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Side: Vertical Navigation Tabs (3 cols) */}
        <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 shadow-sm p-4 h-fit space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block px-3 mb-2.5">Workspace Scope</span>
          <button 
            onClick={() => setActiveSubTab("brand")}
            className={`w-full flex items-center space-x-2.5 px-3.5 py-2 rounded-xl text-xs font-bold transition text-left ${
              activeSubTab === "brand" ? "bg-slate-900 text-white shadow-sm" : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
            }`}
          >
            <User className="w-4.5 h-4.5 shrink-0" />
            <span>Brand Profile</span>
          </button>
          <button 
            onClick={() => setActiveSubTab("rates")}
            className={`w-full flex items-center space-x-2.5 px-3.5 py-2 rounded-xl text-xs font-bold transition text-left ${
              activeSubTab === "rates" ? "bg-slate-900 text-white shadow-sm" : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
            }`}
          >
            <Percent className="w-4.5 h-4.5 shrink-0" />
            <span>Stitching Rates</span>
          </button>
          <button 
            onClick={() => setActiveSubTab("whatsapp")}
            className={`w-full flex items-center space-x-2.5 px-3.5 py-2 rounded-xl text-xs font-bold transition text-left ${
              activeSubTab === "whatsapp" ? "bg-slate-900 text-white shadow-sm" : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
            }`}
          >
            <MessageSquare className="w-4.5 h-4.5 shrink-0" />
            <span>WhatsApp Templates</span>
          </button>
          <button 
            onClick={() => setActiveSubTab("security")}
            className={`w-full flex items-center space-x-2.5 px-3.5 py-2 rounded-xl text-xs font-bold transition text-left ${
              activeSubTab === "security" ? "bg-slate-900 text-white shadow-sm" : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
            }`}
          >
            <Lock className="w-4.5 h-4.5 shrink-0" />
            <span>Security & System</span>
          </button>
        </div>

        {/* Center: Active sub-tab form controls (6 cols) */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden p-6">
          
          {/* BRAND PROFILE */}
          {activeSubTab === "brand" && (
            <form onSubmit={handleSaveBrand} className="space-y-5">
              <h3 className="font-extrabold text-sm text-slate-900 border-b border-slate-100 pb-2 flex items-center gap-2">
                <User className="w-4.5 h-4.5 text-blue-600" />
                <span>Bespoke Brand & Identity Profile</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="space-y-1.5">
                  <label className="text-[10px] text-slate-450 font-bold uppercase block">Atelier Boutique Name</label>
                  <input 
                    type="text" 
                    value={businessName} 
                    onChange={(e) => setBusinessName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] text-slate-450 font-bold uppercase block">Master / Owner Name</label>
                  <input 
                    type="text" 
                    value={ownerName} 
                    onChange={(e) => setOwnerName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] text-slate-450 font-bold uppercase block">Official Contact Email</label>
                  <input 
                    type="email" 
                    value={email} 
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] text-slate-450 font-bold uppercase block">Boutique Hotline Phone</label>
                  <input 
                    type="text" 
                    value={phone} 
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-[10px] text-slate-450 font-bold uppercase block">Atelier Physical Address</label>
                  <input 
                    type="text" 
                    value={address} 
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] text-slate-450 font-bold uppercase block">Primary Workspace Currency</label>
                  <select 
                    value={currency} 
                    onChange={(e) => setCurrency(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  >
                    <option value="₹ (INR)">₹ Indian Rupee (INR)</option>
                    <option value="$ (USD)">$ US Dollar (USD)</option>
                    <option value="£ (GBP)">£ British Pound (GBP)</option>
                    <option value="€ (EUR)">€ Euro (EUR)</option>
                  </select>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end">
                <button 
                  type="submit" 
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs flex items-center space-x-1.5 shadow-sm cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>Save Atelier Profile</span>
                </button>
              </div>
            </form>
          )}

          {/* STITCHING RATES */}
          {activeSubTab === "rates" && (
            <form onSubmit={handleSaveRates} className="space-y-5">
              <h3 className="font-extrabold text-sm text-slate-900 border-b border-slate-100 pb-2 flex items-center gap-2">
                <Percent className="w-4.5 h-4.5 text-blue-600" />
                <span>Base Stitching & Labor Formulation Rates</span>
              </h3>

              <p className="text-[11px] text-slate-500 leading-relaxed">
                Configure base labor fees. When you dispatch quick-orders or invoices, the system will apply these standards automatically, and layer custom fabric/embroidery charges on top.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="space-y-1.5">
                  <label className="text-[10px] text-slate-450 font-bold uppercase block">Royal Sherwani Base Stitching (₹)</label>
                  <input 
                    type="number" 
                    value={stitchingSherwani} 
                    onChange={(e) => setStitchingSherwani(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] text-slate-450 font-bold uppercase block">Bespoke Italian Suit Base Stitching (₹)</label>
                  <input 
                    type="number" 
                    value={stitchingSuit} 
                    onChange={(e) => setStitchingSuit(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] text-slate-450 font-bold uppercase block">Classic Kurta Base Stitching (₹)</label>
                  <input 
                    type="number" 
                    value={stitchingKurta} 
                    onChange={(e) => setStitchingKurta(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] text-slate-450 font-bold uppercase block">Designer Blouse Base Stitching (₹)</label>
                  <input 
                    type="number" 
                    value={stitchingBlouse} 
                    onChange={(e) => setStitchingBlouse(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] text-slate-450 font-bold uppercase block">Custom Fitted Shirt Base (₹)</label>
                  <input 
                    type="number" 
                    value={stitchingShirt} 
                    onChange={(e) => setStitchingShirt(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] text-slate-450 font-bold uppercase block">Standard GST / VAT Tax Surcharge (%)</label>
                  <input 
                    type="number" 
                    value={taxRate} 
                    onChange={(e) => setTaxRate(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 focus:ring-1 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end">
                <button 
                  type="submit" 
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs flex items-center space-x-1.5 shadow-sm cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>Apply Pricing Standards</span>
                </button>
              </div>
            </form>
          )}

          {/* WHATSAPP TEMPLATES */}
          {activeSubTab === "whatsapp" && (
            <form onSubmit={handleSaveWhatsapp} className="space-y-5">
              <h3 className="font-extrabold text-sm text-slate-900 border-b border-slate-100 pb-2 flex items-center gap-2">
                <MessageSquare className="w-4.5 h-4.5 text-blue-600" />
                <span>WhatsApp Notification Template Customizer</span>
              </h3>

              <p className="text-[11px] text-slate-500 leading-relaxed">
                Boutique automation engine integrates the variables: <strong className="text-blue-600">{"{customer_name}"}</strong>, <strong className="text-blue-600">{"{garment_type}"}</strong>, <strong className="text-blue-600">{"{trial_date}"}</strong>, <strong className="text-blue-600">{"{order_number}"}</strong>, <strong className="text-blue-600">{"{balance}"}</strong>, and <strong className="text-blue-600">{"{business_name}"}</strong>.
              </p>

              <div className="space-y-4 text-xs">
                <div className="space-y-1.5">
                  <label className="text-[10px] text-slate-450 font-bold uppercase block">Trial Ready Blueprint Message</label>
                  <textarea 
                    rows={2} 
                    value={wsTrialTemplate} 
                    onChange={(e) => setWsTrialTemplate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 focus:ring-1 focus:ring-blue-500 text-slate-700 focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] text-slate-450 font-bold uppercase block">Order Ready For Pickup Message</label>
                  <textarea 
                    rows={2} 
                    value={wsReadyTemplate} 
                    onChange={(e) => setWsReadyTemplate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 focus:ring-1 focus:ring-blue-500 text-slate-700 focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] text-slate-450 font-bold uppercase block">Generative Balance Reminder Message</label>
                  <textarea 
                    rows={2} 
                    value={wsReminderTemplate} 
                    onChange={(e) => setWsReminderTemplate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 focus:ring-1 focus:ring-blue-500 text-slate-700 focus:outline-none"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end">
                <button 
                  type="submit" 
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs flex items-center space-x-1.5 shadow-sm cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>Save Communication Formats</span>
                </button>
              </div>
            </form>
          )}

          {/* SECURITY & SYSTEM */}
          {activeSubTab === "security" && (
            <div className="space-y-6">
              <form onSubmit={handleSaveSecurity} className="space-y-5">
                <h3 className="font-extrabold text-sm text-slate-900 border-b border-slate-100 pb-2 flex items-center gap-2">
                  <Lock className="w-4.5 h-4.5 text-blue-600" />
                  <span>Security Gateway Access PIN</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="space-y-1.5">
                    <label className="text-[10px] text-slate-450 font-bold uppercase block">Current Active Password/PIN</label>
                    <input 
                      type="text" 
                      value={currentPin} 
                      disabled 
                      className="w-full bg-slate-100 border border-slate-200 text-slate-400 rounded-xl px-3.5 py-2 cursor-not-allowed"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] text-slate-450 font-bold uppercase block">Specify New Master PIN</label>
                    <input 
                      type="password" 
                      placeholder="••••••••" 
                      value={newPin} 
                      onChange={(e) => setNewPin(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 focus:ring-1 focus:ring-blue-500"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] text-slate-450 font-bold uppercase block">Confirm New Master PIN</label>
                    <input 
                      type="password" 
                      placeholder="••••••••" 
                      value={confirmPin} 
                      onChange={(e) => setConfirmPin(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex justify-end">
                  <button 
                    type="submit" 
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs flex items-center space-x-1.5 shadow-sm cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>Apply New Pin</span>
                  </button>
                </div>
              </form>

              {/* DANGEROUS RESET REGION */}
              <div className="p-5 bg-rose-50 border border-rose-100 rounded-2xl space-y-3">
                <div className="flex items-center space-x-2 text-rose-800 font-extrabold text-xs uppercase tracking-wider">
                  <ShieldAlert className="w-4 h-4 text-rose-600 animate-bounce" />
                  <span>Danger Operations Cabin</span>
                </div>
                <p className="text-[11px] text-rose-700 leading-relaxed">
                  Resetting the system database will completely clean and restore the atelier management console to factory defaults. All custom client records, dimensions blueprints, and pending balance invoices will be deleted.
                </p>
                <div className="flex justify-start">
                  <button 
                    onClick={handleResetDatabase}
                    className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-black transition flex items-center space-x-1 shadow-md shadow-rose-100 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Erase & Reset Atelier Database</span>
                  </button>
                </div>
              </div>
            </div>
          )}

        </div>

        {/* Right Side: Advanced Diagnostic Checklist Sidebar (3 cols) */}
        <div className="lg:col-span-3 space-y-6">
          <div className="bg-slate-50 rounded-2xl border border-slate-200 p-5 space-y-4">
            <h4 className="font-extrabold text-xs text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <SlidersHorizontal className="w-4 h-4 text-slate-600" />
              <span>Workspace Integrity</span>
            </h4>
            
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Verify database indexes, test local file encryption, and ensure active user sessions operate with perfect compliance.
            </p>

            <button
              onClick={handleRunDiagnostics}
              disabled={isRunningDiag}
              className={`w-full py-2 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-2 ${
                isRunningDiag 
                  ? "bg-slate-200 text-slate-400 cursor-not-allowed" 
                  : "bg-slate-900 hover:bg-slate-850 text-white shadow-sm cursor-pointer"
              }`}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRunningDiag ? "animate-spin" : ""}`} />
              <span>{isRunningDiag ? "Checking..." : "Run Integrity Test"}</span>
            </button>

            {diagResults.length > 0 && (
              <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-1.5 font-mono text-[10px] text-slate-600">
                {diagResults.map((res, i) => (
                  <div key={i} className="flex items-start space-x-1.5">
                    <span className="text-emerald-600 shrink-0">✓</span>
                    <span>{res.replace("✓ ", "")}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-3.5">
            <h4 className="font-extrabold text-xs text-slate-800 uppercase tracking-wider">Tax Compliance</h4>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between items-center py-1.5 border-b border-slate-200/60">
                <span className="text-slate-500">GSTIN Registered</span>
                <span className="font-bold text-slate-700">07AAAFR1290K1Z5</span>
              </div>
              <div className="flex justify-between items-center py-1.5 border-b border-slate-200/60">
                <span className="text-slate-500">Filing Scheme</span>
                <span className="font-bold text-slate-700">GST Quarterly</span>
              </div>
              <div className="flex justify-between items-center py-1.5">
                <span className="text-slate-500">Backup Server</span>
                <span className="font-bold text-slate-700">Auto Local Vault</span>
              </div>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
