/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useMemo } from "react";
import { 
  Users, 
  Search, 
  Plus, 
  Trash, 
  Edit3, 
  Star, 
  Phone, 
  Scissors, 
  CheckCircle, 
  Layers, 
  X, 
  AlertTriangle,
  Mail
} from "lucide-react";
import { AppDatabase } from "../data";
import { Employee } from "../types";

interface EmployeesViewProps {
  db: AppDatabase;
  onUpdateDb: (updater: (db: AppDatabase) => void) => void;
  onSetToast: (toast: { message: string; type: "success" | "error" }) => void;
}

export default function EmployeesView({ db, onUpdateDb, onSetToast }: EmployeesViewProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedEmpId, setSelectedEmpId] = useState<string>("emp_1");

  // Modals
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  // Form states
  const [formData, setFormData] = useState({
    name: "",
    role: "Master Tailor",
    phone: "",
    rating: 5,
    status: "Active" as "Active" | "On Leave"
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Memoized filters
  const filteredEmployees = useMemo(() => {
    return db.employees.filter(emp => {
      return (
        emp.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        emp.role.toLowerCase().includes(searchQuery.toLowerCase())
      );
    });
  }, [db.employees, searchQuery]);

  const activeEmployee = useMemo(() => {
    return db.employees.find(emp => emp.id === selectedEmpId) || db.employees[0] || null;
  }, [db.employees, selectedEmpId]);

  const activeEmployeeJobs = useMemo(() => {
    if (!activeEmployee) return [];
    return db.orders.filter(o => o.assignedTailorId === activeEmployee.id);
  }, [db.orders, activeEmployee]);

  // Validations
  const validateForm = () => {
    const errors: Record<string, string> = {};
    if (!formData.name.trim()) errors.name = "Employee name is required";
    if (!formData.phone.trim()) errors.phone = "Contact phone is required";
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Actions
  const handleOpenAdd = () => {
    setFormData({
      name: "",
      role: "Master Tailor",
      phone: "+91 ",
      rating: 5,
      status: "Active"
    });
    setFormErrors({});
    setIsAddOpen(true);
  };

  const handleOpenEdit = () => {
    if (!activeEmployee) return;
    setFormData({
      name: activeEmployee.name,
      role: activeEmployee.role,
      phone: activeEmployee.phone,
      rating: activeEmployee.rating,
      status: activeEmployee.status as any
    });
    setFormErrors({});
    setIsEditOpen(true);
  };

  const handleSaveAdd = () => {
    if (!validateForm()) return;

    const nextId = `emp_${Date.now()}`;
    const newEmp: Employee = {
      id: nextId,
      name: formData.name,
      role: formData.role,
      phone: formData.phone,
      activeOrders: 0,
      completedOrders: 0,
      rating: formData.rating,
      status: formData.status,
      avatar: formData.name.charAt(0).toUpperCase() || "T",
      attendanceStatus: "Present",
      currentWorkload: 0,
      performanceScore: formData.rating * 20,
      todayTasks: []
    };

    onUpdateDb(draft => {
      draft.employees.push(newEmp);
    });

    setSelectedEmpId(nextId);
    setIsAddOpen(false);
    onSetToast({ message: `Registered staff: ${formData.name}`, type: "success" });
  };

  const handleSaveEdit = () => {
    if (!validateForm() || !activeEmployee) return;

    onUpdateDb(draft => {
      const idx = draft.employees.findIndex(e => e.id === activeEmployee.id);
      if (idx !== -1) {
        draft.employees[idx] = {
          ...draft.employees[idx],
          name: formData.name,
          role: formData.role,
          phone: formData.phone,
          rating: formData.rating,
          status: formData.status
        };
      }
    });

    setIsEditOpen(false);
    onSetToast({ message: `Staff profile updated for ${formData.name}`, type: "success" });
  };

  const handleDeleteEmployee = () => {
    if (!activeEmployee) return;

    onUpdateDb(draft => {
      draft.employees = draft.employees.filter(e => e.id !== activeEmployee.id);
    });

    setIsDeleteOpen(false);
    // Select first remaining
    const remaining = db.employees.filter(e => e.id !== activeEmployee.id);
    if (remaining.length > 0) {
      setSelectedEmpId(remaining[0].id);
    }
    onSetToast({ message: "Staff record removed successfully", type: "success" });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="employees-view-container">
      
      {/* Left Pane: Staff directory list */}
      <div className="lg:col-span-1 bg-white border border-slate-200/85 rounded-2xl p-4 shadow-sm flex flex-col h-[calc(100vh-140px)]">
        <div className="flex justify-between items-center mb-4">
          <h2 className="font-bold text-sm text-slate-900">Atelier Team</h2>
          <button 
            id="employee-add-btn"
            onClick={handleOpenAdd} 
            className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600 hover:bg-indigo-100 transition flex items-center gap-1 text-xs font-semibold"
          >
            <Plus className="w-4 h-4" />
            <span>Add Team Member</span>
          </button>
        </div>

        <div className="relative mb-3">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search team member or role..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none"
          />
        </div>

        <div className="flex-1 overflow-y-auto space-y-2 pr-1">
          {filteredEmployees.map(emp => (
            <div
              key={emp.id}
              onClick={() => setSelectedEmpId(emp.id)}
              className={`p-3.5 rounded-xl border cursor-pointer transition flex items-center justify-between text-xs ${
                selectedEmpId === emp.id 
                  ? "bg-indigo-50/50 border-indigo-200" 
                  : "bg-white border-slate-100 hover:bg-slate-50/50"
              }`}
            >
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center font-bold text-slate-700">
                  {emp.name.charAt(0)}
                </div>
                <div>
                  <span className="font-bold text-slate-800 block truncate max-w-[130px]">{emp.name}</span>
                  <span className="text-[10px] text-slate-400 block mt-0.5">{emp.role}</span>
                </div>
              </div>

              <span className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                emp.status === "Active" ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-500"
              }`}>
                {emp.status}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Right Pane: Staff Detailed profile workload board */}
      <div className="lg:col-span-2 bg-white border border-slate-200/85 rounded-2xl p-5 shadow-sm h-[calc(100vh-140px)] overflow-y-auto">
        {activeEmployee ? (
          <div className="space-y-6">
            
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-5">
              <div className="flex items-center space-x-4">
                <div className="w-14 h-14 rounded-2xl bg-indigo-600 text-white flex items-center justify-center font-extrabold text-xl shadow-lg shadow-indigo-650/10">
                  {activeEmployee.name.charAt(0)}
                </div>
                <div>
                  <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
                    <span>{activeEmployee.name}</span>
                    <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-[9px] text-slate-500 font-bold uppercase">{activeEmployee.role}</span>
                  </h1>
                  <div className="flex items-center space-x-1.5 mt-1.5 text-amber-500 text-xs">
                    {Array.from({ length: 5 }).map((_, starIdx) => (
                      <Star key={starIdx} className={`w-3.5 h-3.5 ${starIdx < activeEmployee.rating ? "fill-amber-400 text-amber-400" : "text-slate-200"}`} />
                    ))}
                    <span className="text-slate-400 font-medium ml-1">({activeEmployee.rating}.0 Tailoring score)</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <button 
                  id="employee-edit-btn"
                  onClick={handleOpenEdit} 
                  className="p-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 hover:text-slate-900 transition"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button 
                  id="employee-delete-btn"
                  onClick={() => setIsDeleteOpen(true)} 
                  className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 transition"
                >
                  <Trash className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Quick Job workloads counters */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Currently Assigned Work</span>
                <span className="text-lg font-extrabold text-slate-900 mt-1 block">{activeEmployeeJobs.length} Job tickets</span>
              </div>
              <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Finished historical orders</span>
                <span className="text-lg font-extrabold text-slate-900 mt-1 block">18 Finished</span>
              </div>
              <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Tailor Phone Line</span>
                <span className="text-xs font-bold text-slate-800 mt-2 block flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-indigo-600" />
                  <span>{activeEmployee.phone}</span>
                </span>
              </div>
            </div>

            {/* Active assigned job tickets */}
            <div className="space-y-3">
              <h3 className="font-bold text-sm text-slate-900 border-b border-slate-100 pb-2 flex items-center gap-1.5">
                <Scissors className="w-4 h-4 text-slate-400" />
                <span>Active Workshop Job Tickets</span>
              </h3>

              {activeEmployeeJobs.length > 0 ? (
                <div className="space-y-2.5">
                  {activeEmployeeJobs.map(job => (
                    <div key={job.id} className="p-3.5 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-between text-xs">
                      <div className="flex items-center space-x-3">
                        <span className="font-mono font-bold text-[10px] px-1.5 py-0.5 bg-slate-200 text-slate-700 rounded">
                          {job.orderNumber}
                        </span>
                        <div>
                          <span className="font-semibold text-slate-800 block">Bespoke Suit Alteration fitting</span>
                          <span className="text-[10px] text-slate-400 block mt-0.5">Stage status: <strong>{job.status}</strong> | Target: {job.deliveryDate}</span>
                        </div>
                      </div>

                      <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wide border ${
                        job.priority === "High" ? "bg-rose-50 border-rose-100 text-rose-500" : "bg-slate-100 text-slate-500"
                      }`}>
                        {job.priority} Queue
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400 italic">No workshop tickets assigned currently.</p>
              )}
            </div>

          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-center h-full">
            <span className="text-slate-300 font-bold block mb-1">Team Directory Empty</span>
            <span className="text-xs text-slate-400">Add staff records to monitor workloads.</span>
          </div>
        )}
      </div>

      {/* FORM DIALOG: Add Employee */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 border border-slate-150 shadow-2xl relative">
            <button 
              id="close-add-employee-modal"
              onClick={() => setIsAddOpen(false)} 
              className="absolute top-4 right-4 p-1 rounded-lg text-slate-400 hover:text-slate-600 transition"
            >
              <X className="w-4.5 h-4.5" />
            </button>
            <h3 className="font-bold text-base text-slate-900 mb-4 flex items-center gap-2">
              <Users className="w-5 h-5 text-indigo-600" />
              <span>Register Team Member</span>
            </h3>

            <div className="space-y-4 text-xs">
              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">Full Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Master Ram Lal"
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-xs"
                />
                {formErrors.name && <span className="text-[10px] text-rose-500 block mt-1">{formErrors.name}</span>}
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">Boutique Role / Designation *</label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({...formData, role: e.target.value})}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs bg-white"
                >
                  <option value="Master Tailor">Master Tailor</option>
                  <option value="Senior Seamstress">Senior Seamstress</option>
                  <option value="Bridal Specialist">Bridal Specialist</option>
                  <option value="Embroidery Master">Embroidery Master</option>
                  <option value="Finishing Assistant">Finishing Assistant</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">Phone Number *</label>
                <input
                  type="text"
                  placeholder="e.g. +91 98888 12345"
                  value={formData.phone}
                  onChange={(e) => setFormData({...formData, phone: e.target.value})}
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-xs"
                />
                {formErrors.phone && <span className="text-[10px] text-rose-500 block mt-1">{formErrors.phone}</span>}
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">Initial Tailoring rating (1-5)</label>
                <input
                  type="range"
                  min="1"
                  max="5"
                  value={formData.rating}
                  onChange={(e) => setFormData({...formData, rating: parseInt(e.target.value)})}
                  className="w-full"
                />
                <span className="text-[10px] font-bold text-indigo-600 block mt-1">Sizing Rating Score: {formData.rating}.0 Stars</span>
              </div>
            </div>

            <div className="flex justify-end gap-2 mt-5 border-t border-slate-150 pt-4">
              <button 
                id="cancel-add-employee"
                onClick={() => setIsAddOpen(false)} 
                className="px-4 py-2 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-xl text-xs font-semibold transition"
              >
                Cancel
              </button>
              <button 
                id="confirm-add-employee"
                onClick={handleSaveAdd} 
                className="px-4.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition shadow-md shadow-indigo-600/10"
              >
                Apply Registration
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FORM DIALOG: Edit Employee */}
      {isEditOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 border border-slate-150 shadow-2xl relative">
            <button 
              id="close-edit-employee-modal"
              onClick={() => setIsEditOpen(false)} 
              className="absolute top-4 right-4 p-1 rounded-lg text-slate-400 hover:text-slate-600 transition"
            >
              <X className="w-4.5 h-4.5" />
            </button>
            <h3 className="font-bold text-base text-slate-900 mb-4 flex items-center gap-2">
              <Edit3 className="w-5 h-5 text-indigo-600" />
              <span>Edit Staff details</span>
            </h3>

            <div className="space-y-4 text-xs">
              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">Full Name *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-xs"
                />
                {formErrors.name && <span className="text-[10px] text-rose-500 block mt-1">{formErrors.name}</span>}
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">Role / Designation *</label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({...formData, role: e.target.value})}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs bg-white"
                >
                  <option value="Master Tailor">Master Tailor</option>
                  <option value="Senior Seamstress">Senior Seamstress</option>
                  <option value="Bridal Specialist">Bridal Specialist</option>
                  <option value="Embroidery Master">Embroidery Master</option>
                  <option value="Finishing Assistant">Finishing Assistant</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">Phone Number *</label>
                <input
                  type="text"
                  value={formData.phone}
                  onChange={(e) => setFormData({...formData, phone: e.target.value})}
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-xs"
                />
                {formErrors.phone && <span className="text-[10px] text-rose-500 block mt-1">{formErrors.phone}</span>}
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">Active Status</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({...formData, status: e.target.value as any})}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs bg-white"
                >
                  <option value="Active">Active Duty</option>
                  <option value="On Leave">On Leave</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 mt-5 border-t border-slate-150 pt-4">
              <button 
                id="cancel-edit-employee"
                onClick={() => setIsEditOpen(false)} 
                className="px-4 py-2 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-xl text-xs font-semibold transition"
              >
                Cancel
              </button>
              <button 
                id="confirm-edit-employee"
                onClick={handleSaveEdit} 
                className="px-4.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition shadow-md"
              >
                Save Updates
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRM DIALOG: Delete Employee */}
      {isDeleteOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 border border-slate-150 shadow-2xl">
            <div className="flex items-center space-x-3 text-rose-600 mb-3">
              <div className="p-2 rounded-xl bg-rose-50">
                <AlertTriangle className="w-5 h-5 text-rose-600" />
              </div>
              <h3 className="font-extrabold text-sm tracking-tight text-slate-950">Confirm Removal</h3>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed mb-6">
              Are you sure you want to delete <strong>{activeEmployee?.name}</strong>? Unassigning them from active tickets might cause workshop timeline bottlenecks.
            </p>
            <div className="flex justify-end gap-2">
              <button 
                id="cancel-delete-employee"
                onClick={() => setIsDeleteOpen(false)} 
                className="px-4 py-2 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-xl text-xs font-semibold transition"
              >
                Keep Record
              </button>
              <button 
                id="confirm-delete-employee"
                onClick={handleDeleteEmployee} 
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
