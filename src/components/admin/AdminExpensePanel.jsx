import React, { useEffect, useState, useMemo } from "react";
import { useAuth } from "../../context/AuthContext";
import financeService from "../../services/financeService";
import buildingService from "../../services/buildingService";
import DataTable from "../common/DataTable";
import LoadingSpinner from "../common/LoadingSpinner";
import useToast from "../../hooks/useToast";

const AdminExpensePanel = () => {
  const { isSuperAdmin } = useAuth();
  const { toast } = useToast();

  const [expenses, setExpenses] = useState([]);
  const [buildings, setBuildings] = useState([]);
  const [selectedBuildingId, setSelectedBuildingId] = useState("");
  const [yearFilter, setYearFilter] = useState(new Date().getFullYear());
  const [loading, setLoading] = useState(true);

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
    fetchExpenses();
  }, [selectedBuildingId]);

  const fetchExpenses = async () => {
    setLoading(true);
    try {
      const params = {};
      if (isSuperAdmin && selectedBuildingId) {
        params.building_id = selectedBuildingId;
      }
      const data = await financeService.getExpenses(params);
      if (Array.isArray(data)) {
        setExpenses(data);
      }
    } catch (err) {
      console.error("Error fetching expenses", err);
      toast.error("Failed to load expense records.");
    } finally {
      setLoading(false);
    }
  };

  const filteredRows = useMemo(() => {
    return expenses.filter((item) => {
      const itemYear = new Date(item.date).getFullYear();
      if (yearFilter && itemYear !== Number(yearFilter)) return false;
      return true;
    });
  }, [expenses, yearFilter]);

  const columns = [
    { key: "id", label: "ID", render: (v) => <span className="font-mono font-bold text-xs">#{v}</span> },
    {
      key: "category",
      label: "Category",
      render: (v) => {
        const catName = typeof v === "object" ? v?.name : v || "General";
        return (
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
            {catName}
          </span>
        );
      },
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
    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
      {/* Controls Bar */}
      <div className="flex flex-wrap justify-between items-center gap-3 border-b border-slate-100 pb-3">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            🧾 Expense Audit Ledger
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Operational expense outflows, vendor invoices, and category breakdowns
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
        </div>
      </div>

      {loading ? (
        <div className="py-8 flex justify-center">
          <LoadingSpinner size="md" label="Loading expenses..." />
        </div>
      ) : (
        <DataTable
          columns={columns}
          data={filteredRows}
          searchKeys={["id", "date", "description"]}
          emptyIcon="🧾"
          emptyMessage="No expense records matching filters."
          compact
        />
      )}
    </div>
  );
};

export default AdminExpensePanel;