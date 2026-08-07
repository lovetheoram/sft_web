import React, { useEffect, useState, useMemo } from "react";
import { useAuth } from "../../context/AuthContext";
import financeService from "../../services/financeService";
import buildingService from "../../services/buildingService";
import useDataFetcher from "../../hooks/useDataFetcher";
import DataTable from "../common/DataTable";
import LoadingSpinner from "../common/LoadingSpinner";
import useToast from "../../hooks/useToast";

const fetchExpensesList = (params) => financeService.getExpenses(params);

const AdminExpensePanel = () => {
  const { isSuperAdmin } = useAuth();
  const { toast } = useToast();

  const [buildings, setBuildings] = useState([]);
  const [selectedBuildingId, setSelectedBuildingId] = useState("");
  const [yearFilter, setYearFilter] = useState(new Date().getFullYear());
  const [categoryFilter, setCategoryFilter] = useState("all");

  const {
    data: expenses,
    loading,
    error,
    hasMore,
    total,
    fetched,
    fetchData,
    loadMore,
  } = useDataFetcher(fetchExpensesList, {
    limit: 10,
    autoFetch: false, // lazy: user must click Load Data
  });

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

  // Re-fetch when building selection changes (only if already fetched)
  useEffect(() => {
    if (fetched) {
      const filtersObj = {};
      if (isSuperAdmin && selectedBuildingId) {
        filtersObj.building_id = selectedBuildingId;
      }
      fetchData(filtersObj);
    }
  }, [selectedBuildingId]);

  const handleLoadClick = () => {
    const filtersObj = {};
    if (isSuperAdmin && selectedBuildingId) {
      filtersObj.building_id = selectedBuildingId;
    }
    fetchData(filtersObj);
  };

  const categoriesList = useMemo(() => {
    const set = new Set();
    expenses.forEach((item) => {
      const catName = typeof item.category === "object" ? item.category?.name : item.category;
      if (catName) set.add(catName);
    });
    return Array.from(set);
  }, [expenses]);

  const preparedRows = useMemo(() => {
    return expenses
      .map((item) => {
        const categoryName = typeof item.category === "object" ? item.category?.name : item.category || "General";
        return {
          ...item,
          categoryName,
        };
      })
      .filter((item) => {
        const itemYear = new Date(item.date).getFullYear();
        if (yearFilter && itemYear !== Number(yearFilter)) return false;
        if (categoryFilter !== "all" && item.categoryName !== categoryFilter) return false;
        return true;
      });
  }, [expenses, yearFilter, categoryFilter]);

  const columns = [
    { key: "id", label: "ID", render: (v) => <span className="font-mono font-bold text-xs">#{v}</span> },
    {
      key: "category",
      label: "Category",
      render: (_, row) => (
        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
          {row.categoryName}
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
    { key: "description", label: "Vendor / Notes", render: (v) => <span className="text-xs text-slate-600 truncate max-w-[200px]">{v || "—"}</span> },
    {
      key: "bill_attachment",
      label: "Invoice",
      align: "right",
      render: (v) => (
        v ? (
          <a href={v} target="_blank" rel="noopener noreferrer" className="text-xs text-sky-600 underline font-semibold">
            📄 Invoice
          </a>
        ) : (
          <span className="text-slate-300 text-xs">—</span>
        )
      ),
    },
  ];

  return (
    <div className="space-y-5 max-w-5xl mx-auto">
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
        {/* Controls Bar */}
        <div className="flex flex-wrap justify-between items-center gap-3 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              🧾 Expense Audit Ledger
              {fetched && <span className="text-xs text-slate-400 font-normal">{expenses.length}/{total} loaded</span>}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Operational expense outflows, vendor invoices, and category breakdowns (10 at a time)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isSuperAdmin && (
              <select
                value={selectedBuildingId}
                onChange={(e) => setSelectedBuildingId(e.target.value)}
                className="bg-white border border-slate-300 text-slate-700 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-sky-500"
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
              className="bg-white border border-slate-300 text-slate-700 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-sky-500"
            >
              <option value="all">All Categories</option>
              {categoriesList.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>

            {/* Year Filter */}
            <select
              value={yearFilter}
              onChange={(e) => setYearFilter(e.target.value)}
              className="bg-white border border-slate-300 text-slate-700 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-sky-500"
            >
              {[...Array(5)].map((_, i) => {
                const y = new Date().getFullYear() - i;
                return <option key={y} value={y}>{y}</option>;
              })}
            </select>

            {!fetched ? (
              <button
                onClick={handleLoadClick}
                className="bg-sky-600 hover:bg-sky-700 text-white font-semibold text-xs px-4 py-2 rounded-lg shadow-sm transition"
              >
                📥 Load Data
              </button>
            ) : (
              <button
                onClick={handleLoadClick}
                className="text-xs font-semibold text-slate-600 hover:text-sky-700 bg-slate-50 border border-slate-200 px-3 py-2 rounded-lg transition"
              >
                🔄 Refresh
              </button>
            )}
          </div>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm px-4 py-3 rounded-xl">❌ {error}</div>
        )}

        {loading ? (
          <div className="py-8 flex justify-center">
            <LoadingSpinner size="md" label="Loading expenses..." />
          </div>
        ) : !fetched ? (
          <div className="py-12 text-center space-y-2">
            <div className="text-3xl">🧾</div>
            <p className="text-slate-500 text-sm font-semibold">Expense data not loaded yet</p>
            <p className="text-slate-400 text-xs">Click "Load Data" to fetch expense records (10 at a time)</p>
            <button
              onClick={handleLoadClick}
              className="mt-2 bg-sky-600 hover:bg-sky-700 text-white font-semibold text-xs px-4 py-2.5 rounded-lg shadow-sm transition"
            >
              📥 Load Data
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <DataTable
              columns={columns}
              data={preparedRows}
              searchKeys={["id", "date", "description", "categoryName", "amount"]}
              emptyIcon="🧾"
              emptyMessage="No expense records matching filters."
              compact
            />

            {hasMore && (
              <button
                onClick={loadMore}
                disabled={loading}
                className="w-full py-3 text-sm font-semibold text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-xl transition disabled:opacity-50"
              >
                {loading ? "Loading..." : `⬇ Load More (${total - expenses.length} remaining)`}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminExpensePanel;