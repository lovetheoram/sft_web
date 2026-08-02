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

  const [incomes, setIncomes] = useState([]);
  const [buildings, setBuildings] = useState([]);
  const [selectedBuildingId, setSelectedBuildingId] = useState("");
  const [yearFilter, setYearFilter] = useState(new Date().getFullYear());
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);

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

  useEffect(() => {
    fetchIncomes();
  }, [selectedBuildingId]);

  const fetchIncomes = async () => {
    setLoading(true);
    try {
      const params = {};
      if (isSuperAdmin && selectedBuildingId) {
        params.building_id = selectedBuildingId;
      }
      const data = await financeService.getIncomes(params);
      if (Array.isArray(data)) {
        setIncomes(data);
      }
    } catch (err) {
      console.error("Error fetching income list", err);
      toast.error("Failed to load income records.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (id) => {
    try {
      await financeService.verifyIncome(id);
      toast.success(`Income #${id} verified successfully!`);
      fetchIncomes();
    } catch (err) {
      console.error("Verification failed", err);
      toast.error("Failed to verify income.");
    }
  };

  const handleReject = async (id) => {
    try {
      await financeService.rejectIncome(id);
      toast.warning(`Income #${id} flagged & rejected.`);
      fetchIncomes();
    } catch (err) {
      console.error("Rejection failed", err);
      toast.error("Failed to reject income.");
    }
  };

  // Filtered rows for DataTable
  const filteredRows = useMemo(() => {
    return incomes.filter((item) => {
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
      render: (_, row) => {
        const u = typeof row.member === "object" ? row.member?.user : null;
        const username = u?.username || (typeof row.member === "string" ? row.member : "—");
        const flatNum = u?.flat?.number || "—";
        return (
          <div>
            <p className="font-semibold text-slate-900 text-xs">{username}</p>
            <p className="text-[10px] text-slate-400 font-mono">Flat {flatNum}</p>
          </div>
        );
      },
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
    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
      {/* Controls Bar */}
      <div className="flex flex-wrap justify-between items-center gap-3 border-b border-slate-100 pb-3">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            💰 Income Ledger & Override Control
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Audit, verify, or override income records submitted by members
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
        </div>
      </div>

      {loading ? (
        <div className="py-8 flex justify-center">
          <LoadingSpinner size="md" label="Loading income records..." />
        </div>
      ) : (
        <DataTable
          columns={columns}
          data={filteredRows}
          searchKeys={["id", "date", "description"]}
          emptyIcon="💰"
          emptyMessage="No income records matching filters."
          compact
        />
      )}
    </div>
  );
};

export default AdminIncomePanel;
