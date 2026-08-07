import React, { useState, useEffect, useRef } from "react";
import { useAuth } from "../../context/AuthContext";
import apiClient from "../../services/api";
import DataTable from "../common/DataTable";
import LoadingSpinner from "../common/LoadingSpinner";
import useToast from "../../hooks/useToast";

const BuildingManager = () => {
  const { isSuperAdmin } = useAuth();
  const { toast } = useToast();
  const [buildings, setBuildings] = useState([]);
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [loading, setLoading] = useState(false);
  const [fetched, setFetched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const inputRef = useRef(null);

  const fetchBuildings = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get("/building/");
      setBuildings(Array.isArray(res.data) ? res.data : []);
      setFetched(true);
    } catch (err) {
      console.error("Error fetching buildings", err);
      toast.error("Failed to load buildings.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBuildings();
  }, []);

  const addBuilding = async (e) => {
    e?.preventDefault();
    if (!name.trim()) {
      toast.warning("Building name is required.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiClient.post("/building/", { name: name.trim(), address: address.trim() });
      setBuildings((prev) => [...prev, res.data]);
      setName("");
      setAddress("");
      toast.success("Building added successfully!");
      inputRef.current?.focus();
    } catch (err) {
      console.error("Could not add building", err);
      toast.error("Failed to add building.");
    } finally {
      setSubmitting(false);
    }
  };

  const deleteBuilding = async (id) => {
    if (!window.confirm("Are you sure you want to delete this building?")) return;
    try {
      await apiClient.delete(`/building/${id}/`);
      setBuildings((prev) => prev.filter((b) => b.id !== id));
      toast.success("Building deleted.");
    } catch (err) {
      console.error("Could not delete building", err);
      toast.error("Failed to delete building.");
    }
  };

  const columns = [
    { key: "id", label: "ID", render: (v) => <span className="font-mono font-bold text-xs">#{v}</span> },
    { key: "name", label: "Building Name", render: (v) => <span className="font-bold text-slate-900 text-xs">{v}</span> },
    { key: "address", label: "Address", render: (v) => <span className="text-xs text-slate-600">{v || "—"}</span> },
    {
      key: "actions",
      label: "Actions",
      align: "right",
      sortable: false,
      render: (_, row) => (
        <button
          onClick={() => deleteBuilding(row.id)}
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
      <div>
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          🏢 Building Management
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Add or remove society building blocks (Super Admin only)
        </p>
      </div>

      {isSuperAdmin && (
        <form onSubmit={addBuilding} className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
          <h3 className="text-xs font-bold text-slate-800">Add New Building</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={name}
              ref={inputRef}
              onChange={(e) => setName(e.target.value)}
              placeholder="Building Name (e.g. Wing A)"
              className={inputCls}
            />
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Address / Sector"
              className={inputCls}
            />
          </div>
          <button
            type="submit"
            disabled={submitting || !name.trim()}
            className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold text-xs px-4 py-2 rounded-lg transition shadow-sm"
          >
            {submitting ? "Adding..." : "➕ Add Building"}
          </button>
        </form>
      )}

      {loading ? (
        <div className="py-8 flex justify-center">
          <LoadingSpinner size="md" label="Loading buildings..." />
        </div>
      ) : (
        <DataTable
          columns={columns}
          data={buildings}
          searchKeys={["id", "name", "address"]}
          emptyIcon="🏢"
          emptyMessage="No buildings registered."
          compact
        />
      )}
    </div>
  );
};

export default BuildingManager;