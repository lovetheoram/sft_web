import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import financeService from "../services/financeService";
import buildingService from "../services/buildingService";
import useToast from "../hooks/useToast";
import { ToastContainer } from "./common/Toast";
import LoadingSpinner from "./common/LoadingSpinner";

const LIMIT = 10;

const IncomePage = () => {
  const { isBuildingAdmin } = useAuth();
  const { toasts, dismissToast, toast } = useToast();

  const [activeSection, setActiveSection] = useState("form"); // "form" | "history"
  const [amount, setAmount] = useState("");
  const [paymentDate, setPaymentDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [description, setDescription] = useState("");
  const [paymentProof, setPaymentProof] = useState(null);
  const [specialChargeId, setSpecialChargeId] = useState("");
  const [specialCharges, setSpecialCharges] = useState([]);
  
  // Ledger History state with pagination & filters
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Pagination & Filter States
  const [offset, setOffset] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [hasMore, setHasMore] = useState(false);

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [minAmount, setMinAmount] = useState("");
  const [maxAmount, setMaxAmount] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  useEffect(() => {
    fetchSpecialCharges();
  }, []);

  const fetchSpecialCharges = async () => {
    setLoading(true);
    try {
      const chargesRes = await buildingService.getSpecialCharges().catch(() => []);
      const listData = Array.isArray(chargesRes) ? chargesRes : (chargesRes?.results || []);
      setSpecialCharges(listData);
    } catch (err) {
      console.error("Error fetching special charges", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchHistoryData = async (resetOffset = 0, isAppend = false) => {
    if (isAppend) {
      setLoadingMore(true);
    } else {
      setLoadingHistory(true);
    }
    setError("");

    try {
      const params = {
        limit: LIMIT,
        offset: resetOffset,
      };
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;
      if (minAmount) params.min_amount = minAmount;
      if (maxAmount) params.max_amount = maxAmount;
      if (statusFilter !== "all") params.status = statusFilter;

      const res = await financeService.getIncomes(params);
      let items = [];
      let total = 0;
      let more = false;

      if (Array.isArray(res)) {
        items = res;
        total = res.length;
        more = false;
      } else {
        items = res.results || [];
        total = res.count || 0;
        more = res.has_more ?? (resetOffset + items.length < total);
      }

      if (isAppend) {
        setTransactions((prev) => [...prev, ...items]);
      } else {
        setTransactions(items);
      }

      setOffset(resetOffset);
      setTotalCount(total);
      setHasMore(more);
      setHistoryLoaded(true);
    } catch (err) {
      console.error("Error fetching income history", err);
      setError("Failed to load payment history.");
    } finally {
      setLoadingHistory(false);
      setLoadingMore(false);
    }
  };

  const handleSectionChange = (section) => {
    setActiveSection(section);
    if (section === "history" && !historyLoaded) {
      fetchHistoryData(0, false);
    }
  };

  const handleApplyFilters = (e) => {
    e?.preventDefault();
    fetchHistoryData(0, false);
  };

  const handleResetFilters = () => {
    setStartDate("");
    setEndDate("");
    setMinAmount("");
    setMaxAmount("");
    setStatusFilter("all");
    setTimeout(() => {
      fetchHistoryData(0, false);
    }, 0);
  };

  const handleLoadMore = () => {
    const nextOffset = offset + LIMIT;
    fetchHistoryData(nextOffset, true);
  };

  const handleSpecialChargeChange = (e) => {
    const selectedId = e.target.value;
    setSpecialChargeId(selectedId);
    if (selectedId) {
      const found = specialCharges.find((sc) => String(sc.id) === String(selectedId));
      const targetAmt = found?.amount_expected ?? found?.amount;
      if (targetAmt) setAmount(String(targetAmt));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!amount || Number(amount) <= 0) {
      toast.warning("Please enter a valid amount.");
      return;
    }
    setSubmitting(true);
    const formData = new FormData();
    formData.append("amount", amount);
    formData.append("date", paymentDate || new Date().toISOString().split("T")[0]);
    if (description) formData.append("description", description);
    if (specialChargeId) formData.append("special_charge", specialChargeId);
    if (paymentProof) formData.append("payment_proof", paymentProof);

    try {
      await financeService.createIncome(formData);
      toast.success(isBuildingAdmin ? "Payment logged & verified!" : "Payment submitted for review!");
      setAmount(""); 
      setDescription(""); 
      setPaymentProof(null); 
      setSpecialChargeId("");
      setPaymentDate(new Date().toISOString().split("T")[0]);
      setHistoryLoaded(false); // Force reload when user explicitly visits history tab
      setSubmitting(false);
    } catch (err) {
      console.error("Payment error", err);
      const msg = err?.response?.data?.detail || err?.response?.data?.amount?.[0] || "Submission failed.";
      toast.error(msg);
      setSubmitting(false);
    }
  };

  const getStatusBadge = (status) => {
    const styles = {
      verified: "bg-emerald-50 text-emerald-700 border-emerald-200",
      fraud: "bg-rose-50 text-rose-700 border-rose-200",
    };
    const labels = { verified: "✓ Verified", fraud: "✕ Rejected" };
    const cls = styles[status] || "bg-amber-50 text-amber-700 border-amber-200";
    const label = labels[status] || "◷ Pending";
    return <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${cls}`}>{label}</span>;
  };

  const inputCls = "w-full max-w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-base sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100 transition truncate";

  return (
    <div className="space-y-6 max-w-5xl mx-auto">

      {/* Header with Top Navigation Pills */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div>
            <h1 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              💳 My Payments & Inflows
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Submit maintenance payments and view your personal payment history
            </p>
          </div>
          {activeSection === "history" && (
            <button
              onClick={() => fetchHistoryData(0, false)}
              disabled={loadingHistory}
              className="text-xs font-semibold text-sky-700 hover:text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200 px-3 py-1.5 rounded-lg transition flex items-center gap-1.5"
            >
              🔄 Refresh History
            </button>
          )}
        </div>

        {/* Section Navigation Tabs at Top */}
        <div className="flex border-t border-slate-100 pt-3 gap-2">
          <button
            onClick={() => handleSectionChange("form")}
            className={`px-4 py-2 rounded-lg font-semibold text-xs transition flex items-center gap-1.5 ${
              activeSection === "form"
                ? "bg-sky-600 text-white shadow-sm font-bold"
                : "bg-slate-50 text-slate-600 hover:bg-sky-50 hover:text-sky-700 border border-slate-200"
            }`}
          >
            💳 New Payment Entry
          </button>

          <button
            onClick={() => handleSectionChange("history")}
            className={`px-4 py-2 rounded-lg font-semibold text-xs transition flex items-center gap-1.5 ${
              activeSection === "history"
                ? "bg-sky-600 text-white shadow-sm font-bold"
                : "bg-slate-50 text-slate-600 hover:bg-sky-50 hover:text-sky-700 border border-slate-200"
            }`}
          >
            📋 View Personal Payment Ledger {historyLoaded && `(${totalCount})`}
          </button>
        </div>
      </div>

      {/* SECTION 1: Payment Form */}
      {activeSection === "form" && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-5">
          <h2 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">
            Submit Payment
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Amount (₹) *</label>
                <input
                  id="income-amount-input"
                  type="number"
                  step="0.01"
                  required
                  className={`${inputCls} font-mono font-bold text-base`}
                  placeholder="e.g. 2500"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Payment Date *</label>
                <input
                  id="income-date-input"
                  type="date"
                  required
                  className={inputCls}
                  value={paymentDate}
                  onChange={(e) => setPaymentDate(e.target.value)}
                />
              </div>
              <div className="min-w-0">
                <label className="block text-xs font-semibold text-slate-600 mb-1">Payment Type / Special Charge</label>
                <select
                  id="income-special-charge-select"
                  className={`${inputCls} cursor-pointer`}
                  value={specialChargeId}
                  onChange={handleSpecialChargeChange}
                >
                  <option value="" className="text-slate-700">Regular Maintenance Dues</option>
                  {loading && specialCharges.length === 0 ? (
                    <option value="" disabled className="text-slate-400">Loading special charges...</option>
                  ) : (
                    specialCharges.map((sc) => (
                      <option key={sc.id} value={sc.id} className="text-slate-800 py-1">
                        {sc.title} {sc.amount_expected ? `(₹${Number(sc.amount_expected).toLocaleString()})` : ""}
                      </option>
                    ))
                  )}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Remarks / UTR Ref</label>
              <input
                id="income-description-input"
                type="text"
                className={inputCls}
                placeholder="e.g. UPI Ref: 319208492019"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Payment Proof (optional)</label>
              <input
                id="income-proof-file-input"
                type="file"
                accept="image/*,.pdf"
                onChange={(e) => e.target.files?.[0] && setPaymentProof(e.target.files[0])}
                className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-sky-100 file:text-sky-700 hover:file:bg-sky-200 transition"
              />
              {paymentProof && (
                <p className="text-xs text-sky-600 mt-1">📎 {paymentProof.name} ({Math.round(paymentProof.size / 1024)} KB)</p>
              )}
            </div>

            <button
              id="income-submit-btn"
              type="submit"
              disabled={submitting}
              className="w-full bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white font-semibold text-sm py-2.5 rounded-lg shadow-sm transition"
            >
              {submitting ? "Processing..." : "Submit Payment"}
            </button>
          </form>
        </div>
      )}

      {/* SECTION 2: Personal Transaction History (Paginated Lazy Load) */}
      {activeSection === "history" && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4">
          
          {/* Header & Filter Controls */}
          <div className="space-y-3 border-b border-slate-100 pb-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-900">📋 Personal Payment History</h2>
                <p className="text-xs text-slate-500">Showing your personal payment submissions</p>
              </div>
              <span className="text-xs font-mono font-semibold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-md">
                Showing {transactions.length} of {totalCount}
              </span>
            </div>

            {/* Filter Inputs Bar */}
            <form onSubmit={handleApplyFilters} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 pt-2">
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-0.5">Start Date</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 focus:outline-none focus:border-sky-500"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-0.5">End Date</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 focus:outline-none focus:border-sky-500"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-0.5">Min Amount (₹)</label>
                <input
                  type="number"
                  placeholder="Min"
                  value={minAmount}
                  onChange={(e) => setMinAmount(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 focus:outline-none focus:border-sky-500"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-0.5">Max Amount (₹)</label>
                <input
                  type="number"
                  placeholder="Max"
                  value={maxAmount}
                  onChange={(e) => setMaxAmount(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 focus:outline-none focus:border-sky-500"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-0.5">Status</label>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 focus:outline-none focus:border-sky-500"
                >
                  <option value="all">All Statuses</option>
                  <option value="pending">Pending</option>
                  <option value="verified">Verified</option>
                  <option value="fraud">Rejected</option>
                </select>
              </div>

              <div className="col-span-1 sm:col-span-2 lg:col-span-5 flex flex-wrap justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="px-3 py-1 text-xs font-medium text-slate-500 hover:text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition"
                >
                  Reset Filters
                </button>
                <button
                  type="submit"
                  className="px-4 py-1 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-lg transition shadow-sm"
                >
                  Apply Filters
                </button>
              </div>
            </form>
          </div>

          {loadingHistory ? (
            <div className="py-10 flex justify-center">
              <LoadingSpinner size="md" label="Loading payment history..." />
            </div>
          ) : error ? (
            <p className="text-rose-600 text-xs text-center py-4">{error}</p>
          ) : transactions.length === 0 ? (
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-8 text-center space-y-2">
              <div className="text-3xl">🧾</div>
              <p className="text-slate-500 text-sm">No payment records match your query.</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="overflow-x-auto rounded-lg border border-slate-200">
                <table className="w-full text-left text-sm">
                  <thead className="bg-sky-50 text-slate-700 text-xs font-semibold uppercase tracking-wider border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3">ID</th>
                      <th className="px-4 py-3">Amount</th>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Remarks</th>
                      <th className="px-4 py-3 text-right">Proof</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {transactions.map((t, idx) => (
                      <tr key={t.id || idx} className={`transition ${idx % 2 === 0 ? "bg-white" : "bg-slate-50/60"} hover:bg-sky-50/50`}>
                        <td className="px-4 py-3 font-mono font-semibold text-slate-800 text-xs">#{t.id}</td>
                        <td className="px-4 py-3 font-bold font-mono text-emerald-700">₹{Number(t.amount || 0).toLocaleString()}</td>
                        <td className="px-4 py-3 font-mono text-slate-500 text-xs">{t.date}</td>
                        <td className="px-4 py-3">{getStatusBadge(t.status)}</td>
                        <td className="px-4 py-3 text-slate-500 text-xs max-w-[200px] truncate">{t.description || "—"}</td>
                        <td className="px-4 py-3 text-right">
                          {t.payment_proof ? (
                            <a href={t.payment_proof} target="_blank" rel="noopener noreferrer" className="text-sky-600 hover:text-sky-800 font-semibold text-xs underline">
                              View
                            </a>
                          ) : (
                            <span className="text-slate-300 text-xs">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Load More Lazy Loading Footer */}
              {hasMore && (
                <div className="flex justify-center pt-2">
                  <button
                    onClick={handleLoadMore}
                    disabled={loadingMore}
                    className="bg-slate-100 hover:bg-sky-50 text-slate-700 hover:text-sky-700 font-semibold text-xs border border-slate-300 hover:border-sky-300 px-5 py-2 rounded-xl transition shadow-sm disabled:opacity-50 flex items-center gap-2"
                  >
                    {loadingMore ? <LoadingSpinner size="sm" /> : "⬇️ Load More Records (10)"}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Toast Notification Container */}
      <ToastContainer toasts={toasts} onClose={dismissToast} />
    </div>
  );
};

export default IncomePage;
