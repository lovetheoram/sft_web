import React, { useEffect, useState, useMemo } from "react";
import { useAuth } from "../../context/AuthContext";
import financeService from "../../services/financeService";
import buildingService from "../../services/buildingService";
import DataTable from "../common/DataTable";
import LoadingSpinner from "../common/LoadingSpinner";
import useToast from "../../hooks/useToast";

const AdminIncomePanel = () => {
  const { isSuperAdmin } = useAuth();
  const { toast } = useToast();

  const [buildings, setBuildings] = useState([]);
  const [selectedBuildingId, setSelectedBuildingId] = useState("");
  const [yearFilter, setYearFilter] = useState(new Date().getFullYear());
  const [statusFilter, setStatusFilter] = useState("pending"); // Default view: Not Verified (Pending)
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [minAmount, setMinAmount] = useState("");
  const [maxAmount, setMaxAmount] = useState("");

  // Pagination state (10 items/page)
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [incomes, setIncomes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetched, setFetched] = useState(false);
  const [error, setError] = useState(null);

  // Modals state
  const [selectedIncomeForReject, setSelectedIncomeForReject] = useState(null);
  const [rejectReason, setRejectReason] = useState("");
  const [submittingReject, setSubmittingReject] = useState(false);

  const [selectedIncomeForEdit, setSelectedIncomeForEdit] = useState(null);
  const [editAmount, setEditAmount] = useState("");
  const [editDate, setEditDate] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editSpecialCharge, setEditSpecialCharge] = useState("");
  const [specialChargesList, setSpecialChargesList] = useState([]);
  const [submittingEdit, setSubmittingEdit] = useState(false);

  const [selectedIncomeForDelete, setSelectedIncomeForDelete] = useState(null);
  const [submittingDelete, setSubmittingDelete] = useState(false);

  // Load building list if Super Admin
  useEffect(() => {
    if (!isSuperAdmin) return;
    const loadBuildings = async () => {
      try {
        const list = await buildingService.getBuildings();
        if (Array.isArray(list) && list.length > 0) {
          setBuildings(list);
          setSelectedBuildingId(list[0].id);
        }
      } catch (err) {
        console.error("Failed to load buildings", err);
      }
    };
    loadBuildings();
  }, [isSuperAdmin]);

  // Main Paginated & Filtered Data Fetcher
  const loadIncomesData = async (page = 1, overrideFilters = {}) => {
    setLoading(true);
    setError(null);
    try {
      const activeStatus = overrideFilters.status !== undefined ? overrideFilters.status : statusFilter;
      const activeBuilding = overrideFilters.buildingId !== undefined ? overrideFilters.buildingId : selectedBuildingId;
      const activeStart = overrideFilters.startDate !== undefined ? overrideFilters.startDate : startDate;
      const activeEnd = overrideFilters.endDate !== undefined ? overrideFilters.endDate : endDate;
      const activeMin = overrideFilters.minAmount !== undefined ? overrideFilters.minAmount : minAmount;
      const activeMax = overrideFilters.maxAmount !== undefined ? overrideFilters.maxAmount : maxAmount;

      const params = {
        scope: "all",
        limit: 10,
        offset: (page - 1) * 10,
      };

      if (activeStatus && activeStatus !== "all") {
        params.status = activeStatus;
      }
      if (isSuperAdmin && activeBuilding) {
        params.building_id = activeBuilding;
      }
      if (activeStart) params.start_date = activeStart;
      if (activeEnd) params.end_date = activeEnd;
      if (activeMin) params.min_amount = activeMin;
      if (activeMax) params.max_amount = activeMax;

      const res = await financeService.getIncomes(params);

      if (res && Array.isArray(res.results)) {
        setIncomes(res.results);
        setTotalCount(res.count || res.results.length);
      } else if (Array.isArray(res)) {
        setIncomes(res);
        setTotalCount(res.length);
      } else {
        setIncomes([]);
        setTotalCount(0);
      }
      setFetched(true);
      setCurrentPage(page);
    } catch (err) {
      console.error("Error fetching paginated incomes:", err);
      setError("Failed to load income records.");
    } finally {
      setLoading(false);
    }
  };

  // Auto-load page 1 data on component mount
  useEffect(() => {
    loadIncomesData(1);
  }, []);

  // Re-fetch when building selection changes
  useEffect(() => {
    if (fetched && selectedBuildingId) {
      loadIncomesData(1, { buildingId: selectedBuildingId });
    }
  }, [selectedBuildingId]);

  // ── Actions ──────────────────────────────────────────────────────────────────
  const handleVerify = async (id) => {
    try {
      await financeService.verifyIncome(id);
      toast.success(`Income #${id} verified successfully!`);
      loadIncomesData(currentPage);
    } catch (err) {
      console.error("Verification failed", err);
      toast.error("Failed to verify income.");
    }
  };

  // Reject Modal Handlers
  const handleOpenRejectModal = (income) => {
    setSelectedIncomeForReject(income);
    setRejectReason("");
  };

  const handleConfirmReject = async (e) => {
    e.preventDefault();
    if (!selectedIncomeForReject) return;
    setSubmittingReject(true);
    try {
      await financeService.rejectIncome(selectedIncomeForReject.id, rejectReason);
      toast.warning(`Income #${selectedIncomeForReject.id} rejected and resident notified.`);
      setSelectedIncomeForReject(null);
      loadIncomesData(currentPage);
    } catch (err) {
      console.error("Rejection failed", err);
      toast.error("Failed to reject income record.");
    } finally {
      setSubmittingReject(false);
    }
  };

  // Edit Modal Handlers
  const handleOpenEditModal = async (income) => {
    setSelectedIncomeForEdit(income);
    setEditAmount(income.amount || "");
    setEditDate(income.date || "");
    setEditDesc(income.description || "");
    setEditSpecialCharge(income.special_charge_id || income.special_charge?.id || "");

    try {
      const scData = await financeService.getSpecialCharges();
      const list = Array.isArray(scData) ? scData : (scData.results || []);
      setSpecialChargesList(list);
    } catch (err) {
      console.warn("Failed to fetch special charges", err);
      setSpecialChargesList([]);
    }
  };

  const handleConfirmEdit = async (e) => {
    e.preventDefault();
    if (!selectedIncomeForEdit) return;
    setSubmittingEdit(true);
    try {
      const payload = {
        amount: Number(editAmount),
        date: editDate,
        description: editDesc,
        special_charge_id: editSpecialCharge ? Number(editSpecialCharge) : null,
      };
      await financeService.updateIncome(selectedIncomeForEdit.id, payload);
      toast.success(`Income #${selectedIncomeForEdit.id} updated successfully!`);
      setSelectedIncomeForEdit(null);
      loadIncomesData(currentPage);
    } catch (err) {
      console.error("Edit failed", err);
      toast.error("Failed to update income record.");
    } finally {
      setSubmittingEdit(false);
    }
  };

  // Delete Modal Handlers
  const handleOpenDeleteModal = (income) => {
    setSelectedIncomeForDelete(income);
  };

  const handleConfirmDelete = async () => {
    if (!selectedIncomeForDelete) return;
    const targetId = selectedIncomeForDelete.id;
    setSubmittingDelete(true);

    // Instant local state update
    setIncomes((prev) => prev.filter((item) => item.id !== targetId));
    setTotalCount((prev) => Math.max(0, prev - 1));
    setSelectedIncomeForDelete(null);

    try {
      await financeService.deleteIncome(targetId);
      toast.info(`Income #${targetId} deleted. Resident notified.`);
    } catch (err) {
      console.error("Delete failed", err);
      toast.error("Failed to delete income record.");
      loadIncomesData(currentPage);
    } finally {
      setSubmittingDelete(false);
    }
  };

  // Filter Handlers
  const handleStatusChange = (newStatus) => {
    setStatusFilter(newStatus);
    loadIncomesData(1, { status: newStatus });
  };

  const handleStartDateChange = (val) => {
    setStartDate(val);
    loadIncomesData(1, { startDate: val });
  };

  const handleEndDateChange = (val) => {
    setEndDate(val);
    loadIncomesData(1, { endDate: val });
  };

  const handleMinAmountChange = (val) => {
    setMinAmount(val);
    loadIncomesData(1, { minAmount: val });
  };

  const handleMaxAmountChange = (val) => {
    setMaxAmount(val);
    loadIncomesData(1, { maxAmount: val });
  };

  const handleResetFilters = () => {
    setStatusFilter("pending");
    setYearFilter(new Date().getFullYear());
    setStartDate("");
    setEndDate("");
    setMinAmount("");
    setMaxAmount("");
    loadIncomesData(1, {
      status: "pending",
      startDate: "",
      endDate: "",
      minAmount: "",
      maxAmount: "",
    });
  };

  // Prepared rows for DataTable
  const preparedRows = useMemo(() => {
    return incomes
      .map((item) => {
        const u = typeof item.member === "object" ? item.member?.user : null;
        const memberName = u?.username || (typeof item.member === "string" ? item.member : "");
        const flatNum = u?.flat?.number || "";
        const createdDateStr = item.created_at ? item.created_at.split("T")[0] : "";
        return {
          ...item,
          memberName,
          flatNum,
          createdDateStr,
        };
      })
      .filter((item) => {
        // Client-side year filter check if specified
        const itemYear = new Date(item.date).getFullYear();
        if (yearFilter && itemYear !== Number(yearFilter)) return false;
        return true;
      });
  }, [incomes, yearFilter]);

  const columns = [
    { key: "id", label: "Txn ID", render: (v) => <span className="font-mono font-bold text-xs">#{v}</span> },
    {
      key: "created_at",
      label: "Created On",
      render: (_, row) => (
        <span className="font-mono text-[11px] text-slate-500">
          {row.createdDateStr || "—"}
        </span>
      ),
    },
    {
      key: "member",
      label: "Member / Flat",
      render: (_, row) => (
        <div>
          <p className="font-semibold text-slate-900 text-xs">{row.memberName || "—"}</p>
          <p className="text-[10px] text-slate-400 font-mono">Flat {row.flatNum || "—"}</p>
        </div>
      ),
    },
    {
      key: "amount",
      label: "Amount",
      align: "right",
      render: (v) => <span className="font-bold font-mono text-emerald-700">₹{Number(v || 0).toLocaleString()}</span>,
    },
    { key: "date", label: "Pay Date", render: (v) => <span className="font-mono text-slate-600 text-xs">{v}</span> },
    {
      key: "status",
      label: "Status",
      render: (v) => {
        const styles = {
          verified: "bg-emerald-50 text-emerald-700 border-emerald-200",
          fraud: "bg-rose-50 text-rose-700 border-rose-200",
        };
        const labels = { verified: "✓ Verified", fraud: "✕ Rejected" };
        const cls = styles[v] || "bg-amber-50 text-amber-700 border-amber-200";
        return <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${cls}`}>{labels[v] || "◷ Pending"}</span>;
      },
    },
    {
      key: "description",
      label: "Remarks / Proof",
      render: (v, row) => (
        <div className="space-y-0.5">
          <p className="text-xs text-slate-600 truncate max-w-[140px]" title={v}>{v || "—"}</p>
          {row.payment_proof && (
            <a href={row.payment_proof} target="_blank" rel="noopener noreferrer" className="text-[10px] text-sky-600 underline font-semibold block">
              📄 View Proof
            </a>
          )}
        </div>
      ),
    },
    {
      key: "actions",
      label: "Actions",
      align: "right",
      sortable: false,
      render: (_, row) => (
        <div className="flex items-center justify-end gap-1 flex-wrap">
          {row.status !== "verified" && (
            <button
              onClick={() => handleVerify(row.id)}
              className="bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-semibold text-[10px] px-2 py-1 rounded transition shadow-sm"
              title="Approve / Verify Income"
            >
              ✓ Approve
            </button>
          )}
          {row.status !== "fraud" && (
            <button
              onClick={() => handleOpenRejectModal(row)}
              className="bg-amber-600 hover:bg-amber-700 active:bg-amber-800 text-white font-semibold text-[10px] px-2 py-1 rounded transition shadow-sm"
              title="Reject Income (with audit log & notification)"
            >
              ✕ Reject
            </button>
          )}
          <button
            onClick={() => handleOpenEditModal(row)}
            className="bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 font-semibold text-[10px] px-2 py-1 rounded transition"
            title="Edit Payment Details"
          >
            ✏️ Edit
          </button>
          <button
            onClick={() => handleOpenDeleteModal(row)}
            className="bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-semibold text-[10px] px-2 py-1 rounded transition"
            title="Delete Payment (sends notification to resident)"
          >
            🗑️ Delete
          </button>
        </div>
      ),
    },
  ];

  const totalPages = Math.max(1, Math.ceil(totalCount / 10));

  return (
    <div className="space-y-5 max-w-5xl mx-auto">
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
        {/* Controls Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              💰 Income Audit & Ledger Control
              {fetched && <span className="text-xs text-slate-400 font-normal">{totalCount} total entries</span>}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Audit, approve, reject, edit or delete income records submitted by members (10 per page)
            </p>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            {isSuperAdmin && (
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

            <button
              onClick={() => loadIncomesData(currentPage)}
              disabled={loading}
              className="text-xs font-semibold text-slate-600 hover:text-sky-700 bg-slate-50 border border-slate-200 px-3 py-2 rounded-lg transition flex items-center gap-1 disabled:opacity-50"
            >
              🔄 Refresh
            </button>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="bg-slate-50/70 border border-slate-200 rounded-xl p-3.5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700 flex items-center gap-1">
              🔍 Filter Income Records
            </span>
            <button
              onClick={handleResetFilters}
              className="text-[11px] font-semibold text-sky-600 hover:underline"
            >
              Reset Filters
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5 text-xs">
            {/* Status Filter — Defaulting to Pending */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">Status</label>
              <select
                value={statusFilter}
                onChange={(e) => handleStatusChange(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1 text-slate-800 focus:outline-none focus:border-sky-500 font-bold text-amber-700 bg-amber-50/30"
              >
                <option value="pending">◷ Pending (Not Verified)</option>
                <option value="verified">✓ Verified</option>
                <option value="fraud">✕ Rejected</option>
                <option value="all">All Statuses</option>
              </select>
            </div>

            {/* Year Filter */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">Year</label>
              <select
                value={yearFilter}
                onChange={(e) => setYearFilter(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1 text-slate-800 focus:outline-none focus:border-sky-500"
              >
                <option value="">All Years</option>
                {[...Array(5)].map((_, i) => {
                  const y = new Date().getFullYear() - i;
                  return <option key={y} value={y}>{y}</option>;
                })}
              </select>
            </div>

            {/* Pay Date Start */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">Pay Date From</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => handleStartDateChange(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1 text-slate-800 focus:outline-none focus:border-sky-500"
              />
            </div>

            {/* Pay Date End */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">Pay Date To</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => handleEndDateChange(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1 text-slate-800 focus:outline-none focus:border-sky-500"
              />
            </div>

            {/* Min Amount */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">Min Amount (₹)</label>
              <input
                type="number"
                placeholder="Min"
                value={minAmount}
                onChange={(e) => handleMinAmountChange(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1 text-slate-800 focus:outline-none focus:border-sky-500"
              />
            </div>

            {/* Max Amount */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">Max Amount (₹)</label>
              <input
                type="number"
                placeholder="Max"
                value={maxAmount}
                onChange={(e) => handleMaxAmountChange(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1 text-slate-800 focus:outline-none focus:border-sky-500"
              />
            </div>
          </div>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm px-4 py-3 rounded-xl">❌ {error}</div>
        )}

        {loading ? (
          <div className="py-10 flex justify-center">
            <LoadingSpinner size="md" label="Loading income records..." />
          </div>
        ) : (
          <div className="space-y-4">
            <DataTable
              columns={columns}
              data={preparedRows}
              searchKeys={["id", "date", "createdDateStr", "description", "memberName", "flatNum", "amount", "status"]}
              emptyIcon="💰"
              emptyMessage="No income records match the selected filters."
              compact
            />

            {/* Standard Page-by-Page Pagination Controls */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-slate-100 text-xs">
              <div className="text-slate-500 font-medium">
                Showing <span className="font-semibold text-slate-800">{totalCount > 0 ? (currentPage - 1) * 10 + 1 : 0}</span> to{" "}
                <span className="font-semibold text-slate-800">{Math.min(currentPage * 10, totalCount)}</span> of{" "}
                <span className="font-semibold text-slate-800">{totalCount}</span> entries
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => loadIncomesData(currentPage - 1)}
                  disabled={currentPage === 1 || loading}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition"
                >
                  ← Previous
                </button>

                <span className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 font-bold font-mono">
                  Page {currentPage} of {totalPages}
                </span>

                <button
                  onClick={() => loadIncomesData(currentPage + 1)}
                  disabled={currentPage >= totalPages || loading}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition"
                >
                  Next →
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── REJECT MODAL ── */}
      {selectedIncomeForReject && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-100 w-full max-w-md p-6 space-y-4 relative animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600 font-bold text-base">
                  ✕
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Reject Income Record</h3>
                  <p className="text-xs text-slate-500">Flags payment as rejected & notifies resident</p>
                </div>
              </div>
              <button onClick={() => setSelectedIncomeForReject(null)} className="text-slate-400 hover:text-slate-600 text-xl font-bold p-1">✕</button>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs space-y-1">
              <p><span className="font-semibold text-slate-600">Member:</span> {selectedIncomeForReject.memberName} (Flat {selectedIncomeForReject.flatNum})</p>
              <p><span className="font-semibold text-slate-600">Amount:</span> ₹{selectedIncomeForReject.amount} | <span className="font-semibold text-slate-600">Pay Date:</span> {selectedIncomeForReject.date}</p>
            </div>

            <form onSubmit={handleConfirmReject} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Rejection Reason (Optional)</label>
                <textarea
                  rows="3"
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="e.g. Invalid bank reference number / Receipt blurry..."
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-amber-500 resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setSelectedIncomeForReject(null)}
                  disabled={submittingReject}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingReject}
                  className="px-5 py-2 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 active:bg-amber-800 rounded-xl shadow-sm transition flex items-center gap-1.5 disabled:opacity-50"
                >
                  {submittingReject ? "Rejecting..." : "Confirm Rejection"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── EDIT MODAL ── */}
      {selectedIncomeForEdit && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-100 w-full max-w-md p-6 space-y-4 relative animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-600 font-bold text-base">
                  ✏️
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Edit Income Payment</h3>
                  <p className="text-xs text-slate-500">Update amount, date, description, or special charge</p>
                </div>
              </div>
              <button onClick={() => setSelectedIncomeForEdit(null)} className="text-slate-400 hover:text-slate-600 text-xl font-bold p-1">✕</button>
            </div>

            <form onSubmit={handleConfirmEdit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Amount (₹) *</label>
                <input
                  type="number"
                  required
                  min="1"
                  value={editAmount}
                  onChange={(e) => setEditAmount(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-sky-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Payment Date *</label>
                <input
                  type="date"
                  required
                  value={editDate}
                  onChange={(e) => setEditDate(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-sky-500 font-mono"
                />
              </div>

              {specialChargesList.length > 0 && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Special Charge</label>
                  <select
                    value={editSpecialCharge}
                    onChange={(e) => setEditSpecialCharge(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-sky-500"
                  >
                    <option value="">None (Regular Maintenance / General)</option>
                    {specialChargesList.map((sc) => (
                      <option key={sc.id} value={sc.id}>
                        {sc.title} (₹{sc.amount_expected})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Remarks / Description</label>
                <textarea
                  rows="2"
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-sky-500 resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedIncomeForEdit(null)}
                  disabled={submittingEdit}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingEdit}
                  className="px-5 py-2 text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 active:bg-sky-800 rounded-xl shadow-sm transition flex items-center gap-1.5 disabled:opacity-50"
                >
                  {submittingEdit ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── DELETE MODAL ── */}
      {selectedIncomeForDelete && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-100 w-full max-w-md p-6 space-y-4 relative animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600 font-bold text-base">
                  🗑️
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Delete Income Record</h3>
                  <p className="text-xs text-rose-600 font-medium">Sends deletion notification to resident</p>
                </div>
              </div>
              <button onClick={() => setSelectedIncomeForDelete(null)} className="text-slate-400 hover:text-slate-600 text-xl font-bold p-1">✕</button>
            </div>

            <div className="bg-rose-50/50 border border-rose-100 rounded-xl p-3 text-xs space-y-1">
              <p><span className="font-semibold text-slate-600">Txn ID:</span> #{selectedIncomeForDelete.id}</p>
              <p><span className="font-semibold text-slate-600">Member:</span> {selectedIncomeForDelete.memberName} (Flat {selectedIncomeForDelete.flatNum})</p>
              <p><span className="font-semibold text-slate-600">Amount:</span> ₹{selectedIncomeForDelete.amount} | <span className="font-semibold text-slate-600">Pay Date:</span> {selectedIncomeForDelete.date}</p>
            </div>

            <p className="text-xs text-slate-600">
              Are you sure you want to delete this payment record? This action is permanent and will dispatch a notification to the resident.
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setSelectedIncomeForDelete(null)}
                disabled={submittingDelete}
                className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={submittingDelete}
                className="px-5 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 active:bg-rose-800 rounded-xl shadow-sm transition flex items-center gap-1.5 disabled:opacity-50"
              >
                {submittingDelete ? "Deleting..." : "Delete Record"}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default AdminIncomePanel;
