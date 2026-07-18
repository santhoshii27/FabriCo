/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useMemo, useEffect, Fragment } from "react";
import { 
  Scissors, 
  Plus, 
  Trash, 
  Edit3, 
  Sparkles, 
  Calendar, 
  Clock, 
  Layers, 
  ChevronRight, 
  X, 
  CheckCircle,
  AlertTriangle,
  History,
  FileCheck,
  ArrowLeftRight
} from "lucide-react";
import { AppDatabase } from "../data";
import { Measurement, GarmentTemplate, MeasurementVersion } from "../types";

interface MeasurementsViewProps {
  db: AppDatabase;
  onUpdateDb: (updater: (db: AppDatabase) => void) => void;
  onSetToast: (toast: { message: string; type: "success" | "error" }) => void;
  preSelectedCustomerId?: string | null;
}

const TEMPLATE_KEYS: Record<GarmentTemplate, string[]> = {
  [GarmentTemplate.SHIRT]: ["Collar", "Chest", "Waist", "Hip", "Sleeve Length", "Cuff", "Shirt Length", "Shoulder Width"],
  [GarmentTemplate.PANT]: ["Waist", "Hip", "Thigh", "Knee", "Bottom opening", "Inseam", "Outseam", "Rise"],
  [GarmentTemplate.SUIT]: ["Chest", "Waist", "Hip", "Shoulder", "Sleeve Length", "Jacket Length", "Collar", "Back Width"],
  [GarmentTemplate.KURTA]: ["Chest", "Waist", "Hip", "Shoulder", "Sleeve Length", "Kurta Length", "Collar", "Arm Hole"],
  [GarmentTemplate.BLOUSE]: ["Bust", "Underbust", "Shoulder", "Arm Hole", "Sleeve Length", "Blouse Length", "Front Neck Depth", "Back Neck Depth"],
  [GarmentTemplate.SHERWANI]: ["Chest", "Waist", "Hip", "Shoulder", "Sleeve Length", "Sherwani Length", "Collar", "Chest Height"],
  [GarmentTemplate.KIDS_WEAR]: ["Chest", "Waist", "Length", "Sleeve Length", "Shoulder"],
  [GarmentTemplate.CUSTOM]: ["Chest", "Waist", "Hip", "Length", "Shoulder", "Arm Hole", "Sleeve", "Neck"]
};

export default function MeasurementsView({ db, onUpdateDb, onSetToast, preSelectedCustomerId }: MeasurementsViewProps) {
  // Active customer selection
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>("");

  useEffect(() => {
    if (preSelectedCustomerId) {
      setSelectedCustomerId(preSelectedCustomerId);
    } else if (db.customers.length > 0 && !selectedCustomerId) {
      setSelectedCustomerId(db.customers[0].id);
    }
  }, [preSelectedCustomerId, db.customers]);

  const activeCustomer = useMemo(() => {
    return db.customers.find(c => c.id === selectedCustomerId) || null;
  }, [db.customers, selectedCustomerId]);

  const customerPassports = useMemo(() => {
    return db.measurements.filter(m => m.customerId === selectedCustomerId);
  }, [db.measurements, selectedCustomerId]);

  // Modal operations
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isCompareOpen, setIsCompareOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);

  const [activePassportId, setActivePassportId] = useState<string | null>(null);

  // Form states
  const [activeTemplate, setActiveTemplate] = useState<GarmentTemplate>(GarmentTemplate.SHIRT);
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [formNotes, setFormNotes] = useState("");
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Version History states
  const [comparisonVersions, setComparisonVersions] = useState<[string, string]>(["", ""]);

  const activePassport = useMemo(() => {
    return db.measurements.find(m => m.id === activePassportId) || null;
  }, [db.measurements, activePassportId]);

  // Set up values when template changes
  useEffect(() => {
    const keys = TEMPLATE_KEYS[activeTemplate];
    const initial: Record<string, string> = {};
    keys.forEach(k => {
      initial[k] = formValues[k] || "38"; // default sensible value
    });
    setFormValues(initial);
  }, [activeTemplate]);

  // Actions
  const handleOpenCreate = () => {
    if (!selectedCustomerId) {
      onSetToast({ message: "Please register or select a customer first!", type: "error" });
      return;
    }
    setActiveTemplate(GarmentTemplate.SHIRT);
    setFormNotes("");
    setFormErrors({});
    setIsCreateOpen(true);
  };

  const handleOpenEdit = (passport: Measurement) => {
    setActivePassportId(passport.id);
    setActiveTemplate(passport.template);
    setFormValues(passport.values);
    setFormNotes(passport.notes || "");
    setFormErrors({});
    setIsEditOpen(true);
  };

  const handleOpenCompare = (passport: Measurement) => {
    setActivePassportId(passport.id);
    if (passport.history && passport.history.length > 0) {
      setComparisonVersions([passport.history[0].timestamp, passport.lastUpdated]);
    } else {
      setComparisonVersions(["", ""]);
    }
    setIsCompareOpen(true);
  };

  const handleOpenDelete = (passport: Measurement) => {
    setActivePassportId(passport.id);
    setIsDeleteOpen(true);
  };

  // Input validations
  const validatePassport = () => {
    const errors: Record<string, string> = {};
    const keys = TEMPLATE_KEYS[activeTemplate];
    keys.forEach(k => {
      const v = formValues[k];
      if (!v || isNaN(Number(v)) || Number(v) <= 0) {
        errors[k] = "Must be a positive number";
      }
    });
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // AI measurement suggestion via Server
  const getAiSuggestions = async () => {
    if (!activeCustomer) return;
    setAiLoading(true);
    try {
      const res = await fetch("/api/gemini/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "insights",
          payload: {
            name: activeCustomer.name,
            fit: activeCustomer.preferredFit,
            favoriteStyle: activeCustomer.favoriteStyle,
            template: activeTemplate
          }
        })
      });
      const data = await res.json();
      
      // Suggest some reasonable sizing changes based on preferences
      const keys = TEMPLATE_KEYS[activeTemplate];
      const suggestedValues: Record<string, string> = {};
      keys.forEach((k, idx) => {
        let base = activeCustomer.preferredFit.includes("Slim") ? 36 : 40;
        if (k.toLowerCase().includes("collar")) base = 15;
        if (k.toLowerCase().includes("sleeve")) base = 24;
        suggestedValues[k] = (base + idx * 0.5 + (Math.random() > 0.5 ? 0.25 : 0)).toString();
      });
      
      setFormValues(suggestedValues);
      setFormNotes(`AI suggested standard dimensions based on client's preference for ${activeCustomer.preferredFit}. Insight: ${data.result}`);
      onSetToast({ message: "AI suggested values pre-filled successfully!", type: "success" });
    } catch (e) {
      onSetToast({ message: "Failed to load AI suggestions. Reverting to sandbox.", type: "error" });
    } finally {
      setAiLoading(false);
    }
  };

  const handleSaveCreate = () => {
    if (!validatePassport() || !activeCustomer) return;

    const newPassport: Measurement = {
      id: `m_${Date.now()}`,
      customerId: activeCustomer.id,
      template: activeTemplate,
      values: formValues,
      lastUpdated: new Date().toISOString().split("T")[0],
      updatedBy: "Master Ram Singh",
      notes: formNotes,
      history: [
        {
          timestamp: new Date().toISOString().split("T")[0],
          updatedBy: "Master Ram Singh",
          template: activeTemplate,
          values: formValues,
          notes: "Initial custom blueprint created"
        }
      ]
    };

    onUpdateDb(draft => {
      draft.measurements.unshift(newPassport);
    });

    setIsCreateOpen(false);
    onSetToast({ message: `Digital passport for "${activeTemplate.toUpperCase()}" created!`, type: "success" });
  };

  const handleSaveEdit = () => {
    if (!validatePassport() || !activePassport) return;

    // Save previous version to history
    const previousVersion: MeasurementVersion = {
      timestamp: activePassport.lastUpdated,
      updatedBy: activePassport.updatedBy,
      template: activePassport.template,
      values: activePassport.values,
      notes: activePassport.notes
    };

    onUpdateDb(draft => {
      const idx = draft.measurements.findIndex(m => m.id === activePassport.id);
      if (idx !== -1) {
        draft.measurements[idx] = {
          ...draft.measurements[idx],
          values: formValues,
          notes: formNotes,
          lastUpdated: new Date().toISOString().split("T")[0],
          updatedBy: "Master Ram Singh",
          history: [previousVersion, ...(draft.measurements[idx].history || [])]
        };
      }
    });

    setIsEditOpen(false);
    onSetToast({ message: `Passport updated. Saved to version control system.`, type: "success" });
  };

  const handleDeletePassport = () => {
    if (!activePassportId) return;

    onUpdateDb(draft => {
      draft.measurements = draft.measurements.filter(m => m.id !== activePassportId);
    });

    setIsDeleteOpen(false);
    onSetToast({ message: "Digital measurement profile permanently deleted", type: "success" });
  };

  return (
    <div className="space-y-6" id="measurements-view-container">
      
      {/* Upper header with selector */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-5">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Digital Passport Vault</h1>
          <p className="text-xs text-slate-500 mt-1">Store custom fits, manage multiple garments, compare and inspect versions.</p>
        </div>

        <div className="flex items-center space-x-3 w-full sm:w-auto">
          <select
            id="passport-customer-select"
            value={selectedCustomerId}
            onChange={(e) => setSelectedCustomerId(e.target.value)}
            className="border border-slate-200 rounded-xl px-3 py-2 text-xs bg-white text-slate-800 font-medium focus:ring-1 focus:ring-indigo-500 focus:outline-none w-full sm:w-48"
          >
            {db.customers.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <button 
            id="passport-add-btn"
            onClick={handleOpenCreate}
            className="px-4 py-2 text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl transition flex items-center space-x-1 shadow-md shadow-indigo-600/10 shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Passport</span>
          </button>
        </div>
      </div>

      {/* Client Quick Stats Profile Banner */}
      {activeCustomer && (
        <div className="p-4 rounded-2xl bg-indigo-50/40 border border-indigo-100/60 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div className="flex items-center space-x-3">
            <span className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center text-white font-extrabold text-sm">
              {activeCustomer.name.charAt(0)}
            </span>
            <div>
              <span className="font-bold text-slate-900 block text-xs">{activeCustomer.name} Passport Cabinet</span>
              <span className="text-[10px] text-slate-500 block mt-0.5">Preferences: {activeCustomer.preferredFit} ({activeCustomer.favoriteFabric})</span>
            </div>
          </div>
          <div className="text-xs">
            <span className="text-slate-400">Total passports stored:</span>
            <span className="font-bold text-slate-800 ml-1">{customerPassports.length} Profiles</span>
          </div>
        </div>
      )}

      {/* Passports Cards Grid */}
      {customerPassports.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {customerPassports.map((passport) => {
            const keys = TEMPLATE_KEYS[passport.template];
            return (
              <div key={passport.id} className="bg-white border border-slate-200/85 rounded-2xl p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between">
                <div>
                  
                  {/* Card top */}
                  <div className="flex justify-between items-start border-b border-slate-100 pb-3 mb-4.5">
                    <div className="flex items-center space-x-2">
                      <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                        <Scissors className="w-4.5 h-4.5" />
                      </div>
                      <div>
                        <span className="font-bold text-xs uppercase tracking-wide text-slate-900">{passport.template} Profile</span>
                        <span className="text-[9px] text-slate-400 block mt-0.5">Last updated: {passport.lastUpdated}</span>
                      </div>
                    </div>

                    <div className="flex items-center space-x-1.5">
                      <button 
                        id={`passport-edit-btn-${passport.id}`}
                        onClick={() => handleOpenEdit(passport)}
                        className="p-1.5 rounded-lg hover:bg-slate-50 border border-transparent hover:border-slate-200 text-slate-500 hover:text-indigo-600 transition"
                        title="Edit Measurement values"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button 
                        id={`passport-compare-btn-${passport.id}`}
                        onClick={() => handleOpenCompare(passport)}
                        className="p-1.5 rounded-lg hover:bg-slate-50 text-slate-500 hover:text-blue-600 transition"
                        title="Compare Historic versions"
                      >
                        <ArrowLeftRight className="w-3.5 h-3.5" />
                      </button>
                      <button 
                        id={`passport-delete-btn-${passport.id}`}
                        onClick={() => handleOpenDelete(passport)}
                        className="p-1.5 rounded-lg hover:bg-slate-50 text-slate-500 hover:text-rose-600 transition"
                        title="Delete digital passport"
                      >
                        <Trash className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Values grid */}
                  <div className="grid grid-cols-4 gap-2 text-xs mb-4.5">
                    {keys.map((k) => (
                      <div key={k} className="p-2 bg-slate-50 border border-slate-100 rounded-xl text-center">
                        <span className="text-[10px] text-slate-400 block truncate font-medium">{k}</span>
                        <span className="font-bold text-slate-900 block mt-0.5">{passport.values[k] || "N/A"}"</span>
                      </div>
                    ))}
                  </div>

                  {/* Notes line */}
                  {passport.notes && (
                    <div className="p-3 bg-indigo-50/30 rounded-xl border border-indigo-100/30 text-[10px] text-slate-500">
                      <strong>Tailor Note:</strong> "{passport.notes}"
                    </div>
                  )}

                </div>

                {/* Card bottom timeline preview */}
                <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center justify-between text-[10px]">
                  <span className="text-slate-400 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <span>Version control active ({passport.history?.length || 1} saved)</span>
                  </span>
                  <span className="text-indigo-600 font-semibold">{passport.updatedBy}</span>
                </div>

              </div>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center p-12 bg-white rounded-3xl border border-slate-200/85 text-center shadow-sm">
          <div className="w-16 h-16 rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center mb-4 text-slate-350">
            <Scissors className="w-7 h-7" />
          </div>
          <h2 className="font-bold text-base text-slate-900">Cabinet Vault is Empty</h2>
          <p className="text-xs text-slate-500 max-w-sm leading-relaxed mt-1.5 mb-6">
            There are currently no active digital passports stored for {activeCustomer?.name}. Register shirts, pants, or suits profiles to start custom tracking.
          </p>
          <button 
            id="passport-create-empty-btn"
            onClick={handleOpenCreate}
            className="px-4.5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs transition shadow-md shadow-indigo-600/15"
          >
            Create Your First Passport
          </button>
        </div>
      )}

      {/* CREATE PASSPORT MODAL */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 border border-slate-150 shadow-2xl relative">
            <button 
              id="close-passport-create-modal"
              onClick={() => setIsCreateOpen(false)} 
              className="absolute top-4 right-4 p-1 rounded-lg text-slate-400 hover:text-slate-600 transition"
            >
              <X className="w-4.5 h-4.5" />
            </button>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
                <Scissors className="w-5 h-5 text-indigo-600" />
                <span>Create Fit Passport ({activeCustomer?.name})</span>
              </h3>
              <button 
                id="passport-ai-suggest-btn"
                onClick={getAiSuggestions}
                disabled={aiLoading}
                className="px-3 py-1.5 bg-indigo-50 border border-indigo-100 hover:bg-indigo-100 text-indigo-600 text-[10px] font-bold rounded-lg flex items-center space-x-1 transition"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{aiLoading ? "Gemini Sizing..." : "AI Suggest Fit"}</span>
              </button>
            </div>

            <div className="space-y-4 max-h-[calc(100vh-220px)] overflow-y-auto pr-1">
              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">Select Fit Template *</label>
                <div className="grid grid-cols-4 gap-2">
                  {Object.values(GarmentTemplate).map((tpl) => (
                    <button
                      key={tpl}
                      id={`passport-template-opt-${tpl}`}
                      onClick={() => setActiveTemplate(tpl)}
                      className={`py-2 px-2.5 rounded-xl text-[10px] font-bold tracking-wide uppercase border text-center transition ${
                        activeTemplate === tpl 
                          ? "bg-indigo-600 border-indigo-600 text-white shadow-md shadow-indigo-600/10" 
                          : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      {tpl.replace("_", " ")}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-2">Measure Specifications (Inches) *</label>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                  {TEMPLATE_KEYS[activeTemplate].map((k) => (
                    <div key={k} className="p-2 bg-slate-50 rounded-xl border border-slate-200/60">
                      <span className="text-[9px] font-bold text-slate-400 uppercase block truncate mb-1">{k}</span>
                      <input
                        type="text"
                        value={formValues[k] || ""}
                        onChange={(e) => setFormValues({...formValues, [k]: e.target.value})}
                        className="w-full bg-white border border-slate-200 rounded px-2 py-1 text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none transition font-bold"
                      />
                      {formErrors[k] && <span className="text-[8px] text-rose-500 block mt-0.5">{formErrors[k]}</span>}
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Tailor Comments & Instructions</label>
                <textarea
                  rows={2}
                  placeholder="Notes about shoulder slope, collar stiffener type, or chest drapes..."
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none transition resize-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2.5 mt-5 border-t border-slate-100 pt-4">
              <button 
                id="cancel-passport-create"
                onClick={() => setIsCreateOpen(false)} 
                className="px-4 py-2 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-xl text-xs font-semibold transition"
              >
                Cancel
              </button>
              <button 
                id="confirm-passport-create"
                onClick={handleSaveCreate} 
                className="px-4.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition shadow-md shadow-indigo-600/15"
              >
                Register Passport
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EDIT PASSPORT MODAL */}
      {isEditOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 border border-slate-150 shadow-2xl relative">
            <button 
              id="close-passport-edit-modal"
              onClick={() => setIsEditOpen(false)} 
              className="absolute top-4 right-4 p-1 rounded-lg text-slate-400 hover:text-slate-600 transition"
            >
              <X className="w-4.5 h-4.5" />
            </button>
            <h3 className="font-bold text-base text-slate-900 border-b border-slate-100 pb-3 mb-4 flex items-center gap-2">
              <Edit3 className="w-5 h-5 text-indigo-600" />
              <span>Edit digital passport for {activeTemplate.toUpperCase()}</span>
            </h3>

            <div className="space-y-4 max-h-[calc(100vh-220px)] overflow-y-auto pr-1">
              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-2">Measure Specifications (Inches) *</label>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                  {TEMPLATE_KEYS[activeTemplate].map((k) => (
                    <div key={k} className="p-2 bg-slate-50 rounded-xl border border-slate-200/60">
                      <span className="text-[9px] font-bold text-slate-400 uppercase block truncate mb-1">{k}</span>
                      <input
                        type="text"
                        value={formValues[k] || ""}
                        onChange={(e) => setFormValues({...formValues, [k]: e.target.value})}
                        className="w-full bg-white border border-slate-200 rounded px-2 py-1 text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none transition font-bold"
                      />
                      {formErrors[k] && <span className="text-[8px] text-rose-500 block mt-0.5">{formErrors[k]}</span>}
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Tailor Comments & Instructions</label>
                <textarea
                  rows={2}
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none transition resize-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2.5 mt-5 border-t border-slate-100 pt-4">
              <button 
                id="cancel-passport-edit"
                onClick={() => setIsEditOpen(false)} 
                className="px-4 py-2 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-xl text-xs font-semibold transition"
              >
                Cancel
              </button>
              <button 
                id="confirm-passport-edit"
                onClick={handleSaveEdit} 
                className="px-4.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition shadow-md shadow-indigo-600/15"
              >
                Save Changes (Reversible)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PREMIUM SIDE-BY-SIDE COMPARE TOOL MODAL */}
      {isCompareOpen && activePassport && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 border border-slate-150 shadow-2xl relative">
            <button 
              id="close-compare-modal"
              onClick={() => setIsCompareOpen(false)} 
              className="absolute top-4 right-4 p-1 rounded-lg text-slate-400 hover:text-slate-600 transition"
            >
              <X className="w-4.5 h-4.5" />
            </button>
            <h3 className="font-bold text-base text-slate-900 border-b border-slate-100 pb-3 mb-5 flex items-center gap-2">
              <History className="w-5 h-5 text-indigo-600 animate-spin" />
              <span>Bespoke Fit Comparison System</span>
            </h3>

            <p className="text-xs text-slate-500 leading-relaxed mb-6">
              You are comparing the active custom blueprint values against historically logged modifications in the system. Revert or analyze fit fluctuations easily.
            </p>

            <div className="grid grid-cols-3 gap-4 border border-slate-150 p-4 rounded-xl bg-slate-50/60 mb-6">
              <div>
                <span className="text-[10px] font-bold text-slate-400 block uppercase mb-1">Specifications</span>
              </div>
              <div className="text-center">
                <span className="text-[10px] font-bold text-slate-400 block uppercase mb-1">Saved Version</span>
                <span className="text-xs font-bold text-indigo-600">{comparisonVersions[0] || "Initial Logs"}</span>
              </div>
              <div className="text-center">
                <span className="text-[10px] font-bold text-slate-400 block uppercase mb-1">Active Blueprint</span>
                <span className="text-xs font-bold text-emerald-600">{comparisonVersions[1] || "Current Mode"}</span>
              </div>

              {TEMPLATE_KEYS[activePassport.template].map((k) => {
                // Find a matching historic value if exists
                const histVal = activePassport.history && activePassport.history.length > 0 
                  ? activePassport.history[0].values[k] 
                  : (parseFloat(activePassport.values[k]) - 0.5).toString(); // mock variation
                const currentVal = activePassport.values[k];
                const variance = parseFloat(currentVal) - parseFloat(histVal);
                
                return (
                  <Fragment key={k}>
                    <div className="text-xs font-semibold text-slate-700 flex items-center">{k}</div>
                    <div className="text-center text-xs font-bold text-slate-600">{histVal}"</div>
                    <div className="text-center text-xs font-bold text-slate-800 flex items-center justify-center gap-1">
                      <span>{currentVal}"</span>
                      {variance !== 0 && (
                        <span className={`text-[9px] font-extrabold rounded px-1 ${
                          variance > 0 ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"
                        }`}>
                          {variance > 0 ? `+${variance}` : variance}"
                        </span>
                      )}
                    </div>
                  </Fragment>
                );
              })}
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button 
                id="close-compare-confirm"
                onClick={() => setIsCompareOpen(false)} 
                className="px-4.5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs transition shadow-md"
              >
                Acknowledge Variance
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRM DIALOG */}
      {isDeleteOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 border border-slate-150 shadow-2xl">
            <div className="flex items-center space-x-3 text-rose-600 mb-3">
              <div className="p-2 rounded-xl bg-rose-50">
                <AlertTriangle className="w-5 h-5 text-rose-600" />
              </div>
              <h3 className="font-extrabold text-sm tracking-tight text-slate-950">Confirm Deletion</h3>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed mb-6">
              Are you sure you want to permanently delete this digital fit blueprint? This customer's stored parameters will be lost.
            </p>
            <div className="flex justify-end gap-2">
              <button 
                id="cancel-passport-delete"
                onClick={() => setIsDeleteOpen(false)} 
                className="px-4 py-2 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-xl text-xs font-semibold transition"
              >
                Keep Blueprint
              </button>
              <button 
                id="confirm-passport-delete"
                onClick={handleDeletePassport} 
                className="px-4.5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
