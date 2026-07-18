/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useMemo } from "react";
import { 
  Search, 
  Plus, 
  Trash, 
  Edit3, 
  Phone, 
  Mail, 
  MapPin, 
  Calendar, 
  Bookmark, 
  FileText, 
  Scissors, 
  MessageSquare,
  Sparkles,
  ChevronRight,
  User,
  AlertTriangle,
  X,
  MessageCircle,
  Share2
} from "lucide-react";
import { AppDatabase } from "../data";
import { Customer, Measurement, Order } from "../types";
import { formatCurrency } from "./DashboardView";

interface CustomersViewProps {
  db: AppDatabase;
  onUpdateDb: (updater: (db: AppDatabase) => void) => void;
  onNavigate: (tab: string, arg?: string) => void;
  onSetToast: (toast: { message: string; type: "success" | "error" }) => void;
}

export default function CustomersView({ db, onUpdateDb, onNavigate, onSetToast }: CustomersViewProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTagFilter, setSelectedTagFilter] = useState("All");
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>("c_1");
  
  // Modals state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    address: "",
    birthday: "",
    favoriteStyle: "",
    favoriteFabric: "",
    preferredFit: "",
    tags: [] as string[],
    notes: ""
  });
  
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Memoized lists
  const availableTags = ["VIP", "Regular", "New", "Wedding", "Festival", "Corporate", "Alteration Only", "Kids"];

  const filteredCustomers = useMemo(() => {
    return db.customers.filter(c => {
      const matchesSearch = 
        c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.phone.includes(searchQuery) ||
        c.email.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesTag = selectedTagFilter === "All" || c.tags.includes(selectedTagFilter);
      
      return matchesSearch && matchesTag;
    });
  }, [db.customers, searchQuery, selectedTagFilter]);

  const activeCustomer = useMemo(() => {
    return db.customers.find(c => c.id === selectedCustomerId) || db.customers[0] || null;
  }, [db.customers, selectedCustomerId]);

  const activeCustomerMeasurements = useMemo(() => {
    if (!activeCustomer) return [];
    return db.measurements.filter(m => m.customerId === activeCustomer.id);
  }, [db.measurements, activeCustomer]);

  const activeCustomerOrders = useMemo(() => {
    if (!activeCustomer) return [];
    return db.orders.filter(o => o.customerId === activeCustomer.id);
  }, [db.orders, activeCustomer]);

  // Form validations
  const validateForm = () => {
    const errors: Record<string, string> = {};
    if (!formData.name.trim()) errors.name = "Customer name is required";
    if (!formData.phone.trim()) errors.phone = "Phone number is required";
    if (!formData.email.trim() || !formData.email.includes("@")) errors.email = "Please specify a valid email address";
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Actions
  const handleOpenCreateModal = () => {
    setFormData({
      name: "",
      phone: "+91 ",
      email: "",
      address: "",
      birthday: "1990-01-01",
      favoriteStyle: "Casual Linen Shirt",
      favoriteFabric: "Linen",
      preferredFit: "Slim Fit",
      tags: ["New"],
      notes: ""
    });
    setFormErrors({});
    setIsCreateModalOpen(true);
  };

  const handleOpenEditModal = () => {
    if (!activeCustomer) return;
    setFormData({
      name: activeCustomer.name,
      phone: activeCustomer.phone,
      email: activeCustomer.email,
      address: activeCustomer.address,
      birthday: activeCustomer.birthday,
      favoriteStyle: activeCustomer.favoriteStyle,
      favoriteFabric: activeCustomer.favoriteFabric,
      preferredFit: activeCustomer.preferredFit,
      tags: activeCustomer.tags,
      notes: activeCustomer.notes
    });
    setFormErrors({});
    setIsEditModalOpen(true);
  };

  const handleSaveCreate = () => {
    if (!validateForm()) return;
    
    const newId = `c_${Date.now()}`;
    const newCustomer: Customer = {
      id: newId,
      name: formData.name,
      phone: formData.phone,
      email: formData.email,
      address: formData.address,
      birthday: formData.birthday,
      customerSince: new Date().toISOString().split("T")[0],
      favoriteStyle: formData.favoriteStyle,
      favoriteFabric: formData.favoriteFabric,
      preferredFit: formData.preferredFit,
      tags: formData.tags,
      notes: formData.notes,
      lifetimeSpending: 0
    };

    onUpdateDb(draft => {
      draft.customers.unshift(newCustomer);
    });

    setSelectedCustomerId(newId);
    setIsCreateModalOpen(false);
    onSetToast({ message: `Customer "${newCustomer.name}" successfully registered!`, type: "success" });
  };

  const handleSaveEdit = () => {
    if (!validateForm() || !activeCustomer) return;

    onUpdateDb(draft => {
      const idx = draft.customers.findIndex(c => c.id === activeCustomer.id);
      if (idx !== -1) {
        draft.customers[idx] = {
          ...draft.customers[idx],
          name: formData.name,
          phone: formData.phone,
          email: formData.email,
          address: formData.address,
          birthday: formData.birthday,
          favoriteStyle: formData.favoriteStyle,
          favoriteFabric: formData.favoriteFabric,
          preferredFit: formData.preferredFit,
          tags: formData.tags,
          notes: formData.notes
        };
      }
    });

    setIsEditModalOpen(false);
    onSetToast({ message: `Profile updated for ${formData.name}`, type: "success" });
  };

  const handleDeleteCustomer = () => {
    if (!activeCustomer) return;

    onUpdateDb(draft => {
      draft.customers = draft.customers.filter(c => c.id !== activeCustomer.id);
      // Clean linked measurements
      draft.measurements = draft.measurements.filter(m => m.customerId !== activeCustomer.id);
    });

    setIsDeleteConfirmOpen(false);
    // Select first customer in the remaining list
    const remaining = db.customers.filter(c => c.id !== activeCustomer.id);
    if (remaining.length > 0) {
      setSelectedCustomerId(remaining[0].id);
    }
    onSetToast({ message: "Customer profile deleted successfully", type: "success" });
  };

  const handleTagToggle = (tag: string) => {
    setFormData(prev => {
      const alreadyHas = prev.tags.includes(tag);
      return {
        ...prev,
        tags: alreadyHas ? prev.tags.filter(t => t !== tag) : [...prev.tags, tag]
      };
    });
  };

  const generateShareableText = () => {
    if (!activeCustomer) return "";
    let txt = `✨ *ATELIER PASSPORT: ${activeCustomer.name.toUpperCase()}* ✨\n`;
    txt += `Boutique: ${db.session.user?.businessName || "Royal Heritage Tailors"}\n\n`;
    
    txt += `📐 *MEASUREMENTS BLUEPRINTS*:\n`;
    if (activeCustomerMeasurements.length > 0) {
      activeCustomerMeasurements.forEach(m => {
        txt += `• *${m.template.toUpperCase()} Template*:\n`;
        Object.entries(m.values).forEach(([k, v]) => {
          txt += `  - ${k}: ${v} inches\n`;
        });
        if (m.notes) txt += `  - Notes: ${m.notes}\n`;
      });
    } else {
      txt += `• No custom dimensions registered yet.\n`;
    }
    txt += `\n`;

    txt += `📦 *ORDER ARCHIVES & HISTORY*:\n`;
    if (activeCustomerOrders.length > 0) {
      activeCustomerOrders.forEach(o => {
        const balance = o.totalAmount - o.advancePaid;
        txt += `• *${o.orderNumber}* (${o.favoriteStyle || "Bespoke Fitting"})\n`;
        txt += `  - Status: ${o.status}\n`;
        txt += `  - Amount: ₹${o.totalAmount} (Paid: ₹${o.advancePaid})\n`;
        if (balance > 0) {
          txt += `  - Pending Balance: ₹${balance} (${o.paymentStatus})\n`;
        }
        txt += `  - Delivery Date: ${o.deliveryDate}\n`;
      });
    } else {
      txt += `• No custom orders dispatched yet.\n`;
    }
    
    txt += `\nThank you for choosing us! Standard trial fit policies apply. Folded with care. 👑`;
    return txt;
  };

  const handleCopyShareableText = () => {
    const text = generateShareableText();
    if (!text) return;
    navigator.clipboard.writeText(text);
    onSetToast({ message: "Customer passport details copied to clipboard!", type: "success" });
  };

  const handleWhatsAppShare = () => {
    const text = generateShareableText();
    if (!text || !activeCustomer) return;
    const cleanPhone = activeCustomer.phone.replace(/[^\d+]/g, "");
    const url = `https://api.whatsapp.com/send?phone=${encodeURIComponent(cleanPhone)}&text=${encodeURIComponent(text)}`;
    window.open(url, "_blank");
    onSetToast({ message: "Redirecting to WhatsApp to send customer history...", type: "success" });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="customers-view-container">
      
      {/* Left List Pane: Registers List */}
      <div className="lg:col-span-1 bg-white border border-slate-200/85 rounded-2xl p-4 shadow-sm flex flex-col h-[calc(100vh-140px)]">
        <div className="flex justify-between items-center mb-4">
          <h2 className="font-bold text-sm text-slate-900">Client Directory</h2>
          <button 
            id="add-customer-btn"
            onClick={handleOpenCreateModal} 
            className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600 hover:bg-indigo-100 transition flex items-center gap-1 text-xs font-semibold"
          >
            <Plus className="w-4 h-4" />
            <span>Add Client</span>
          </button>
        </div>

        {/* Search */}
        <div className="relative mb-3">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search absolute name, email, phone..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none transition"
          />
        </div>

        {/* Filter tags horizontally */}
        <div className="flex gap-1.5 overflow-x-auto pb-3 mb-1 shrink-0 no-scrollbar">
          {["All", "VIP", "New", "Wedding", "Regular"].map((tag) => (
            <button
              key={tag}
              onClick={() => setSelectedTagFilter(tag)}
              className={`px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wide uppercase transition border shrink-0 ${
                selectedTagFilter === tag 
                  ? "bg-slate-900 border-slate-900 text-white" 
                  : "bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100"
              }`}
            >
              {tag}
            </button>
          ))}
        </div>

        {/* Scrollable list */}
        <div className="flex-1 overflow-y-auto space-y-2 pr-1">
          {filteredCustomers.length > 0 ? (
            filteredCustomers.map((c) => (
              <div
                key={c.id}
                onClick={() => setSelectedCustomerId(c.id)}
                className={`p-3.5 rounded-xl border cursor-pointer transition flex items-center justify-between text-xs ${
                  selectedCustomerId === c.id 
                    ? "bg-indigo-50/50 border-indigo-200" 
                    : "bg-white border-slate-100 hover:bg-slate-50/50"
                }`}
              >
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center font-bold text-slate-700 text-xs">
                    {c.name.charAt(0)}
                  </div>
                  <div>
                    <span className="font-bold text-slate-800 block truncate max-w-[130px]">{c.name}</span>
                    <span className="text-[10px] text-slate-400 block mt-0.5">{c.phone}</span>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="font-bold text-indigo-600 block">{formatCurrency(c.lifetimeSpending)}</span>
                  <div className="flex items-center justify-end gap-1 mt-0.5">
                    {c.tags.slice(0, 1).map((t, idx) => (
                      <span key={idx} className="px-1.5 py-0.5 rounded-full text-[8px] font-bold uppercase tracking-wider bg-indigo-50 border border-indigo-100 text-indigo-600">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <span className="text-slate-300 font-bold mb-1 block">No matches found</span>
              <span className="text-[10px] text-slate-400">Try modifying search tags or queries.</span>
            </div>
          )}
        </div>
      </div>

      {/* Right List Pane: Customer Profile View */}
      <div className="lg:col-span-2 bg-white border border-slate-200/85 rounded-2xl p-5 shadow-sm h-[calc(100vh-140px)] overflow-y-auto">
        {activeCustomer ? (
          <div className="space-y-6">
            
            {/* Header profile info */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-5">
              <div className="flex items-center space-x-4">
                <div className="w-14 h-14 rounded-2xl bg-indigo-600 flex items-center justify-center text-white font-extrabold text-xl shadow-lg shadow-indigo-600/10">
                  {activeCustomer.name.charAt(0)}
                </div>
                <div>
                  <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
                    <span>{activeCustomer.name}</span>
                    {activeCustomer.tags.includes("VIP") && (
                      <span className="px-2 py-0.5 rounded-full text-[9px] bg-amber-50 text-amber-600 border border-amber-200 font-extrabold uppercase">VIP</span>
                    )}
                  </h1>
                  <span className="text-xs text-slate-400 mt-1 block">Member since {activeCustomer.customerSince}</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center space-x-2">
                <button 
                  id="share-customer-profile-btn"
                  onClick={() => setIsShareModalOpen(true)} 
                  className="p-2 px-3 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-650 hover:text-indigo-850 transition flex items-center gap-1 text-xs font-bold"
                  title="Share Customer Passport & History"
                >
                  <Share2 className="w-4 h-4" />
                  <span>Share</span>
                </button>
                <button 
                  id="edit-customer-profile-btn"
                  onClick={handleOpenEditModal} 
                  className="p-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 hover:text-slate-900 transition"
                  title="Edit Customer Details"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button 
                  id="delete-customer-profile-btn"
                  onClick={() => setIsDeleteConfirmOpen(true)} 
                  className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 transition"
                  title="Delete Customer Profile"
                >
                  <Trash className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Content stats grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl">
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">LIFETIME SPENDING</span>
                <span className="text-lg font-extrabold text-slate-900 mt-1 block">{formatCurrency(activeCustomer.lifetimeSpending)}</span>
              </div>
              <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl">
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">FABRIC PREFERENCE</span>
                <span className="text-sm font-bold text-slate-800 mt-1 block">{activeCustomer.favoriteFabric}</span>
              </div>
              <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl">
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">FIT / DESIGN STYLE</span>
                <span className="text-sm font-bold text-slate-800 mt-1 block">{activeCustomer.preferredFit} ({activeCustomer.favoriteStyle.split(" ")[0]})</span>
              </div>
            </div>

            {/* Details tabs */}
            <div className="space-y-4">
              <h3 className="font-bold text-sm text-slate-900 border-b border-slate-100 pb-2 flex items-center gap-1.5">
                <Phone className="w-4 h-4 text-slate-400" />
                <span>Contact Details & Address</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="flex items-center space-x-2.5 text-slate-600">
                  <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                  <span><strong>Phone:</strong> {activeCustomer.phone}</span>
                </div>
                <div className="flex items-center space-x-2.5 text-slate-600">
                  <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                  <span><strong>Email:</strong> {activeCustomer.email}</span>
                </div>
                <div className="flex items-center space-x-2.5 text-slate-600 sm:col-span-2">
                  <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                  <span><strong>Boutique Address:</strong> {activeCustomer.address}</span>
                </div>
                <div className="flex items-center space-x-2.5 text-slate-600">
                  <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
                  <span><strong>Birthday:</strong> {activeCustomer.birthday}</span>
                </div>
              </div>
            </div>

            {/* Linked Measurement Passport */}
            <div className="space-y-3">
              <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                <h3 className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                  <Scissors className="w-4 h-4 text-slate-400" />
                  <span>Linked Digital Passports</span>
                </h3>
                <button 
                  id="navigate-passport-btn"
                  onClick={() => onNavigate("measurements", activeCustomer.id)} 
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 flex items-center space-x-1"
                >
                  <span>Open Passport Cabinet</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {activeCustomerMeasurements.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {activeCustomerMeasurements.map((m) => (
                    <div key={m.id} className="p-3.5 rounded-xl border border-slate-150 bg-slate-50/50 flex flex-col justify-between">
                      <div className="flex justify-between items-center mb-2.5">
                        <span className="font-bold text-xs uppercase tracking-wide text-slate-700">{m.template} Blueprint</span>
                        <span className="text-[10px] text-slate-400">Updated: {m.lastUpdated}</span>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5 text-[11px] mb-3">
                        {Object.entries(m.values).slice(0, 3).map(([k, v]) => (
                          <div key={k} className="p-1.5 bg-white border border-slate-100 rounded text-center">
                            <span className="text-slate-400 block truncate">{k}</span>
                            <span className="font-bold text-slate-800">{v}"</span>
                          </div>
                        ))}
                      </div>
                      <p className="text-[10px] text-slate-500 italic line-clamp-1">"{m.notes}"</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-4 rounded-xl border border-dashed border-slate-200 text-center text-xs">
                  <span className="text-slate-400 block mb-1">No measurements linked for this client</span>
                  <button 
                    id="create-linked-passport-btn"
                    onClick={() => onNavigate("measurements", activeCustomer.id)} 
                    className="text-indigo-600 hover:underline font-semibold"
                  >
                    Create first measurement template now
                  </button>
                </div>
              )}
            </div>

            {/* Previous Custom Orders */}
            <div className="space-y-3">
              <h3 className="font-bold text-sm text-slate-900 border-b border-slate-100 pb-2 flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-slate-400" />
                <span>Historic & Active Orders ({activeCustomerOrders.length})</span>
              </h3>
              
              {activeCustomerOrders.length > 0 ? (
                <div className="space-y-3">
                  {activeCustomerOrders.map((o) => {
                    const balance = o.totalAmount - o.advancePaid;
                    return (
                      <div key={o.id} className="p-4 bg-slate-50 hover:bg-slate-100/70 rounded-xl border border-slate-200/60 transition text-xs space-y-2.5">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-2">
                            <span className="font-mono font-bold text-[10px] px-1.5 py-0.5 bg-slate-200 text-slate-800 rounded">
                              {o.orderNumber}
                            </span>
                            <span className="font-semibold text-slate-800 text-xs">
                              {o.favoriteStyle || "Bespoke Garment"}
                            </span>
                          </div>
                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wide ${
                            o.status === "Delivered" 
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-250" 
                              : o.status === "Ready" 
                              ? "bg-blue-50 text-blue-700 border border-blue-200"
                              : "bg-amber-50 text-amber-700 border border-amber-200"
                          }`}>
                            {o.status}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] text-slate-650 bg-white p-2.5 rounded-lg border border-slate-100">
                          <div>
                            <span className="text-slate-400 block text-[9px] uppercase font-bold">Total Price</span>
                            <span className="font-bold text-slate-800">{formatCurrency(o.totalAmount)}</span>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[9px] uppercase font-bold">Paid Advance</span>
                            <span className="font-medium text-slate-800">{formatCurrency(o.advancePaid)}</span>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[9px] uppercase font-bold">Balance Due</span>
                            <span className={`font-bold ${balance > 0 ? "text-rose-600" : "text-emerald-600"}`}>
                              {formatCurrency(balance)}
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[9px] uppercase font-bold">Target Date</span>
                            <span className="font-medium text-slate-800">{o.deliveryDate}</span>
                          </div>
                        </div>

                        {o.notes && (
                          <div className="text-[10px] text-slate-500 italic px-1">
                            <strong>Style Notes:</strong> "{o.notes}"
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-slate-400 italic">No orders logged for this client yet.</p>
              )}
            </div>

            {/* Client Communications Center */}
            <div className="p-4 bg-indigo-50/50 border border-indigo-100/60 rounded-2xl">
              <h4 className="font-bold text-xs text-indigo-950 flex items-center gap-1.5 mb-2.5">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                <span>AI Automated Communications Hub</span>
              </h4>
              <p className="text-[11px] text-slate-500 leading-relaxed mb-4">
                Instantly compile personalized boutique messages based on active fit templates, order stages, and unpaid balances. Send updates with a single tap.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button 
                  id="comm-whatsapp-btn"
                  onClick={handleWhatsAppShare}
                  className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition shadow-sm"
                >
                  <MessageCircle className="w-4 h-4 text-white" />
                  <span>WhatsApp Ready UI</span>
                </button>
                <button 
                  id="comm-share-summary-btn"
                  onClick={() => setIsShareModalOpen(true)}
                  className="px-3.5 py-2 bg-white border border-indigo-200 text-indigo-650 hover:bg-indigo-50 rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow-sm"
                >
                  <Share2 className="w-4 h-4 text-indigo-600" />
                  <span>Share Full History</span>
                </button>
              </div>
            </div>

          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-center h-full">
            <span className="text-slate-300 font-extrabold text-lg block mb-1">Boutique Directory Empty</span>
            <span className="text-xs text-slate-400">Click "Add Client" to get started.</span>
          </div>
        )}
      </div>

      {/* FORM MODAL: Create Customer */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 border border-slate-100 shadow-2xl relative">
            <button 
              id="close-create-modal-btn"
              onClick={() => setIsCreateModalOpen(false)} 
              className="absolute top-4 right-4 p-1 rounded-lg text-slate-400 hover:text-slate-600 transition"
            >
              <X className="w-4.5 h-4.5" />
            </button>
            <h3 className="font-bold text-base text-slate-900 mb-4 flex items-center gap-2">
              <User className="w-5 h-5 text-indigo-600" />
              <span>Register New Customer</span>
            </h3>

            <div className="space-y-4 max-h-[calc(100vh-200px)] overflow-y-auto pr-1">
              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Customer Full Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Ramesh Kumar"
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none transition"
                />
                {formErrors.name && <span className="text-[10px] text-rose-500 font-semibold block mt-1">{formErrors.name}</span>}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Phone Number *</label>
                  <input
                    type="text"
                    placeholder="e.g. +91 99999 12345"
                    value={formData.phone}
                    onChange={(e) => setFormData({...formData, phone: e.target.value})}
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none transition"
                  />
                  {formErrors.phone && <span className="text-[10px] text-rose-500 font-semibold block mt-1">{formErrors.phone}</span>}
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Email Address *</label>
                  <input
                    type="email"
                    placeholder="e.g. ramesh@gmail.com"
                    value={formData.email}
                    onChange={(e) => setFormData({...formData, email: e.target.value})}
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none transition"
                  />
                  {formErrors.email && <span className="text-[10px] text-rose-500 font-semibold block mt-1">{formErrors.email}</span>}
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Boutique Delivery Address</label>
                <textarea
                  rows={2}
                  placeholder="Enter full shipping/billing address..."
                  value={formData.address}
                  onChange={(e) => setFormData({...formData, address: e.target.value})}
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none transition resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Fav Style</label>
                  <input
                    type="text"
                    value={formData.favoriteStyle}
                    onChange={(e) => setFormData({...formData, favoriteStyle: e.target.value})}
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Fav Fabric</label>
                  <input
                    type="text"
                    value={formData.favoriteFabric}
                    onChange={(e) => setFormData({...formData, favoriteFabric: e.target.value})}
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Fit</label>
                  <input
                    type="text"
                    value={formData.preferredFit}
                    onChange={(e) => setFormData({...formData, preferredFit: e.target.value})}
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
              </div>

              {/* Tag Selection */}
              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">Segment Tag Assignment</label>
                <div className="flex flex-wrap gap-1.5">
                  {availableTags.map((t) => {
                    const isSelected = formData.tags.includes(t);
                    return (
                      <button
                        key={t}
                        onClick={() => handleTagToggle(t)}
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wide uppercase border transition ${
                          isSelected 
                            ? "bg-indigo-600 border-indigo-600 text-white" 
                            : "bg-slate-50 border-slate-200 text-slate-500"
                        }`}
                      >
                        {t}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Fit preferences & notes</label>
                <textarea
                  rows={2}
                  placeholder="Add secret tailor notes, design choices, skin sensitivities..."
                  value={formData.notes}
                  onChange={(e) => setFormData({...formData, notes: e.target.value})}
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none transition resize-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2.5 mt-6 border-t border-slate-100 pt-4">
              <button 
                id="cancel-create-btn"
                onClick={() => setIsCreateModalOpen(false)} 
                className="px-4 py-2 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-xl text-xs font-semibold transition"
              >
                Cancel
              </button>
              <button 
                id="confirm-create-btn"
                onClick={handleSaveCreate} 
                className="px-4.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition shadow-md shadow-indigo-600/10"
              >
                Register Client
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FORM MODAL: Edit Customer */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 border border-slate-100 shadow-2xl relative">
            <button 
              id="close-edit-modal-btn"
              onClick={() => setIsEditModalOpen(false)} 
              className="absolute top-4 right-4 p-1 rounded-lg text-slate-400 hover:text-slate-600 transition"
            >
              <X className="w-4.5 h-4.5" />
            </button>
            <h3 className="font-bold text-base text-slate-900 mb-4 flex items-center gap-2">
              <Edit3 className="w-5 h-5 text-indigo-600" />
              <span>Edit Customer Profile</span>
            </h3>

            <div className="space-y-4 max-h-[calc(100vh-200px)] overflow-y-auto pr-1">
              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Customer Full Name *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none transition"
                />
                {formErrors.name && <span className="text-[10px] text-rose-500 font-semibold block mt-1">{formErrors.name}</span>}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Phone Number *</label>
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={(e) => setFormData({...formData, phone: e.target.value})}
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none transition"
                  />
                  {formErrors.phone && <span className="text-[10px] text-rose-500 font-semibold block mt-1">{formErrors.phone}</span>}
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Email Address *</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({...formData, email: e.target.value})}
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none transition"
                  />
                  {formErrors.email && <span className="text-[10px] text-rose-500 font-semibold block mt-1">{formErrors.email}</span>}
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Boutique Delivery Address</label>
                <textarea
                  rows={2}
                  value={formData.address}
                  onChange={(e) => setFormData({...formData, address: e.target.value})}
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none transition resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Style Choice</label>
                  <input
                    type="text"
                    value={formData.favoriteStyle}
                    onChange={(e) => setFormData({...formData, favoriteStyle: e.target.value})}
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Fabric Choice</label>
                  <input
                    type="text"
                    value={formData.favoriteFabric}
                    onChange={(e) => setFormData({...formData, favoriteFabric: e.target.value})}
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Fit</label>
                  <input
                    type="text"
                    value={formData.preferredFit}
                    onChange={(e) => setFormData({...formData, preferredFit: e.target.value})}
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">Segment Tag Assignment</label>
                <div className="flex flex-wrap gap-1.5">
                  {availableTags.map((t) => {
                    const isSelected = formData.tags.includes(t);
                    return (
                      <button
                        key={t}
                        onClick={() => handleTagToggle(t)}
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wide uppercase border transition ${
                          isSelected 
                            ? "bg-indigo-600 border-indigo-600 text-white" 
                            : "bg-slate-50 border-slate-200 text-slate-500"
                        }`}
                      >
                        {t}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Fit preferences & notes</label>
                <textarea
                  rows={2}
                  value={formData.notes}
                  onChange={(e) => setFormData({...formData, notes: e.target.value})}
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none transition resize-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2.5 mt-6 border-t border-slate-100 pt-4">
              <button 
                id="cancel-edit-btn"
                onClick={() => setIsEditModalOpen(false)} 
                className="px-4 py-2 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-xl text-xs font-semibold transition"
              >
                Cancel
              </button>
              <button 
                id="confirm-edit-btn"
                onClick={handleSaveEdit} 
                className="px-4.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition shadow-md shadow-indigo-600/10"
              >
                Update Profile
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRM DIALOG: Delete Customer */}
      {isDeleteConfirmOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 border border-slate-150 shadow-2xl">
            <div className="flex items-center space-x-3 text-rose-600 mb-3.5">
              <div className="p-2 rounded-xl bg-rose-50">
                <AlertTriangle className="w-5 h-5 text-rose-600 animate-bounce" />
              </div>
              <h3 className="font-extrabold text-sm tracking-tight text-slate-950">Confirm Client Deletion</h3>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed mb-5">
              Are you absolutely sure you want to delete <strong>{activeCustomer?.name}</strong>? This action is irreversible, and will delete all their linked measurement passports forever.
            </p>
            <div className="flex justify-end gap-2">
              <button 
                id="cancel-delete-confirm-btn"
                onClick={() => setIsDeleteConfirmOpen(false)} 
                className="px-4 py-2 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-xl text-xs font-semibold transition"
              >
                Keep Profile
              </button>
              <button 
                id="confirm-delete-confirm-btn"
                onClick={handleDeleteCustomer} 
                className="px-4.5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition shadow-lg shadow-rose-600/15"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SHARE MODAL: Custom Passport & History Summary */}
      {isShareModalOpen && activeCustomer && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 border border-slate-100 shadow-2xl relative">
            <button 
              id="close-share-modal-btn"
              onClick={() => setIsShareModalOpen(false)} 
              className="absolute top-4 right-4 p-1 rounded-lg text-slate-400 hover:text-slate-600 transition"
            >
              <X className="w-4.5 h-4.5" />
            </button>
            <h3 className="font-extrabold text-base text-slate-900 mb-2 flex items-center gap-2">
              <Share2 className="w-5 h-5 text-indigo-650" />
              <span>Share Client Passport & History</span>
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Compile and share active measurement blueprints and historic order tracking logs with {activeCustomer.name}.
            </p>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs font-mono whitespace-pre-wrap max-h-80 overflow-y-auto select-all scrollbar-thin scrollbar-thumb-slate-200">
              {generateShareableText()}
            </div>

            <div className="flex flex-col sm:flex-row justify-between gap-3 mt-5 pt-4 border-t border-slate-100">
              <span className="text-[10px] text-slate-400 self-center font-medium">
                Copy text or dispatch directly via WhatsApp.
              </span>
              <div className="flex justify-end gap-2.5">
                <button 
                  id="share-copy-clipboard-btn"
                  onClick={handleCopyShareableText}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
                >
                  <FileText className="w-4 h-4 text-slate-500" />
                  <span>Copy Text</span>
                </button>
                <button 
                  id="share-whatsapp-direct-btn"
                  onClick={handleWhatsAppShare}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black transition flex items-center gap-1.5 shadow-md shadow-emerald-100"
                >
                  <MessageCircle className="w-4 h-4 text-white" />
                  <span>Send WhatsApp</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
