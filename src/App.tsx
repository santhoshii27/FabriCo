/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, FormEvent } from "react";
import { 
  Bell, 
  Menu, 
  X, 
  LogOut, 
  User, 
  Sparkles, 
  CheckCircle, 
  AlertTriangle, 
  Mail, 
  MessageCircle,
  HelpCircle,
  QrCode,
  ShieldAlert,
  FileText,
  Settings,
  Edit,
  Camera,
  ChevronDown,
  Eye,
  EyeOff,
  Loader2
} from "lucide-react";
import Sidebar from "./components/Sidebar";
import LandingPage from "./components/LandingPage";
import DashboardView from "./components/DashboardView";
import CustomersView from "./components/CustomersView";
import MeasurementsView from "./components/MeasurementsView";
import OrdersView from "./components/OrdersView";
import InvoicesView from "./components/InvoicesView";
import EmployeesView from "./components/EmployeesView";
import CalendarView from "./components/CalendarView";
import VoiceAssistant from "./components/VoiceAssistant";
import AnalyticsView from "./components/AnalyticsView";
import ProductionTrackerView from "./components/ProductionTrackerView";
import AtelierSettingsView from "./components/AtelierSettingsView";
import CustomerDashboardView from "./components/CustomerDashboardView";

import { getDatabase, saveDatabase, AppDatabase } from "./data";
import { ProductionStage, PaymentStatus, OrderPriority } from "./types";

