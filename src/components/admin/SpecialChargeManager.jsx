import React, { useState, useEffect } from "react";
import apiClient from "../../services/api";
import DataTable from "../common/DataTable";
import LoadingSpinner from "../common/LoadingSpinner";
import useToast from "../../hooks/useToast";

const SpecialChargeManager = () => {
  const { toast } = useToast();
  const [charges, setCharges] = useState([]);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [fetched, setFetched] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const fetchCharges = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get("/specialcharges/");
      setCharges(Array.isArray(res.data) ? res.data : []);
      setFetched(true);
    } catch (err) {
      console.error("Failed to fetch special charges", err);
      toast.error("Failed to load special charges.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCharges();
  }, []);

  const addCharge = async (e) => {
    e?.preventDefault();
    if (!title.trim() || !amount || !dueDate) {
      toast.warning("Title, expected amount, and due date are required.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiClient.post("/specialcharges/", {
        title: title.trim(),
        amount_expected: amount,
        due_date: dueDate,
        description: description.trim(),
      });
      setCharges((prev) => [...prev, res.data]);
      setTitle("");
      setAmount("");
      setDueDate("");
      setDescription("");
      toast.success("Special charge created!");
    } catch (err) {
      console.error("Failed to add special charge", err);
      toast.error("Failed to add special charge.");
    } finally {
      setSubmitting(false);
    }
  };

  const deleteCharge = async (id) => {
    if (!window.confirm("Delete this special charge?")) return;
    try {
      await apiClient.delete(`/specialcharges/${id}/`);
      setCharges((prev) => prev.filter((c) => c.id !== id));
      toast.success("Special charge deleted.");
    } catch (err) {
      console.error("Failed to delete charge", err);
      toast.error("Failed to delete special charge.");
    }
  };

  const columns = [
    { key: "id", label: "ID", render: (v) => <span className="font-mono font-bold text-xs">#{v}</span> },
    { key: "title", label: "Title", render: (v) => <span className="font-bold text-slate-900 text-xs">⚡ {v}</span> },
    {
      key: "amount_expected",
      label: "Amount",
      align: "right",
      render: (v) => <span className="font-bold font-mono text-amber-700">₹{Number(v || 0).toLocaleString()}</span>,
    },
    { key: "due_date", label: "Due Date", render: (v) => <span className="font-mono text-slate-500 text-xs">{v}</span> },
    { key: "description", label: "Description", render: (v) => <span className="text-xs text-slate-600 truncate max-w-[200px]">{v || "—"}</span> },
    {
      key: "actions",
      label: "Actions",
      align: "right",
      sortable: false,
      render: (_, row) => (
        <button
          onClick={() => deleteCharge(row.id)}
          className="bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 font-semibold text-xs px-2.5 py-1 rounded-lg transition"
        >
          🗑️ Delete
        </button>
      ),
    },
  ];

  const inputCls = "w-full bg-white border border-slate-300 rounded-lg px-3.5 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-200 transition";

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-5">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 pb-3">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            ⚡ Special Charges Setup
            {fetched && <span className="text-xs text-slate-400 font-normal">{charges.length} charges</span>}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure one-time or special levies (e.g. Festival fund, Elevator overhaul)
          </p>
        </div>
        <button
          onClick={fetchCharges}
          className="text-xs font-semibold text-slate-600 hover:text-sky-700 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg transition"
        >
          🔄 Refresh
        </button>
      </div>

      <form onSubmit={addCharge} className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
        <h3 className="text-xs font-bold text-slate-800">Add Special Charge Levy</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="text"
            placeholder="Title (e.g. Roof Waterproofing)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={inputCls}
          />
          <input
            type="number"
            placeholder="Expected Amount (₹)"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className={inputCls}
          />
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className={inputCls}
          />
          <input
            type="text"
            placeholder="Description (Optional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className={inputCls}
          />
        </div>
        <button
          type="submit"
          disabled={submitting || !title.trim() || !amount || !dueDate}
          className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold text-xs px-4 py-2 rounded-lg transition shadow-sm"
        >
          {submitting ? "Creating..." : "⚡ Create Special Charge"}
        </button>
      </form>

      {loading ? (
        <div className="py-8 flex justify-center">
          <LoadingSpinner size="md" label="Loading special charges..." />
        </div>
      ) : (
        <DataTable
          columns={columns}
          data={charges}
          searchKeys={["id", "title", "description", "due_date"]}
          emptyIcon="⚡"
          emptyMessage="No special charges configured."
          compact
        />
      )}
    </div>
  );
};

export default SpecialChargeManager;
