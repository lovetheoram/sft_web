import React, { useState, useEffect, useRef } from "react";
import apiClient from "../../services/api";
import DataTable from "../common/DataTable";
import LoadingSpinner from "../common/LoadingSpinner";
import useToast from "../../hooks/useToast";

const CategoryManager = () => {
  const { toast } = useToast();
  const [categories, setCategories] = useState([]);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [buildingId, setBuildingId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [fetched, setFetched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const categoryInputRef = useRef(null);

  const fetchBuildingAndCategories = async () => {
    setLoading(true);
    try {
      const [catRes, bldRes] = await Promise.all([
        apiClient.get("/categories/"),
        apiClient.get("/building/my_building/").catch(() => ({ data: null })),
      ]);
      setCategories(Array.isArray(catRes.data) ? catRes.data : []);
      if (bldRes?.data?.id) {
        setBuildingId(bldRes.data.id);
      }
      setFetched(true);
    } catch (err) {
      console.error("Error fetching categories", err);
      toast.error("Failed to load categories.");
    } finally {
      setLoading(false);
    }
  };

  // Lazy load — no auto-fetch on mount. User clicks "Load Categories"

  const addCategory = async (e) => {
    e?.preventDefault();
    const name = newCategoryName.trim();
    if (!name) {
      toast.warning("Category name is required.");
      return;
    }
    setSubmitting(true);
    try {
      const payload = { name };
      if (buildingId) payload.building_id = buildingId;

      const res = await apiClient.post("/categories/", payload);
      const catObj = res.data;

      setCategories((prev) => {
        const exists = prev.some((c) => c.id === catObj.id || c.name.toLowerCase() === catObj.name.toLowerCase());
        if (exists) {
          toast.info(`Category "${catObj.name}" already exists for this building.`);
          return prev;
        }
        toast.success(`Category "${catObj.name}" added successfully!`);
        return [...prev, catObj];
      });

      setNewCategoryName("");
      categoryInputRef.current?.focus();
    } catch (err) {
      console.error("Could not add category", err);
      const errorMsg = err?.response?.data?.non_field_errors?.[0] || err?.response?.data?.detail || "Failed to add category.";
      toast.error(errorMsg);
    } finally {
      setSubmitting(false);
    }
  };

  const deleteCategory = async (id) => {
    if (!window.confirm("Are you sure you want to delete this category?")) return;
    try {
      await apiClient.delete(`/categories/${id}/`);
      setCategories((prev) => prev.filter((c) => c.id !== id));
      toast.success("Category deleted.");
    } catch (err) {
      console.error("Could not delete category", err);
      toast.error("Failed to delete category.");
    }
  };

  const columns = [
    { key: "id", label: "ID", render: (v) => <span className="font-mono font-bold text-xs">#{v}</span> },
    { key: "name", label: "Category Name", render: (v) => <span className="font-bold text-slate-900 text-xs">📁 {v}</span> },
    {
      key: "actions",
      label: "Actions",
      align: "right",
      sortable: false,
      render: (_, row) => (
        <button
          onClick={() => deleteCategory(row.id)}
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
            📁 Financial Expense Categories
            {fetched && <span className="text-xs text-slate-400 font-normal">{categories.length} categories</span>}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Create and maintain custom outflow categories for expense tracking
          </p>
        </div>
        {!fetched ? (
          <button
            onClick={fetchBuildingAndCategories}
            className="bg-sky-600 hover:bg-sky-700 text-white font-semibold text-xs px-4 py-2 rounded-lg shadow-sm transition"
          >
            📥 Load Categories
          </button>
        ) : (
          <button
            onClick={fetchBuildingAndCategories}
            className="text-xs font-semibold text-slate-600 hover:text-sky-700 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg transition"
          >
            🔄 Refresh
          </button>
        )}
      </div>

      <form onSubmit={addCategory} className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
        <h3 className="text-xs font-bold text-slate-800">Add New Category</h3>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={newCategoryName}
            ref={categoryInputRef}
            onChange={(e) => setNewCategoryName(e.target.value)}
            placeholder="New Category Name (e.g. Maintenance, Security, Generator Fuel)"
            className={inputCls}
          />
          <button
            type="submit"
            disabled={submitting || !newCategoryName.trim()}
            className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold text-xs px-4 py-2 rounded-lg transition shadow-sm shrink-0"
          >
            {submitting ? "Adding..." : "➕ Add Category"}
          </button>
        </div>
      </form>

      {loading ? (
        <div className="py-8 flex justify-center">
          <LoadingSpinner size="md" label="Loading categories..." />
        </div>
      ) : !fetched ? (
        <div className="py-12 text-center space-y-2">
          <div className="text-3xl">📁</div>
          <p className="text-slate-500 text-sm font-semibold">Categories not loaded yet</p>
          <p className="text-slate-400 text-xs">Click "Load Categories" to fetch expense categories</p>
          <button
            onClick={fetchBuildingAndCategories}
            className="mt-2 bg-sky-600 hover:bg-sky-700 text-white font-semibold text-xs px-4 py-2 rounded-lg shadow-sm transition"
          >
            📥 Load Categories
          </button>
        </div>
      ) : (
        <DataTable
          columns={columns}
          data={categories}
          searchKeys={["id", "name"]}
          emptyIcon="📁"
          emptyMessage="No categories defined yet."
          compact
        />
      )}
    </div>
  );
};

export default CategoryManager;