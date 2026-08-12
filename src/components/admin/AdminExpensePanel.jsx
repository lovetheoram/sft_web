import React, { useEffect, useState, useMemo } from "react";
import { useAuth } from "../../context/AuthContext";
import financeService from "../../services/financeService";
import buildingService from "../../services/buildingService";
import DataTable from "../common/DataTable";
import LoadingSpinner from "../common/LoadingSpinner";
import useToast from "../../hooks/useToast";

const getTodayStr = () => new Date().toISOString().split("T")[0];

const getFirstDayOfMonthStr = () => {
  const d = new Date();
  d.setDate(1);
  return d.toISOString().split("T")[0];
};

const AdminExpensePanel = () => {
  const { isSuperAdmin } = useAuth();
  const { toast } = useToast();

  const todayStr = getTodayStr();

  // Filters state — defaults to All Dates
  const [buildings, setBuildings] = useState([]);
  const [selectedBuildingId, setSelectedBuildingId] = useState("");
  const [categories, setCategories] = useState([]);
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [minAmount, setMinAmount] = useState("");
  const [maxAmount, setMaxAmount] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [datePreset, setDatePreset] = useState("all"); // "all" | "today" | "this_month"

  // Pagination state
  const [expenses, setExpenses] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [fetched, setFetched] = useState(false);

  // Edit Modal state
  const [selectedExpenseForEdit, setSelectedExpenseForEdit] = useState(null);
  const [editCategoryId, setEditCategoryId] = useState("");
  const [editAmount, setEditAmount] = useState("");
  const [editDate, setEditDate] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editFile, setEditFile] = useState(null);
  const [submittingEdit, setSubmittingEdit] = useState(false);

  // Delete Modal state
  const [selectedExpenseForDelete, setSelectedExpenseForDelete] = useState(null);
  const [submittingDelete, setSubmittingDelete] = useState(false);

  // Load metadata on mount
  useEffect(() => {
    const initMetadata = async () => {
      try {
        const catList = await buildingService.getCategories();
        if (Array.isArray(catList)) setCategories(catList);

        if (isSuperAdmin) {
          const bList = await buildingService.getBuildings();
          if (Array.isArray(bList) && bList.length > 0) {
            setBuildings(bList);
            setSelectedBuildingId(bList[0].id);
          }
        }
      } catch (err) {
        console.error("Failed to load metadata", err);
      }
    };
    initMetadata();
  }, [isSuperAdmin]);

  // Fetch paginated expenses
  const loadExpensesPage = async (page = 1, overrideFilters = {}) => {
    setLoading(true);
    try {
      const activeBuilding = overrideFilters.buildingId !== undefined ? overrideFilters.buildingId : selectedBuildingId;
      const activeCategory = overrideFilters.categoryFilter !== undefined ? overrideFilters.categoryFilter : categoryFilter;
      const activeStart = overrideFilters.startDate !== undefined ? overrideFilters.startDate : startDate;
      const activeEnd = overrideFilters.endDate !== undefined ? overrideFilters.endDate : endDate;
      const activeMin = overrideFilters.minAmount !== undefined ? overrideFilters.minAmount : minAmount;
      const activeMax = overrideFilters.maxAmount !== undefined ? overrideFilters.maxAmount : maxAmount;

      const params = {
        limit: 10,
        offset: (page - 1) * 10,
      };

      if (isSuperAdmin && activeBuilding) {
        params.building_id = activeBuilding;
      }
      if (activeCategory && activeCategory !== "all") {
        params.category_id = activeCategory;
      }
      if (activeStart) params.start_date = activeStart;
      if (activeEnd) params.end_date = activeEnd;
      if (activeMin) params.min_amount = activeMin;
      if (activeMax) params.max_amount = activeMax;

      const res = await financeService.getExpenses(params);
      let results = [];
      let total = 0;

      if (Array.isArray(res)) {
        results = res;
        total = res.length;
      } else if (res && res.results) {
        results = res.results;
        total = res.count || res.results.length;
      }

      setExpenses(results);
      setTotalCount(total);
      setCurrentPage(page);
      setFetched(true);
    } catch (err) {
      console.error("Failed to fetch expenses", err);
      toast.error("Failed to load expense records.");
    } finally {
      setLoading(false);
    }
  };

  // Auto-fetch expenses & categories when building or category filter changes
  useEffect(() => {
    const refreshCategories = async () => {
      try {
        const params = isSuperAdmin && selectedBuildingId ? { building_id: selectedBuildingId } : {};
        const catList = await buildingService.getCategories(params);
        if (Array.isArray(catList)) {
          const seen = new Set();
          const uniqueCats = [];
          for (const cat of catList) {
            const key = (cat.name || "").trim().toLowerCase().replace(/\s+/g, " ");
            if (!seen.has(key)) {
              seen.add(key);
              uniqueCats.push(cat);
            }
          }
          setCategories(uniqueCats);
        }
      } catch (err) {
        console.error("Failed to refresh categories for building", err);
      }
    };
    refreshCategories();
    loadExpensesPage(1);
  }, [selectedBuildingId, categoryFilter]);

  // Date Preset Handlers
  const handleSelectPreset = (preset) => {
    setDatePreset(preset);
    let s = "";
    let e = "";
    if (preset === "today") {
      s = todayStr;
      e = todayStr;
    } else if (preset === "this_month") {
      s = getFirstDayOfMonthStr();
      e = todayStr;
    } else if (preset === "all") {
      s = "";
      e = "";
    }
    setStartDate(s);
    setEndDate(e);
    loadExpensesPage(1, { startDate: s, endDate: e });
  };

  const handleResetFilters = () => {
    setCategoryFilter("all");
    setDatePreset("all");
    setStartDate("");
    setEndDate("");
    setMinAmount("");
    setMaxAmount("");
    setSearchQuery("");
    loadExpensesPage(1, {
      categoryFilter: "all",
      startDate: "",
      endDate: "",
      minAmount: "",
      maxAmount: "",
    });
  };

  // Edit Handlers
  const handleOpenEditModal = (expense) => {
    setSelectedExpenseForEdit(expense);
    setEditCategoryId(typeof expense.category === "object" ? expense.category?.id : expense.category || "");
    setEditAmount(expense.amount || "");
    setEditDate(expense.date || "");
    setEditDescription(expense.description || "");
    setEditFile(null);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!selectedExpenseForEdit) return;
    if (!editAmount || !editDate) {
      toast.warning("Please fill in required fields (Amount and Date).");
      return;
    }
    const targetId = selectedExpenseForEdit.id;
    setSubmittingEdit(true);
    try {
      let payload;
      if (editFile) {
        payload = new FormData();
        if (editCategoryId) payload.append("category_id", editCategoryId);
        payload.append("amount", editAmount);
        payload.append("date", editDate);
        payload.append("description", editDescription);
        payload.append("bill_attachment", editFile);
      } else {
        payload = {
          category_id: editCategoryId ? Number(editCategoryId) : null,
          amount: Number(editAmount),
          date: editDate,
          description: editDescription,
        };
      }

      const updated = await financeService.updateExpense(targetId, payload);
      toast.success(`Expense record #${targetId} updated successfully!`);

      // Instant Local State Update — zero network re-fetch
      const selectedCatObj = categories.find((c) => String(c.id) === String(editCategoryId));
      setExpenses((prev) =>
        prev.map((item) =>
          item.id === targetId
            ? {
                ...item,
                ...updated,
                amount: Number(editAmount),
                date: editDate,
                description: editDescription,
                category: selectedCatObj || item.category,
                categoryName: selectedCatObj ? selectedCatObj.name : item.categoryName,
              }
            : item
        )
      );

      setSelectedExpenseForEdit(null);
    } catch (err) {
      console.error("Expense edit failed", err);
      toast.error("Failed to update expense record.");
    } finally {
      setSubmittingEdit(false);
    }
  };

  // Delete Handlers — Instant Optimistic UI Update
  const handleOpenDeleteModal = (expense) => {
    setSelectedExpenseForDelete(expense);
  };

  const handleConfirmDelete = async () => {
    if (!selectedExpenseForDelete) return;
    const targetId = selectedExpenseForDelete.id;
    setSubmittingDelete(true);

    // Instant Local State Removal
    setExpenses((prev) => prev.filter((item) => item.id !== targetId));
    setTotalCount((prev) => Math.max(0, prev - 1));
    setSelectedExpenseForDelete(null);

    try {
      await financeService.deleteExpense(targetId);
      toast.info(`Expense record #${targetId} deleted successfully.`);
    } catch (err) {
      console.error("Expense delete failed", err);
      toast.error("Failed to delete expense record.");
      // Rollback on network failure
      loadExpensesPage(currentPage);
    } finally {
      setSubmittingDelete(false);
    }
  };

  // Client-side search filtering
  const filteredRows = useMemo(() => {
    return expenses
      .map((item) => {
        const categoryName = typeof item.category === "object" ? item.category?.name : item.category_name || "General";
        return {
          ...item,
          categoryName,
        };
      })
      .filter((item) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
          String(item.id).includes(q) ||
          (item.description && item.description.toLowerCase().includes(q)) ||
          (item.categoryName && item.categoryName.toLowerCase().includes(q)) ||
          String(item.amount).includes(q) ||
          (item.date && item.date.includes(q))
        );
      });
  }, [expenses, searchQuery]);

  const totalPages = Math.ceil(totalCount / 10) || 1;

  const columns = [
    { key: "id", label: "ID", render: (v) => <span className="font-mono font-bold text-xs">#{v}</span> },
    {
      key: "categoryName",
      label: "Category",
      render: (v) => (
        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
          {v}
        </span>
      ),
    },
    {
      key: "amount",
      label: "Outflow Amount",
      align: "right",
      render: (v) => <span className="font-bold font-mono text-rose-600">₹{Number(v || 0).toLocaleString()}</span>,
    },
    { key: "date", label: "Date", render: (v) => <span className="font-mono text-slate-500 text-xs">{v}</span> },
    { key: "description", label: "Vendor / Notes", render: (v) => <span className="text-xs text-slate-600 truncate max-w-[180px]">{v || "—"}</span> },
    {
      key: "bill_attachment",
      label: "Invoice",
      align: "center",
      render: (v) => (
        v ? (
          <a href={v} target="_blank" rel="noopener noreferrer" className="text-xs text-sky-600 underline font-semibold hover:text-sky-800">
            📄 Invoice
          </a>
        ) : (
          <span className="text-slate-300 text-xs">—</span>
        )
      ),
    },
    {
      key: "actions",
      label: "Audit Actions",
      align: "right",
      render: (_, row) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            onClick={() => handleOpenEditModal(row)}
            className="px-2.5 py-1 text-xs font-semibold text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-lg transition"
          >
            ✏️ Edit
          </button>
          <button
            onClick={() => handleOpenDeleteModal(row)}
            className="px-2.5 py-1 text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition"
          >
            🗑️ Delete
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5 max-w-5xl mx-auto">
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
        {/* Controls Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              🧾 Expense Audit Ledger
              {fetched && <span className="text-xs text-slate-400 font-normal">{totalCount} total entries</span>}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Operational expense outflows, vendor invoices, and category audit breakdown (10 per page)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isSuperAdmin && buildings.length > 0 && (
              <select
                value={selectedBuildingId}
                onChange={(e) => setSelectedBuildingId(e.target.value)}
                className="bg-white border border-slate-300 text-slate-700 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-sky-500 font-medium"
              >
                {buildings.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            )}

            {/* Category Filter */}
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="bg-white border border-slate-300 text-slate-700 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-sky-500 font-medium"
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>

            <button
              onClick={() => loadExpensesPage(currentPage)}
              className="text-xs font-semibold text-slate-600 hover:text-sky-700 bg-slate-50 border border-slate-200 px-3 py-2 rounded-lg transition"
            >
              🔄 Refresh
            </button>
          </div>
        </div>

        {/* Complete Filters Suite — Date Presets, Range, Amount & Search */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            {/* Quick Date Presets */}
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-slate-600 mr-1">Date Scope:</span>
              <button
                onClick={() => handleSelectPreset("today")}
                className={`px-2.5 py-1 rounded-lg font-semibold transition ${
                  datePreset === "today"
                    ? "bg-sky-600 text-white shadow-xs"
                    : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                }`}
              >
                📅 Today
              </button>
              <button
                onClick={() => handleSelectPreset("this_month")}
                className={`px-2.5 py-1 rounded-lg font-semibold transition ${
                  datePreset === "this_month"
                    ? "bg-sky-600 text-white shadow-xs"
                    : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                }`}
              >
                🗓️ This Month
              </button>
              <button
                onClick={() => handleSelectPreset("all")}
                className={`px-2.5 py-1 rounded-lg font-semibold transition ${
                  datePreset === "all"
                    ? "bg-sky-600 text-white shadow-xs"
                    : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                }`}
              >
                🌐 All Dates
              </button>
            </div>

            <button
              onClick={handleResetFilters}
              className="text-[11px] font-semibold text-rose-600 hover:text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-1 rounded-lg transition"
            >
              🔄 Reset All Filters
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5 text-xs">
            {/* Custom Start Date */}
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">From Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setDatePreset("custom");
                  setStartDate(e.target.value);
                  loadExpensesPage(1, { startDate: e.target.value });
                }}
                className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-slate-800 focus:outline-none focus:border-sky-500 font-medium"
              />
            </div>

            {/* Custom End Date */}
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">To Date</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => {
                  setDatePreset("custom");
                  setEndDate(e.target.value);
                  loadExpensesPage(1, { endDate: e.target.value });
                }}
                className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-slate-800 focus:outline-none focus:border-sky-500 font-medium"
              />
            </div>

            {/* Min Amount */}
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Min Amount (₹)</label>
              <input
                type="number"
                placeholder="e.g. 500"
                value={minAmount}
                onChange={(e) => {
                  setMinAmount(e.target.value);
                  loadExpensesPage(1, { minAmount: e.target.value });
                }}
                className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-slate-800 focus:outline-none focus:border-sky-500 font-mono"
              />
            </div>

            {/* Max Amount */}
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Max Amount (₹)</label>
              <input
                type="number"
                placeholder="e.g. 50000"
                value={maxAmount}
                onChange={(e) => {
                  setMaxAmount(e.target.value);
                  loadExpensesPage(1, { maxAmount: e.target.value });
                }}
                className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-slate-800 focus:outline-none focus:border-sky-500 font-mono"
              />
            </div>
          </div>
        </div>

        {/* Filter Search Bar */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400 text-xs">🔍</span>
            <input
              type="text"
              placeholder="Search expense records by ID, category, vendor, description, or amount..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-sky-500 transition"
            />
          </div>
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="text-xs font-semibold text-slate-500 hover:text-slate-700 bg-slate-100 px-3 py-2 rounded-xl transition"
            >
              Clear
            </button>
          )}
        </div>

        {loading ? (
          <div className="py-10 flex justify-center">
            <LoadingSpinner size="md" label="Loading expense audit logs..." />
          </div>
        ) : (
          <div className="space-y-4">
            <DataTable
              columns={columns}
              data={filteredRows}
              searchable={false}
              emptyIcon="🧾"
              emptyMessage="No expense records match your search filter or date range."
              compact
            />

            {/* Standard Page-by-Page Pagination Controls */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-slate-200 text-xs">
              <div className="text-slate-500 font-medium">
                Showing <span className="font-semibold text-slate-800">{totalCount > 0 ? (currentPage - 1) * 10 + 1 : 0}</span> to{" "}
                <span className="font-semibold text-slate-800">{Math.min(currentPage * 10, totalCount)}</span> of{" "}
                <span className="font-semibold text-slate-800">{totalCount}</span> entries
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => loadExpensesPage(currentPage - 1)}
                  disabled={currentPage <= 1 || loading}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 bg-white hover:bg-slate-50 font-semibold disabled:opacity-40 transition"
                >
                  ← Previous
                </button>

                <span className="px-3 py-1.5 rounded-lg bg-sky-50 text-sky-700 font-bold border border-sky-200">
                  Page {currentPage} of {totalPages}
                </span>

                <button
                  onClick={() => loadExpensesPage(currentPage + 1)}
                  disabled={currentPage >= totalPages || loading}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 bg-white hover:bg-slate-50 font-semibold disabled:opacity-40 transition"
                >
                  Next →
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Interactive Edit Expense Modal */}
      {selectedExpenseForEdit && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <form onSubmit={handleSaveEdit} className="bg-white rounded-2xl shadow-xl border border-slate-100 w-full max-w-md p-6 space-y-4 relative animate-in fade-in duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">Edit Expense Record #{selectedExpenseForEdit.id}</h3>
              <button type="button" onClick={() => setSelectedExpenseForEdit(null)} className="text-slate-400 hover:text-slate-600 font-bold">✕</button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Expense Category</label>
                <select
                  value={editCategoryId}
                  onChange={(e) => setEditCategoryId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-800 font-semibold focus:outline-none focus:border-sky-500"
                >
                  <option value="">Select Category...</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Outflow Amount (₹) *</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={editAmount}
                  onChange={(e) => setEditAmount(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900 font-mono focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Expense Date *</label>
                <input
                  type="date"
                  required
                  value={editDate}
                  onChange={(e) => setEditDate(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900 focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Vendor / Description</label>
                <textarea
                  rows="3"
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900 focus:outline-none focus:border-sky-500 resize-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Replace Invoice Proof (Optional)</label>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={(e) => setEditFile(e.target.files[0] || null)}
                  className="w-full text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-sky-50 file:text-sky-700 hover:file:bg-sky-100"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setSelectedExpenseForEdit(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingEdit}
                className="px-5 py-2 text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 disabled:opacity-50 rounded-xl shadow-xs transition"
              >
                {submittingEdit ? "Saving..." : "Save Expense Updates"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Interactive Delete Confirmation Modal */}
      {selectedExpenseForDelete && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-100 w-full max-w-sm p-6 space-y-4 relative animate-in fade-in duration-150 text-center">
            <div className="text-4xl">⚠️</div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-900">Delete Expense Record #{selectedExpenseForDelete.id}?</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                This action is permanent. The expense outflow of <strong>₹{selectedExpenseForDelete.amount}</strong> will be purged from the audit log.
              </p>
            </div>

            <div className="flex items-center justify-center gap-2 pt-2 border-t border-slate-100">
              <button
                onClick={() => setSelectedExpenseForDelete(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDelete}
                disabled={submittingDelete}
                className="px-5 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 rounded-xl shadow-xs transition"
              >
                {submittingDelete ? "Deleting..." : "Confirm Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminExpensePanel;