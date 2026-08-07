import React, { useEffect, useState, useMemo } from "react";
import { useAuth } from "../../context/AuthContext";
import financeService from "../../services/financeService";
import buildingService from "../../services/buildingService";
import useDataFetcher from "../../hooks/useDataFetcher";
import DataTable from "../common/DataTable";
import LoadingSpinner from "../common/LoadingSpinner";
import useToast from "../../hooks/useToast";

const fetchIncomesList = (params) => financeService.getIncomes(params);

const AdminIncomePanel = () => {
  const { isSuperAdmin } = useAuth();
  const { toast } = useToast();

  const [buildings, setBuildings] = useState([]);
  const [selectedBuildingId, setSelectedBuildingId] = useState("");
  const [yearFilter, setYearFilter] = useState(new Date().getFullYear());
  const [statusFilter, setStatusFilter] = useState("all");

  const {
    data: incomes,
    loading,
    error,
    hasMore,
    total,
    fetched,
    fetchData,
    loadMore,
    setFilter,
  } = useDataFetcher(fetchIncomesList, {
    limit: 10,
    autoFetch: false, // lazy: user must click Load Data
    initialFilters: { scope: "all" },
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
      const filtersObj = { scope: "all" };
      if (isSuperAdmin && selectedBuildingId) {
        filtersObj.building_id = selectedBuildingId;
      }
      fetchData(filtersObj);
    }
  }, [selectedBuildingId]);

  const handleLoadClick = () => {
    const filtersObj = { scope: "all" };
    if (isSuperAdmin && selectedBuildingId) {
      filtersObj.building_id = selectedBuildingId;
    }
    fetchData(filtersObj);
  };

  const handleVerify = async (id) => {
    try {
      await financeService.verifyIncome(id);
      toast.success(`Income #${id} verified successfully!`);
      handleLoadClick();
    } catch (err) {
      console.error("Verification failed", err);
      toast.error("Failed to verify income.");
    }
  };

  const handleReject = async (id) => {
    try {
      await financeService.rejectIncome(id);
      toast.warning(`Income #${id} flagged & rejected.`);
      handleLoadClick();
    } catch (err) {
      console.error("Rejection failed", err);
      toast.error("Failed to reject income.");
    }
  };

  // Prepared & Filtered rows for DataTable (attaches memberName & flatNum for instant search)
  const preparedRows = useMemo(() => {
    return incomes
      .map((item) => {
        const u = typeof item.member === "object" ? item.member?.user : null;
        const memberName = u?.username || (typeof item.member === "string" ? item.member : "");
        const flatNum = u?.flat?.number || "";
        return {
          ...item,
          memberName,
          flatNum,
        };
      })
      .filter((item) => {
        const itemYear = new Date(item.date).getFullYear();
        if (yearFilter && itemYear !== Number(yearFilter)) return false;
        if (statusFilter !== "all" && item.status !== statusFilter) return false;
        return true;
      });
  }, [incomes, yearFilter, statusFilter]);

  const columns = [
    { key: "id", label: "Txn ID", render: (v) => <span className="font-mono font-bold text-xs">#{v}</span> },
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
    { key: "date", label: "Date", render: (v) => <span className="font-mono text-slate-500 text-xs">{v}</span> },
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
          <p className="text-xs text-slate-600 truncate max-w-[150px]">{v || "—"}</p>
          {row.payment_proof && (
            <a href={row.payment_proof} target="_blank" rel="noopener noreferrer" className="text-[10px] text-sky-600 underline font-semibold">
              📄 View Proof
            </a>
          )}
        </div>
      ),
    },
    {
      key: "actions",
      label: "Override Actions",
      align: "right",
      sortable: false,
      render: (_, row) => (
        <div className="flex items-center justify-end gap-1.5">
          {row.status !== "verified" && (
            <button
              onClick={() => handleVerify(row.id)}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-[10px] px-2.5 py-1 rounded-md transition shadow-sm"
              title="Approve / Verify Income"
            >
              ✓ Approve
            </button>
          )}
          {row.status !== "fraud" && (
            <button
              onClick={() => handleReject(row.id)}
              className="bg-rose-600 hover:bg-rose-700 text-white font-semibold text-[10px] px-2.5 py-1 rounded-md transition shadow-sm"
              title="Reject Income"
            >
              ✕ Reject
            </button>
          )}
        </div>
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
              💰 Income Ledger & Override Control
              {fetched && <span className="text-xs text-slate-400 font-normal">{incomes.length}/{total} loaded</span>}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Audit, verify, or override income records submitted by members (10 at a time)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Building Switcher (Super Admin only) */}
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

            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-white border border-slate-300 text-slate-700 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-sky-500"
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="verified">Verified</option>
              <option value="fraud">Rejected</option>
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
            <LoadingSpinner size="md" label="Loading income records..." />
          </div>
        ) : !fetched ? (
          <div className="py-12 text-center space-y-2">
            <div className="text-3xl">💰</div>
            <p className="text-slate-500 text-sm font-semibold">Income data not loaded yet</p>
            <p className="text-slate-400 text-xs">Click "Load Data" to fetch income records (10 at a time)</p>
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
              searchKeys={["id", "date", "description", "memberName", "flatNum", "amount", "status"]}
              emptyIcon="💰"
              emptyMessage="No income records matching filters."
              compact
            />

            {hasMore && (
              <button
                onClick={loadMore}
                disabled={loading}
                className="w-full py-3 text-sm font-semibold text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-xl transition disabled:opacity-50"
              >
                {loading ? "Loading..." : `⬇ Load More (${total - incomes.length} remaining)`}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminIncomePanel;
