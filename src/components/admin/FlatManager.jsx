import React, { useEffect, useState, useRef } from "react";
import { useAuth } from "../../context/AuthContext";
import apiClient from "../../services/api";
import buildingService from "../../services/buildingService";
import DataTable from "../common/DataTable";
import LoadingSpinner from "../common/LoadingSpinner";
import useToast from "../../hooks/useToast";

const FlatManager = () => {
  const { isSuperAdmin, buildingId: contextBuildingId } = useAuth();
  const { toast } = useToast();

  const [flats, setFlats] = useState([]);
  const [newFlatNumber, setNewFlatNumber] = useState("");
  const [buildings, setBuildings] = useState([]);
  const [selectedBuildingId, setSelectedBuildingId] = useState(contextBuildingId || "");
  const [loading, setLoading] = useState(false);
  const [fetched, setFetched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const flatInputRef = useRef(null);

  // Load buildings for super admin
  useEffect(() => {
    const initBuildings = async () => {
      if (isSuperAdmin) {
        try {
          const list = await buildingService.getBuildings();
          if (Array.isArray(list) && list.length > 0) {
            setBuildings(list);
            if (!selectedBuildingId) {
              setSelectedBuildingId(list[0].id);
            }
          }
        } catch (err) {
          console.error("Could not fetch buildings list", err);
        }
      } else {
        // Fetch building detail for building admin
        try {
          const res = await apiClient.get("/building/my_building/");
          if (res?.data) {
            setBuildings([res.data]);
            setSelectedBuildingId(res.data.id);
          }
        } catch {
          // fallback
        }
      }
    };
    initBuildings();
  }, [isSuperAdmin]);

  // Fetch flats whenever selected building changes
  useEffect(() => {
    if (selectedBuildingId) {
      fetchFlats(selectedBuildingId);
    } else {
      setFlats([]);
    }
  }, [selectedBuildingId]);

  const fetchFlats = async (bId) => {
    setLoading(true);
    try {
      const res = await apiClient.get(`/flat/?building_id=${bId}`);
      setFlats(Array.isArray(res.data) ? res.data : []);
      setFetched(true);
    } catch (err) {
      console.error("Failed to fetch flats", err);
      toast.error("Could not fetch flats for selected building.");
    } finally {
      setLoading(false);
    }
  };

  const addFlat = async (e) => {
    e?.preventDefault();
    if (!newFlatNumber.trim() || !selectedBuildingId) {
      toast.warning("Please enter a flat number and select a building.");
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        number: newFlatNumber.trim(),
        is_occupied: false,
        building_id: selectedBuildingId,
      };

      const res = await apiClient.post("/flat/", payload);
      setFlats((prev) => [...prev, res.data]);
      setNewFlatNumber("");
      toast.success(`Flat ${res.data.number} added!`);
      flatInputRef.current?.focus();
    } catch (err) {
      console.error("Failed to add flat", err);
      toast.error("Failed to add flat.");
    } finally {
      setSubmitting(false);
    }
  };

  const deleteFlat = async (id) => {
    if (!window.confirm("Are you sure you want to delete this flat?")) return;
    try {
      await apiClient.delete(`/flat/${id}/`);
      setFlats((prev) => prev.filter((f) => f.id !== id));
      toast.success("Flat deleted.");
    } catch (err) {
      console.error("Failed to delete flat", err);
      toast.error("Failed to delete flat.");
    }
  };

  const columns = [
    { key: "id", label: "Flat ID", render: (v) => <span className="font-mono font-bold text-xs">#{v}</span> },
    { key: "number", label: "Flat Number", render: (v) => <span className="font-bold text-slate-900 text-xs">🏠 Flat {v}</span> },
    {
      key: "is_occupied",
      label: "Status",
      render: (v) => (
        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${v ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-slate-100 text-slate-600 border-slate-200"}`}>
          {v ? "Occupied" : "Vacant"}
        </span>
      ),
    },
    {
      key: "actions",
      label: "Actions",
      align: "right",
      sortable: false,
      render: (_, row) => (
        <button
          onClick={() => deleteFlat(row.id)}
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
            🏠 Flat Roster & Management
            {fetched && <span className="text-xs text-slate-400 font-normal">{flats.length} flats</span>}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage apartment unit numbers and occupancy status
          </p>
        </div>

        {isSuperAdmin && buildings.length > 0 && (
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-slate-600">Building:</label>
            <select
              value={selectedBuildingId}
              onChange={(e) => setSelectedBuildingId(e.target.value)}
              className="bg-white border border-slate-300 text-slate-700 text-xs rounded-lg px-3 py-1.5 focus:outline-none focus:border-sky-500"
            >
              {buildings.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      <form onSubmit={addFlat} className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
        <h3 className="text-xs font-bold text-slate-800">Add New Flat</h3>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            ref={flatInputRef}
            value={newFlatNumber}
            onChange={(e) => setNewFlatNumber(e.target.value)}
            placeholder="Flat Number (e.g. 101, 202-B)"
            className={inputCls}
          />
          <button
            type="submit"
            disabled={submitting || !newFlatNumber.trim() || !selectedBuildingId}
            className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold text-xs px-4 py-2 rounded-lg transition shadow-sm shrink-0"
          >
            {submitting ? "Adding..." : "➕ Add Flat"}
          </button>
        </div>
      </form>

      {loading ? (
        <div className="py-8 flex justify-center">
          <LoadingSpinner size="md" label="Loading flats..." />
        </div>
      ) : (
        <DataTable
          columns={columns}
          data={flats}
          searchKeys={["id", "number"]}
          emptyIcon="🏠"
          emptyMessage="No flats configured for this building."
          compact
        />
      )}
    </div>
  );
};

export default FlatManager;
