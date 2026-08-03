import React, { useState, useEffect } from "react";
import financeService from "../services/financeService";
import buildingService from "../services/buildingService";
import useToast from "../hooks/useToast";
import LoadingSpinner from "./common/LoadingSpinner";

const ExpensePage = () => {
  const { toast } = useToast();

  const [activeSection, setActiveSection] = useState("form"); // "form" | "history"
  const [categoryId, setCategoryId] = useState("");
  const [categories, setCategories] = useState([]);
  const [amount, setAmount] = useState("");
  const [expenseDate, setExpenseDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [description, setDescription] = useState("");
  const [billAttachment, setBillAttachment] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    setLoading(true);
    try {
      const catRes = await buildingService.getCategories().catch(() => []);
      const catList = Array.isArray(catRes) ? catRes : (catRes?.results || []);
      setCategories(catList);
    } catch (err) {
      console.error("Error fetching categories", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchExpenseHistory = async () => {
    setLoadingHistory(true);
    setError("");
    try {
      const expRes = await financeService.getExpenses().catch(() => []);
      const expList = Array.isArray(expRes) ? expRes : (expRes?.results || []);
      setExpenses(expList);
      setHistoryLoaded(true);
    } catch (err) {
      console.error("Error fetching expense history", err);
      setError("Failed to load history.");
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleSectionChange = (section) => {
    setActiveSection(section);
    if (section === "history" && !historyLoaded) {
      fetchExpenseHistory();
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!amount || Number(amount) <= 0) {
      toast.warning("Please enter a valid amount.");
      return;
    }
    if (!categoryId) {
      toast.warning("Please select a category.");
      return;
    }
    setSubmitting(true);
    const formData = new FormData();
    formData.append("amount", amount);
    formData.append("category", categoryId);
    formData.append("date", expenseDate || new Date().toISOString().split("T")[0]);
    if (description) formData.append("description", description);
    if (billAttachment) formData.append("bill_attachment", billAttachment);

    try {
      await financeService.createExpense(formData);
      toast.success("Expense logged!");
      setAmount(""); setDescription(""); setCategoryId(""); setBillAttachment(null);
      setExpenseDate(new Date().toISOString().split("T")[0]);
      
      // Auto refresh expense history and show history view
      await fetchExpenseHistory();
      setActiveSection("history");
    } catch (err) {
      console.error("Expense error", err);
      const msg = err?.response?.data?.detail || err?.response?.data?.amount?.[0] || "Failed to record expense.";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const inputCls = "w-full max-w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-base sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100 transition truncate";

  return (
    <div className="space-y-6 max-w-5xl mx-auto">

      {/* Header with Top Navigation Pills */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div>
            <h1 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              💸 Expense Management
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Record society maintenance payouts, bill payments, and operational costs
            </p>
          </div>
          {activeSection === "history" && (
            <button
              onClick={fetchExpenseHistory}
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
                ? "bg-rose-600 text-white shadow-sm font-bold"
                : "bg-slate-50 text-slate-600 hover:bg-rose-50 hover:text-rose-700 border border-slate-200"
            }`}
          >
            💸 New Expense Entry
          </button>

          <button
            onClick={() => handleSectionChange("history")}
            className={`px-4 py-2 rounded-lg font-semibold text-xs transition flex items-center gap-1.5 ${
              activeSection === "history"
                ? "bg-rose-600 text-white shadow-sm font-bold"
                : "bg-slate-50 text-slate-600 hover:bg-rose-50 hover:text-rose-700 border border-slate-200"
            }`}
          >
            📋 View Expense Ledger {historyLoaded && `(${expenses.length})`}
          </button>
        </div>
      </div>

      {/* SECTION 1: Expense Form */}
      {activeSection === "form" && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-5">
          <h2 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">
            New Expense Entry
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="min-w-0">
                <label className="block text-xs font-semibold text-slate-600 mb-1">Category *</label>
                <select
                  id="expense-category-select"
                  required
                  className={`${inputCls} cursor-pointer`}
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                >
                  <option value="" className="text-slate-400">Select category...</option>
                  {loading && categories.length === 0 ? (
                    <option value="" disabled className="text-slate-400">Loading categories...</option>
                  ) : (
                    categories.map((c) => (
                      <option key={c.id} value={c.id} className="text-slate-800 py-1">
                        {c.name}
                      </option>
                    ))
                  )}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Expense Date *</label>
                <input
                  id="expense-date-input"
                  type="date"
                  required
                  className={inputCls}
                  value={expenseDate}
                  onChange={(e) => setExpenseDate(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Amount (₹) *</label>
                <input
                  id="expense-amount-input"
                  type="number"
                  step="0.01"
                  required
                  className={`${inputCls} font-mono font-bold text-base`}
                  placeholder="e.g. 15000"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Description</label>
              <input
                id="expense-description-input"
                type="text"
                className={inputCls}
                placeholder="e.g. Elevator maintenance payout"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Invoice Attachment (optional)</label>
              <input
                id="expense-bill-file-input"
                type="file"
                accept="image/*,.pdf"
                onChange={(e) => e.target.files?.[0] && setBillAttachment(e.target.files[0])}
                className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-sky-100 file:text-sky-700 hover:file:bg-sky-200 transition"
              />
              {billAttachment && (
                <p className="text-xs text-sky-600 mt-1">📎 {billAttachment.name} ({Math.round(billAttachment.size / 1024)} KB)</p>
              )}
            </div>

            <button
              id="expense-submit-btn"
              type="submit"
              disabled={submitting}
              className="w-full bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-semibold text-sm py-2.5 rounded-lg shadow-sm transition"
            >
              {submitting ? "Logging..." : "Record Expense"}
            </button>
          </form>
        </div>
      )}

      {/* SECTION 2: Expense History Ledger (On Demand) */}
      {activeSection === "history" && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-sm font-bold text-slate-900">📋 Expense Ledger Log</h2>
            <span className="text-xs text-slate-400">{expenses.length} records</span>
          </div>

          {loadingHistory ? (
            <div className="py-10 flex justify-center">
              <LoadingSpinner size="md" label="Loading expense history..." />
            </div>
          ) : error ? (
            <p className="text-rose-600 text-xs text-center py-4">{error}</p>
          ) : expenses.length === 0 ? (
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-8 text-center space-y-2">
              <div className="text-3xl">🧾</div>
              <p className="text-slate-500 text-sm">No expenses recorded yet.</p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full text-left text-sm">
                <thead className="bg-sky-50 text-slate-700 text-xs font-semibold uppercase tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">ID</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Description</th>
                    <th className="px-4 py-3 text-right">Invoice</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {expenses.map((e, idx) => {
                    const catName = typeof e.category === "object" ? e.category?.name : e.category || "General";
                    return (
                      <tr key={e.id || idx} className={`transition ${idx % 2 === 0 ? "bg-white" : "bg-slate-50/60"} hover:bg-sky-50/50`}>
                        <td className="px-4 py-3 font-mono font-semibold text-slate-800 text-xs">#{e.id}</td>
                        <td className="px-4 py-3">
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                            {catName}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-bold font-mono text-rose-600">₹{Number(e.amount || 0).toLocaleString()}</td>
                        <td className="px-4 py-3 font-mono text-slate-500 text-xs">{e.date}</td>
                        <td className="px-4 py-3 text-slate-500 text-xs max-w-[200px] truncate">{e.description || "—"}</td>
                        <td className="px-4 py-3 text-right">
                          {e.bill_attachment ? (
                            <a href={e.bill_attachment} target="_blank" rel="noopener noreferrer" className="text-sky-600 hover:text-sky-800 font-semibold text-xs underline">
                              Invoice
                            </a>
                          ) : (
                            <span className="text-slate-300 text-xs">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ExpensePage;