export default function App() {
  const [db, setDb] = useState<AppDatabase>(() => getDatabase());
  const [activeTab, setActiveTab] = useState("dashboard");
  const [preSelectedCustId, setPreSelectedCustId] = useState<string | null>(null);

  const [darkMode, setDarkMode] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);

  // Authentication barrier states
  const [authTab, setAuthTab] = useState<"login" | "register" | "forgot">("login");
  const [authMode, setAuthMode] = useState<"owner" | "customer">("owner");
  const [loginEmail, setLoginEmail] = useState("owner@tailoros.ai");
  const [loginPass, setLoginPass] = useState("owner@123");
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPass, setRegPass] = useState("");
  const [regBusiness, setRegBusiness] = useState("");
  const [authError, setAuthError] = useState("");

  // Modern secure auth auxiliary states
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [otpLoading, setOtpLoading] = useState(false);
  const [otpSuccess, setOtpSuccess] = useState(false);

  // Resend countdown timer
  useEffect(() => {
    if (resendCooldown > 0) {
      const timer = setInterval(() => {
        setResendCooldown(prev => prev - 1);
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [resendCooldown]);

  // Sync customers database to auth backend on startup and changes
  useEffect(() => {
    if (db.customers && db.customers.length > 0) {
      fetch("/api/auth/sync-customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customers: db.customers })
      })
      .then(res => res.json())
      .then(data => console.log("Customers synchronized with backend:", data.count))
      .catch(err => console.error("Error syncing customers:", err));
    }
  }, [db.customers]);

  // Session validation at startup
  useEffect(() => {
    const token = localStorage.getItem("tailoros_session_token");
    if (token) {
      fetch("/api/auth/validate-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      })
      .then(async (res) => {
        const data = await res.json();
        if (res.ok && data.success) {
          updateDb((draft) => {
            draft.session.user = data.user;
          });
        } else {
          localStorage.removeItem("tailoros_session_token");
          updateDb((draft) => {
            draft.session.user = null;
          });
        }
      })
      .catch(() => {
        // Fallback to null to enforce login on network failure
        updateDb((draft) => {
          draft.session.user = null;
        });
      });
    } else {
      updateDb((draft) => {
        draft.session.user = null;
      });
    }
  }, []);

  // Customer OTP login states
  const [customerPhoneOrEmail, setCustomerPhoneOrEmail] = useState("");
  const [showCustomerOtpInput, setShowCustomerOtpInput] = useState(false);
  const [customerOtpInput, setCustomerOtpInput] = useState("");
  const [customerOtpCorrect, setCustomerOtpCorrect] = useState("");
  const [otpCustomer, setOtpCustomer] = useState<any | null>(null);

  // Global notifications dropdown state
  const [showNotifMenu, setShowNotifMenu] = useState(false);

  // Top-right Profile Menu & Edit Profile Modal States
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showEditProfileModal, setShowEditProfileModal] = useState(false);
  const [editProfileName, setEditProfileName] = useState("");
  const [editProfileBusiness, setEditProfileBusiness] = useState("");
  const [editProfileRole, setEditProfileRole] = useState("");
  const [editProfileEmail, setEditProfileEmail] = useState("");
  const [editProfileLogo, setEditProfileLogo] = useState("");

  // Toast systems
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  // Quick Global Drawers states
  const [globalQuickOrderOpen, setGlobalQuickOrderOpen] = useState(false);
  const [globalQuickCustomerOpen, setGlobalQuickCustomerOpen] = useState(false);

  // Quick form states
  const [quickCustName, setQuickCustName] = useState("");
  const [quickCustPhone, setQuickCustPhone] = useState("+91 ");
  const [quickCustEmail, setQuickCustEmail] = useState("");
  
  const [quickOrderCust, setQuickOrderCust] = useState("");
  const [quickOrderTailor, setQuickOrderTailor] = useState("");
  const [quickOrderAmt, setQuickOrderAmt] = useState("");

  // Persist DB state changes
  const updateDb = (updater: (db: AppDatabase) => void) => {
    setDb((prev) => {
      const copy = JSON.parse(JSON.stringify(prev)) as AppDatabase;
      updater(copy);
      saveDatabase(copy);
      return copy;
    });
  };

  // Toast timer logic
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  // Handle Logins
  const handleLoginSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!loginEmail || !loginPass) {
      setAuthError("Please specify correct email & security credentials.");
      return;
    }
    setAuthError("");
    setOtpLoading(true);

    try {
      const res = await fetch("/api/auth/owner-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail.trim(), password: loginPass }),
      });

      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || "Invalid username or password.");
        setLoginPass(""); // Clear password field after failed login
        return;
      }

      updateDb((draft) => {
        draft.session.user = data.user;
      });
      localStorage.setItem("tailoros_session_token", data.token);
      setToast({ message: "Welcome back! Connected to Atelier Vault.", type: "success" });
      setShowAuthModal(false);
    } catch (err) {
      setAuthError("Invalid username or password.");
      setLoginPass(""); // Clear password field after failed login
    } finally {
      setOtpLoading(false);
    }
  };

  const handleCustomerRequestOtp = async (e: FormEvent) => {
    e.preventDefault();
    if (!customerPhoneOrEmail.trim()) {
      setAuthError("Please specify registered phone or email contact.");
      return;
    }
    setAuthError("");
    setOtpLoading(true);

    try {
      const res = await fetch("/api/auth/request-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ emailOrPhone: customerPhoneOrEmail.trim() }),
      });

      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || "Unable to send verification code. Please try again.");
        return;
      }

      setShowCustomerOtpInput(true);
      setResendCooldown(60);
      setToast({ message: "Verification code sent to your registered contact!", type: "success" });
    } catch (err) {
      setAuthError("Unable to send verification code. Please try again.");
    } finally {
      setOtpLoading(false);
    }
  };

  const handleCustomerVerifyOtp = async (e: FormEvent) => {
    e.preventDefault();
    if (!customerOtpInput.trim() || customerOtpInput.trim().length !== 6) {
      setAuthError("Please enter the correct 6-digit verification code.");
      return;
    }
    setAuthError("");
    setOtpLoading(true);

    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          emailOrPhone: customerPhoneOrEmail.trim(),
          otp: customerOtpInput.trim()
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || "Incorrect OTP. Please try again.");
        return;
      }

      setOtpSuccess(true);
      setTimeout(() => {
        updateDb((draft) => {
          draft.session.user = data.user;
        });
        localStorage.setItem("tailoros_session_token", data.token);
        setToast({ message: `Welcome back, ${data.user.name}!`, type: "success" });
        setShowAuthModal(false);
        // Reset states
        setCustomerPhoneOrEmail("");
        setShowCustomerOtpInput(false);
        setCustomerOtpInput("");
        setOtpSuccess(false);
      }, 1200);

    } catch (err) {
      setAuthError("Unable to verify code. Please try again.");
    } finally {
      setOtpLoading(false);
    }
  };

  const handleRegisterSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!regName || !regEmail || !regPass || !regBusiness) {
      setAuthError("All registration fields are required to secure your workspace.");
      return;
    }
    setAuthError("");

    updateDb((draft) => {
      draft.session.user = {
        name: regName,
        email: regEmail,
        businessName: regBusiness,
        logoUrl: "👑",
        role: "Master Tailor"
      };
    });
    setToast({ message: "Atelier Vault successfully deployed! Welcome.", type: "success" });
  };

  const handleForgotPassword = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setToast({ message: "Security reset parameters dispatched to registered email.", type: "success" });
    setAuthTab("login");
  };

  const handleLogout = async () => {
    const token = localStorage.getItem("tailoros_session_token");
    if (token) {
      try {
        await fetch("/api/auth/logout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token }),
        });
      } catch (err) {
        console.error("Logout error:", err);
      }
    }
    localStorage.removeItem("tailoros_session_token");
    updateDb((draft) => {
      draft.session.user = null;
    });
    setActiveTab("dashboard");
    setToast({ message: "Logged out. Workspace encrypted.", type: "success" });
  };

  const openEditProfile = () => {
    if (db.session.user) {
      setEditProfileName(db.session.user.name || "");
      setEditProfileBusiness(db.session.user.businessName || "");
      setEditProfileRole(db.session.user.role || "Master Tailor");
      setEditProfileEmail(db.session.user.email || "");
      setEditProfileLogo(db.session.user.logoUrl || "👑");
    }
    setShowEditProfileModal(true);
    setShowProfileMenu(false);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editProfileName || !editProfileBusiness) {
      setToast({ message: "Full Name and Brand Name are required.", type: "error" });
      return;
    }
    updateDb((draft) => {
      if (draft.session.user) {
        draft.session.user.name = editProfileName;
        draft.session.user.businessName = editProfileBusiness;
        draft.session.user.role = editProfileRole;
        draft.session.user.email = editProfileEmail;
        draft.session.user.logoUrl = editProfileLogo;
      }
    });
    setToast({ message: "Atelier profile updated successfully!", type: "success" });
    setShowEditProfileModal(false);
  };

  // Quick actions
  const handleSaveQuickCustomer = () => {
    if (!quickCustName || !quickCustPhone) {
      setToast({ message: "Client name and contact phone required.", type: "error" });
      return;
    }
    const newId = `c_${Date.now()}`;
    updateDb((draft) => {
      draft.customers.unshift({
        id: newId,
        name: quickCustName,
        phone: quickCustPhone,
        email: quickCustEmail || `${quickCustName.toLowerCase().replace(/\s+/g, "")}@gmail.com`,
        address: "New Delhi, India",
        birthday: "1995-05-15",
        customerSince: new Date().toISOString().split("T")[0],
        favoriteStyle: "Classic Suit",
        favoriteFabric: "Cashmere Wool",
        preferredFit: "Regular Fit",
        tags: ["New"],
        notes: "Quick registered client",
        lifetimeSpending: 0
      });
    });
    setQuickCustName("");
    setQuickCustPhone("+91 ");
    setQuickCustEmail("");
    setGlobalQuickCustomerOpen(false);
    setToast({ message: "New client registered successfully!", type: "success" });
  };

  const handleSaveQuickOrder = () => {
    if (!quickOrderCust || !quickOrderTailor || !quickOrderAmt) {
      setToast({ message: "Choose client, tailor, and specify pricing amount.", type: "error" });
      return;
    }
    const tot = parseFloat(quickOrderAmt);
    const nextId = `o_${Date.now()}`;
    const nextOrderNum = `TOS-${2300 - db.orders.length}`;

    updateDb((draft) => {
      draft.orders.unshift({
        id: nextId,
        customerId: quickOrderCust,
        orderNumber: nextOrderNum,
        priority: OrderPriority.MEDIUM,
        status: ProductionStage.ORDER_CREATED,
        trialDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
        deliveryDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
        assignedTailorId: quickOrderTailor,
        notes: "Bespoke quick checkout order",
        totalAmount: tot,
        advancePaid: 0,
        paymentStatus: PaymentStatus.UNPAID,
        qrCode: `QR-ORD-${nextId}-${nextOrderNum}`,
        timeline: [{ stage: ProductionStage.ORDER_CREATED, timestamp: new Date().toISOString().split("T")[0], updatedBy: "Quick System" }],
        undoStack: []
      });

      draft.invoices.unshift({
        id: `inv_${Date.now()}`,
        invoiceNumber: `INV-${3000 + draft.invoices.length}`,
        date: new Date().toISOString().split("T")[0],
        dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
        orderId: nextId,
        customerId: quickOrderCust,
        subtotal: Math.floor(tot / 1.18),
        tax: tot - Math.floor(tot / 1.18),
        total: tot,
        paid: 0,
        balance: tot,
        status: "Unpaid"
      });
    });

    setQuickOrderCust("");
    setQuickOrderTailor("");
    setQuickOrderAmt("");
    setGlobalQuickOrderOpen(false);
    setToast({ message: `Order ${nextOrderNum} registered in queue!`, type: "success" });
  };

  const handleNavigationWithArg = (tab: string, customerId?: string) => {
    if (customerId) {
      setPreSelectedCustId(customerId);
    } else {
      setPreSelectedCustId(null);
    }
    setActiveTab(tab);
  };

  // Render routing views
  const renderView = () => {
    switch (activeTab) {
      case "landing":
        return <LandingPage onLaunchDemo={() => setActiveTab("dashboard")} />;
      case "dashboard":
        return (
          <DashboardView 
            db={db} 
            onNavigate={setActiveTab} 
            onOpenQuickOrder={() => setGlobalQuickOrderOpen(true)}
            onOpenQuickCustomer={() => setGlobalQuickCustomerOpen(true)}
            darkMode={false}
          />
        );
      case "customers":
        return (
          <CustomersView 
            db={db} 
            onUpdateDb={updateDb} 
            onNavigate={handleNavigationWithArg}
            onSetToast={setToast}
          />
        );
      case "measurements":
        return (
          <MeasurementsView 
            db={db} 
            onUpdateDb={updateDb} 
            onSetToast={setToast}
            preSelectedCustomerId={preSelectedCustId}
          />
        );
      case "orders":
        return (
          <OrdersView 
            db={db} 
            onUpdateDb={updateDb} 
            onSetToast={setToast}
          />
        );
      case "payments":
        return (
          <InvoicesView 
            db={db} 
            onUpdateDb={updateDb} 
            onSetToast={setToast}
          />
        );
      case "employees":
        return (
          <EmployeesView 
            db={db} 
            onUpdateDb={updateDb} 
            onSetToast={setToast}
          />
        );
      case "calendar":
        return (
          <CalendarView 
            db={db} 
            onUpdateDb={updateDb} 
            onSetToast={setToast}
            onOpenQuickOrder={() => setGlobalQuickOrderOpen(true)}
          />
        );
      case "production":
        return (
          <ProductionTrackerView 
            db={db} 
            onUpdateDb={updateDb} 
            onSetToast={setToast}
            onNavigate={setActiveTab}
          />
        );
      case "analytics":
        return (
          <AnalyticsView 
            db={db} 
            onSetToast={setToast}
          />
        );
      case "settings":
        return (
          <AtelierSettingsView 
            db={db} 
            onUpdateDb={updateDb} 
            onSetToast={setToast}
          />
        );
      default:
        return <DashboardView db={db} onNavigate={setActiveTab} onOpenQuickOrder={() => setGlobalQuickOrderOpen(true)} onOpenQuickCustomer={() => setGlobalQuickCustomerOpen(true)} darkMode={false} />;
    }
  };

  // AUTHENTICATION BARRIER SCREEN
  if (!db.session.user) {
    return (
      <div className="relative min-h-screen" id="landing-flow-wrapper">
        <LandingPage 
          onSignIn={() => { setAuthTab("login"); setAuthError(""); setShowAuthModal(true); }}
          onSignUp={() => { setAuthTab("register"); setAuthError(""); setShowAuthModal(true); }}
        />

        {showAuthModal && (
          <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto" id="auth-screen-container">
            <div className="bg-slate-950 border border-slate-800 p-8 rounded-3xl w-full max-w-md shadow-2xl relative my-8">
              {/* Close Button */}
              <button
                onClick={() => setShowAuthModal(false)}
                className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-900 transition"
                title="Back to Landing Page"
              >
                <X className="w-5 h-5" />
              </button>

              {/* Logo Title */}
              <div className="flex flex-col items-center text-center mb-6">
                <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center mb-3 shadow-lg shadow-indigo-600/25">
                  <Sparkles className="w-6 h-6 text-white" />
                </div>
                <h1 className="text-xl font-black text-white tracking-tight">FabriCo AI</h1>
                <span className="text-xs text-slate-400 mt-1">Secure Atelier Management Workspace</span>
              </div>

              {/* Form tab selector */}
              {authTab === "login" && (
                <div className="flex bg-slate-900 p-1 rounded-xl mb-6 border border-slate-800">
                  <button
                    type="button"
                    onClick={() => { setAuthMode("owner"); setAuthError(""); }}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition ${
                      authMode === "owner" ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-white"
                    }`}
                  >
                    Atelier Owner
                  </button>
                  <button
                    type="button"
                    onClick={() => { setAuthMode("customer"); setAuthError(""); }}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition ${
                      authMode === "customer" ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-white"
                    }`}
                  >
                    Customer Portal
                  </button>
                </div>
              )}

              {authTab === "register" && (
                <div className="flex bg-slate-900 p-1 rounded-xl mb-6 border border-slate-800">
                  <button
                    type="button"
                    className="flex-1 py-1.5 rounded-lg text-xs font-bold bg-indigo-650 text-white"
                  >
                    Register Atelier
                  </button>
                </div>
              )}

              {authError && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center gap-2 mb-5">
                  <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>{authError}</span>
                </div>
              )}

              {/* Form renders */}
              {authTab === "login" && authMode === "owner" && (
                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Tailor / Admin Email</label>
                    <input
                      type="email"
                      required
                      placeholder="owner@tailoros.ai"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-indigo-500 transition"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Security PIN / Password</label>
                    <div className="relative">
                      <input
                        type={showPassword ? "text" : "password"}
                        required
                        placeholder="••••••••"
                        value={loginPass}
                        onChange={(e) => setLoginPass(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-3.5 pr-10 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-indigo-500 transition font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-350 transition"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <div className="flex justify-between items-center text-[11px] pt-1 select-none">
                    <label className="flex items-center gap-1.5 cursor-pointer text-slate-450 hover:text-slate-300">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="rounded border-slate-800 bg-slate-950 text-indigo-600 focus:ring-0 focus:ring-offset-0 w-3.5 h-3.5 transition"
                      />
                      Remember me
                    </label>
                    <button type="button" onClick={() => setAuthTab("forgot")} className="text-indigo-400 hover:underline">Forgot PIN?</button>
                  </div>
                  <button
                    type="submit"
                    disabled={otpLoading}
                    className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-750 text-white font-bold rounded-xl text-xs transition shadow-lg shadow-indigo-600/15 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {otpLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-white" />
                        Verifying Credentials...
                      </>
                    ) : (
                      "Unlock Workspace"
                    )}
                  </button>
                </form>
              )}

              {authTab === "login" && authMode === "customer" && (
                <div className="space-y-4">
                  {!showCustomerOtpInput ? (
                    <form onSubmit={handleCustomerRequestOtp} className="space-y-4">
                      <p className="text-[11px] text-slate-400 leading-relaxed mb-1">
                        Enter your registered email address from your boutique customer file to receive a secure login verification code.
                      </p>
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Registered Email</label>
                        <input
                          type="email"
                          required
                          value={customerPhoneOrEmail}
                          onChange={(e) => setCustomerPhoneOrEmail(e.target.value)}
                          placeholder="e.g. customer@example.com"
                          className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-indigo-500 transition"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={otpLoading}
                        className="w-full py-2.5 bg-indigo-650 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs transition shadow-lg flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {otpLoading ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin text-white" />
                            Dispatching Security Key...
                          </>
                        ) : (
                          "Request Security OTP"
                        )}
                      </button>

                      {/* Click to Pre-fill / Quick test Demo Accounts */}
                      {db.customers.length > 0 && (
                        <div className="mt-4 pt-4 border-t border-slate-900/60 hidden">
                          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-2">Select Active Customer Contact</span>
                          <div className="flex flex-col gap-2 max-h-40 overflow-y-auto pr-1">
                            {db.customers.slice(0, 3).map((cust) => (
                              <button
                                key={cust.id}
                                type="button"
                                onClick={() => {
                                  setCustomerPhoneOrEmail(cust.email || cust.phone);
                                  setAuthError("");
                                }}
                                className="w-full text-left p-2.5 bg-slate-900/40 border border-slate-850 hover:border-indigo-500 rounded-xl transition flex items-center justify-between"
                              >
                                <div>
                                  <span className="text-xs font-bold text-slate-200 block">{cust.name}</span>
                                  <span className="text-[10px] text-slate-400 block font-mono mt-0.5">{cust.email || cust.phone}</span>
                                </div>
                                <span className="text-[9px] text-indigo-400 bg-indigo-950/50 border border-indigo-900/30 px-2 py-0.5 rounded font-black uppercase shrink-0">Use Contact</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </form>
                  ) : (
                    <form onSubmit={handleCustomerVerifyOtp} className="space-y-4">
                      {otpSuccess ? (
                        <div className="p-5 bg-emerald-950/40 border border-emerald-900/40 rounded-xl text-center space-y-2 animate-pulse">
                          <CheckCircle className="w-10 h-10 text-emerald-400 mx-auto" />
                          <h4 className="text-xs font-bold text-emerald-400">Security Access Verified</h4>
                          <p className="text-[10px] text-slate-400">Loading your personalized Customer Portal...</p>
                        </div>
                      ) : (
                        <>
                          <div className="p-3 bg-indigo-950/40 border border-indigo-900/40 rounded-xl text-[11px] text-indigo-300">
                            <span>A secure 6-digit verification code has been dispatched to <strong>{customerPhoneOrEmail}</strong>.</span>
                            <div className="mt-1.5 text-[10px] text-slate-400 leading-normal font-sans">
                              Check your active email/SMS inbox, or view the <strong>Node.js terminal console logs</strong> for the secure verification key!
                            </div>
                          </div>
                          <div>
                            <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">6-Digit Verification Code</label>
                            <input
                              type="text"
                              required
                              maxLength={6}
                              value={customerOtpInput}
                              onChange={(e) => setCustomerOtpInput(e.target.value)}
                              placeholder="e.g. 123456"
                              className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white text-center tracking-widest focus:outline-none focus:ring-1 focus:ring-indigo-500 font-bold font-mono"
                            />
                          </div>
                          <button
                            type="submit"
                            disabled={otpLoading}
                            className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition shadow-lg flex items-center justify-center gap-2 disabled:opacity-50"
                          >
                            {otpLoading ? (
                              <>
                                <Loader2 className="w-4 h-4 animate-spin text-white" />
                                Authenticating Session...
                              </>
                            ) : (
                              "Verify & Access Portal"
                            )}
                          </button>
                          
                          <div className="flex justify-between items-center text-[10px] pt-1">
                            <button
                              type="button"
                              disabled={resendCooldown > 0}
                              onClick={handleCustomerRequestOtp}
                              className="text-indigo-400 hover:underline disabled:text-slate-500 disabled:no-underline font-semibold"
                            >
                              {resendCooldown > 0 ? `Resend code in ${resendCooldown}s` : "Resend code"}
                            </button>
                            <button 
                              type="button" 
                              onClick={() => {
                                setShowCustomerOtpInput(false);
                                setCustomerOtpInput("");
                                setAuthError("");
                              }}
                              className="text-slate-400 hover:text-slate-350"
                            >
                              Change identifier
                            </button>
                          </div>
                        </>
                      )}
                    </form>
                  )}
                </div>
              )}

              {authTab === "register" && (
                <form onSubmit={(e) => { handleRegisterSubmit(e); setShowAuthModal(false); }} className="space-y-4">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Owner Full Name</label>
                    <input
                      type="text"
                      placeholder="Master Ram Singh"
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Boutique/Atelier Brand Name</label>
                    <input
                      type="text"
                      placeholder="Royal Heritage Tailors"
                      value={regBusiness}
                      onChange={(e) => setRegBusiness(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Email Address</label>
                    <input
                      type="email"
                      placeholder="owner@boutique.com"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Security Password</label>
                    <input
                      type="password"
                      placeholder="••••••••"
                      value={regPass}
                      onChange={(e) => setRegPass(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white"
                    />
                  </div>
                  <button type="submit" className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-750 text-white font-bold rounded-xl text-xs transition shadow-lg">
                    Deploy Workspace
                  </button>
                </form>
              )}

              {authTab === "forgot" && (
                <form onSubmit={handleForgotPassword} className="space-y-4">
                  <p className="text-xs text-slate-400 leading-relaxed">Specify your workspace email address to dispatch security verification keys.</p>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Workspace Email</label>
                    <input
                      type="email"
                      required
                      placeholder="owner@tailoros.ai"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => setAuthTab("login")} className="flex-1 py-2 bg-slate-900 hover:bg-slate-850 text-slate-400 rounded-xl text-xs">Back</button>
                    <button type="submit" className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs">Reset Access PIN</button>
                  </div>
                </form>
              )}

            </div>
          </div>
        )}
      </div>
    );
  }

  // CUSTOMER DASHBOARD REDIRECT INTERCEPT
  if (db.session.user && db.session.user.role === "customer") {
    return (
      <CustomerDashboardView
        db={db}
        customerId={db.session.user.customerId!}
        onLogout={handleLogout}
        onSetToast={setToast}
        onUpdateDb={updateDb}
      />
    );
  }

  // CORE APPLICATION SHELL (AFTER AUTHENTICATION)
  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] font-sans flex select-none" id="core-app-shell">
      
      {/* Sidebar navigation */}
      <Sidebar 
        currentTab={activeTab} 
        setCurrentTab={setActiveTab} 
        db={db}
        onLogout={handleLogout}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        
        {/* Upper Header banner with global alerts & notifications */}
        <header className="bg-white border-b border-slate-200 h-16 px-6 flex items-center justify-between shrink-0 sticky top-0 z-30">
          <div className="flex items-center space-x-2.5">
            <span className="w-2.5 h-2.5 bg-blue-600 rounded-full animate-pulse"></span>
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Atelier Core Node Active</span>
          </div>

          <div className="flex items-center space-x-4">
            
            {/* Quick Actions indicator */}
            <div className="hidden sm:flex items-center space-x-2">
              <button 
                id="header-quick-cust"
                onClick={() => setGlobalQuickCustomerOpen(true)}
                className="px-2.5 py-1 text-[10px] font-bold uppercase text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition"
              >
                + Client
              </button>
              <button 
                id="header-quick-ord"
                onClick={() => setGlobalQuickOrderOpen(true)}
                className="px-2.5 py-1 text-[10px] font-bold uppercase text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition"
              >
                + Order
              </button>
            </div>

            {/* Notifications Alert Dropdown */}
            <div className="relative">
              <button 
                id="header-notif-bell"
                onClick={() => setShowNotifMenu(!showNotifMenu)}
                className="p-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-500 hover:text-slate-900 relative transition"
              >
                <Bell className="w-4 h-4" />
                {db.notifications.filter(n => !n.read).length > 0 && (
                  <span className="absolute top-[-2px] right-[-2px] w-2.5 h-2.5 bg-rose-500 rounded-full border border-white"></span>
                )}
              </button>

              {/* Dropdown Menu */}
              {showNotifMenu && (
                <div className="absolute right-0 mt-2 bg-white border border-slate-200 rounded-2xl w-80 shadow-2xl z-50 p-4 animate-in fade-in slide-in-from-top-2 duration-150 text-xs">
                  <div className="flex justify-between items-center border-b border-slate-100 pb-2 mb-3">
                    <span className="font-extrabold text-slate-800">Operational Alerts</span>
                    <button 
                      onClick={() => updateDb(draft => { draft.notifications.forEach(n => n.read = true); })}
                      className="text-[10px] text-indigo-600 font-semibold hover:underline"
                    >
                      Mark all read
                    </button>
                  </div>

                  <div className="space-y-3 max-h-64 overflow-y-auto">
                    {db.notifications.length > 0 ? (
                      db.notifications.map((notif) => (
                        <div key={notif.id} className={`p-2.5 rounded-xl border ${notif.read ? "bg-white border-slate-100" : "bg-indigo-50/40 border-indigo-100"} transition`}>
                          <span className="font-bold text-slate-800 block">{notif.title}</span>
                          <p className="text-[10px] text-slate-500 mt-0.5">{notif.description}</p>
                          <div className="flex gap-2 mt-2">
                            <button 
                              onClick={() => {
                                setToast({ message: "WhatsApp draft copied to clipboard!", type: "success" });
                                setShowNotifMenu(false);
                              }}
                              className="text-[9px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded"
                            >
                              WhatsApp
                            </button>
                            <button 
                              onClick={() => {
                                setToast({ message: "Alert email template dispatch successful!", type: "success" });
                                setShowNotifMenu(false);
                              }}
                              className="text-[9px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded"
                            >
                              Dispatch Email
                            </button>
                          </div>
                        </div>
                      ))
                    ) : (
                      <span className="text-slate-400 block text-center py-4">No pending alerts</span>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Dynamic, Interactive Profile Avatar & Dropdown */}
            <div className="relative border-l border-slate-200 pl-4" id="profile-container">
              <button 
                id="header-profile-btn"
                onClick={() => setShowProfileMenu(!showProfileMenu)}
                className="flex items-center space-x-2.5 p-1 px-2 rounded-xl hover:bg-slate-50 transition text-left cursor-pointer"
              >
                {/* Avatar Display */}
                {db.session.user?.logoUrl && db.session.user.logoUrl.startsWith("http") ? (
                  <img 
                    src={db.session.user.logoUrl} 
                    alt="profile" 
                    className="w-8 h-8 rounded-full object-cover border-2 border-indigo-100 shadow-sm" 
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex items-center justify-center font-extrabold text-sm shadow-sm">
                    {db.session.user?.logoUrl ? db.session.user.logoUrl : (db.session.user?.name ? db.session.user.name.charAt(0).toUpperCase() : "M")}
                  </div>
                )}
                
                <div className="hidden md:block text-left">
                  <span className="font-bold text-xs text-slate-800 block truncate max-w-[120px]">
                    {db.session.user?.name || "Ram Singh"}
                  </span>
                  <span className="text-[10px] text-slate-400 block mt-0.5 font-medium truncate max-w-[120px]">
                    {db.session.user?.role || "Master Tailor"}
                  </span>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
              </button>

              {/* Profile Dropdown Menu */}
              {showProfileMenu && (
                <div 
                  className="absolute right-0 mt-2 bg-white border border-slate-200 rounded-2xl w-64 shadow-2xl z-50 p-3.5 animate-in fade-in slide-in-from-top-2 duration-150"
                  id="profile-dropdown-menu"
                >
                  {/* Account Summary Header */}
                  <div className="border-b border-slate-100 pb-3 mb-2.5">
                    <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider block">
                      {db.session.user?.businessName || "Royal Heritage Tailors"}
                    </span>
                    <span className="font-bold text-slate-800 text-sm block mt-0.5 truncate">
                      {db.session.user?.name || "Ram Singh"}
                    </span>
                    <span className="text-[10px] text-slate-400 block mt-0.5 truncate">
                      {db.session.user?.email || "master@tailoros.ai"}
                    </span>
                  </div>

                  {/* Actions list */}
                  <div className="space-y-1">
                    <button
                      onClick={openEditProfile}
                      className="w-full flex items-center space-x-2.5 px-3 py-2 text-xs font-semibold text-slate-700 hover:text-indigo-600 hover:bg-indigo-50/65 rounded-xl transition text-left cursor-pointer"
                    >
                      <Edit className="w-4 h-4 text-slate-400" />
                      <span>Edit Atelier Profile</span>
                    </button>
                    <button
                      onClick={() => {
                        setActiveTab("settings");
                        setShowProfileMenu(false);
                      }}
                      className="w-full flex items-center space-x-2.5 px-3 py-2 text-xs font-semibold text-slate-700 hover:text-indigo-600 hover:bg-indigo-50/65 rounded-xl transition text-left cursor-pointer"
                    >
                      <Settings className="w-4 h-4 text-slate-400" />
                      <span>Atelier Settings</span>
                    </button>
                    <div className="border-t border-slate-100 my-1.5"></div>
                    <button
                      onClick={() => {
                        setShowProfileMenu(false);
                        handleLogout();
                      }}
                      className="w-full flex items-center space-x-2.5 px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 rounded-xl transition text-left cursor-pointer"
                    >
                      <LogOut className="w-4 h-4 text-rose-500" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

          </div>
        </header>

        {/* View container wrap */}
        <main className="flex-1 p-6 overflow-y-auto">
          {renderView()}
        </main>

      </div>

      {/* GLOBAL FLOATING VOICE ASSISTANT */}
      <VoiceAssistant 
        db={db}
        onNavigate={setActiveTab} 
        onOpenQuickOrder={() => setGlobalQuickOrderOpen(true)}
        onOpenQuickCustomer={() => setGlobalQuickCustomerOpen(true)}
        onSetToast={setToast}
      />

      {/* GLOBAL TOAST NOTIFICATION POPUP */}
      {toast && (
        <div className="fixed bottom-6 left-6 z-50 bg-slate-950/95 border border-slate-800 text-white px-4.5 py-3 rounded-2xl flex items-center space-x-3 shadow-2xl animate-in slide-in-from-bottom-6 duration-200">
          <span className={`p-1 rounded-lg ${toast.type === "success" ? "bg-emerald-500/10 text-emerald-400" : "bg-rose-500/10 text-rose-400"}`}>
            {toast.type === "success" ? <CheckCircle className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
          </span>
          <span className="text-xs font-semibold tracking-tight">{toast.message}</span>
        </div>
      )}

      {/* GLOBAL QUICK ACTION: Create Customer Modal */}
      {globalQuickCustomerOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 border border-slate-150 shadow-2xl relative">
            <button onClick={() => setGlobalQuickCustomerOpen(false)} className="absolute top-4 right-4 p-1 text-slate-400 hover:text-slate-600 transition">
              <X className="w-4.5 h-4.5" />
            </button>
            <h3 className="font-bold text-sm text-slate-950 mb-3.5 flex items-center gap-2">
              <User className="w-5 h-5 text-indigo-600" />
              <span>Quick Register Client</span>
            </h3>

            <div className="space-y-4 text-xs">
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Full Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Anand Sen"
                  value={quickCustName}
                  onChange={(e) => setQuickCustName(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Phone Number *</label>
                <input
                  type="text"
                  value={quickCustPhone}
                  onChange={(e) => setQuickCustPhone(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Email Address</label>
                <input
                  type="email"
                  placeholder="anand@gmail.com"
                  value={quickCustEmail}
                  onChange={(e) => setQuickCustEmail(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2.5 mt-5 border-t border-slate-150 pt-4">
              <button onClick={() => setGlobalQuickCustomerOpen(false)} className="px-4 py-2 bg-slate-50 text-slate-600 rounded-xl text-xs font-semibold">Cancel</button>
              <button onClick={handleSaveQuickCustomer} className="px-4.5 py-2 bg-indigo-600 text-white font-bold rounded-xl text-xs">Add Client</button>
            </div>
          </div>
        </div>
      )}

      {/* GLOBAL QUICK ACTION: Create Order Modal */}
      {globalQuickOrderOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 border border-slate-150 shadow-2xl relative">
            <button onClick={() => setGlobalQuickOrderOpen(false)} className="absolute top-4 right-4 p-1 text-slate-400 hover:text-slate-600 transition">
              <X className="w-4.5 h-4.5" />
            </button>
            <h3 className="font-bold text-sm text-slate-950 mb-3.5 flex items-center gap-2">
              <FileText className="w-5 h-5 text-indigo-600" />
              <span>Quick Create Custom Order</span>
            </h3>

            <div className="space-y-4 text-xs">
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Select Client *</label>
                <select
                  value={quickOrderCust}
                  onChange={(e) => setQuickOrderCust(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-white"
                >
                  <option value="">-- Choose Customer --</option>
                  {db.customers.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Assign Master Seamstress *</label>
                <select
                  value={quickOrderTailor}
                  onChange={(e) => setQuickOrderTailor(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-white"
                >
                  <option value="">-- Choose Tailor --</option>
                  {db.employees.map(e => (
                    <option key={e.id} value={e.id}>{e.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Bespoke Pricing Amount (₹ INR) *</label>
                <input
                  type="text"
                  placeholder="e.g. 15000"
                  value={quickOrderAmt}
                  onChange={(e) => setQuickOrderAmt(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-xs"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2.5 mt-5 border-t border-slate-150 pt-4">
              <button onClick={() => setGlobalQuickOrderOpen(false)} className="px-4 py-2 bg-slate-50 text-slate-600 rounded-xl text-xs font-semibold">Cancel</button>
              <button onClick={handleSaveQuickOrder} className="px-4.5 py-2 bg-indigo-600 text-white font-bold rounded-xl text-xs">Dispatch Order</button>
            </div>
          </div>
        </div>
      )}

      {/* EDIT PROFILE MODAL */}
      {showEditProfileModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 border border-slate-200 shadow-2xl relative animate-in fade-in zoom-in-95 duration-150">
            <button onClick={() => setShowEditProfileModal(false)} className="absolute top-5 right-5 p-1 text-slate-400 hover:text-slate-600 transition">
              <X className="w-5 h-5" />
            </button>
            
            <div className="mb-4">
              <h3 className="font-extrabold text-lg text-slate-900 flex items-center gap-2">
                <User className="w-5 h-5 text-indigo-600" />
                <span>Edit Atelier Profile</span>
              </h3>
              <p className="text-xs text-slate-500 mt-1">Personalize your top-right header workspace identity and branding details.</p>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4 text-xs">
              
              {/* Dynamic Avatar/Logo Preview & Custom Selection */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex items-center gap-4">
                <div className="relative">
                  {editProfileLogo && editProfileLogo.startsWith("http") ? (
                    <img 
                      src={editProfileLogo} 
                      alt="preview" 
                      className="w-14 h-14 rounded-full object-cover border-2 border-indigo-600 shadow-md"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex items-center justify-center font-black text-2xl shadow-md border-2 border-white">
                      {editProfileLogo || (editProfileName ? editProfileName.charAt(0).toUpperCase() : "M")}
                    </div>
                  )}
                  <div className="absolute -bottom-1 -right-1 bg-indigo-600 text-white p-1 rounded-full border-2 border-white shadow">
                    <Camera className="w-3 h-3" />
                  </div>
                </div>
                
                <div className="flex-1 space-y-2">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block">Select Avatar Emoji</span>
                  <div className="flex flex-wrap gap-1.5">
                    {["👑", "✂️", "🪡", "🧥", "🤵", "🧵", "🎨", "🦁", "⭐"].map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => setEditProfileLogo(emoji)}
                        className={`w-7 h-7 flex items-center justify-center rounded-lg text-sm border transition ${editProfileLogo === emoji ? "bg-indigo-600 border-indigo-600 text-white shadow-sm" : "bg-white border-slate-200 hover:bg-slate-50"}`}
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Custom Image URL Option */}
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Custom Profile Picture URL (Optional)</label>
                <input
                  type="url"
                  placeholder="https://images.unsplash.com/... or leave blank for emoji"
                  value={editProfileLogo.startsWith("http") ? editProfileLogo : ""}
                  onChange={(e) => setEditProfileLogo(e.target.value || "👑")}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs"
                />
              </div>

              {/* Grid Form Fields */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={editProfileName}
                    onChange={(e) => setEditProfileName(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Brand Name *</label>
                  <input
                    type="text"
                    required
                    value={editProfileBusiness}
                    onChange={(e) => setEditProfileBusiness(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Designation / Role</label>
                  <input
                    type="text"
                    placeholder="e.g. Master Tailor, Creative Director"
                    value={editProfileRole}
                    onChange={(e) => setEditProfileRole(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Contact Email</label>
                  <input
                    type="email"
                    value={editProfileEmail}
                    onChange={(e) => setEditProfileEmail(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 mt-4 pt-3 border-t border-slate-100">
                <button 
                  type="button" 
                  onClick={() => setShowEditProfileModal(false)} 
                  className="px-4 py-2 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-xl text-xs font-semibold transition"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs shadow-md shadow-indigo-100 transition"
                >
                  Save Profile Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
