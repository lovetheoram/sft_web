import React, { useEffect, useState, useMemo } from "react";
import { utils, writeFile } from "xlsx";
import { useAuth } from "../context/AuthContext";
import apiClient from "../services/api";
import financeService from "../services/financeService";
import buildingService from "../services/buildingService";
import DataTable from "./common/DataTable";
import LoadingSpinner from "./common/LoadingSpinner";

// ─── Inline SVG Bar Chart Component ──────────────────────────
const BarChart = ({ data, barColor = "#0ea5e9", label = "" }) => {
  if (!data || data.length === 0) return null;
  const maxVal = Math.max(...data.map((d) => d.value), 1);
  const barWidth = Math.max(20, Math.floor(600 / data.length) - 8);
  const chartHeight = 180;
  const svgWidth = Math.max(600, data.length * (barWidth + 8) + 40);

  return (
    <div className="space-y-2">
      {label && <p className="text-xs font-semibold text-slate-600">{label}</p>}
      <div className="overflow-x-auto">
        <svg width={svgWidth} height={chartHeight + 40} className="block">
          {/* Grid lines */}
          {[0, 0.25, 0.5, 0.75, 1].map((pct) => {
            const y = chartHeight - pct * chartHeight;
            return (
              <g key={pct}>
                <line x1="35" y1={y} x2={svgWidth} y2={y} stroke="#e2e8f0" strokeWidth="1" />
                <text x="2" y={y + 4} className="text-[9px]" fill="#94a3b8" fontFamily="monospace">
                  {Math.round(maxVal * pct).toLocaleString()}
                </text>
              </g>
            );
          })}

          {/* Bars */}
          {data.map((d, i) => {
            const barH = (d.value / maxVal) * chartHeight;
            const x = 40 + i * (barWidth + 8);
            const y = chartHeight - barH;
            return (
              <g key={d.label}>
                <rect
                  x={x} y={y} width={barWidth} height={barH}
                  fill={barColor} rx="3" opacity="0.85"
                />
                <text
                  x={x + barWidth / 2} y={chartHeight + 14}
                  textAnchor="middle" fill="#64748b" fontSize="9" fontFamily="sans-serif"
                >
                  {d.label}
                </text>
                <text
                  x={x + barWidth / 2} y={y - 4}
                  textAnchor="middle" fill="#334155" fontSize="8" fontWeight="600" fontFamily="monospace"
                >
                  ₹{d.value.toLocaleString()}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};

// ─── Inline SVG Donut Chart Component ────────────────────────
const DonutChart = ({ data, title = "" }) => {
  if (!data || data.length === 0) return null;
  const total = data.reduce((s, d) => s + d.value, 0) || 1;
  const colors = ["#0ea5e9", "#f43f5e", "#10b981", "#f59e0b", "#8b5cf6", "#06b6d4", "#ec4899", "#84cc16"];
  let cumAngle = 0;

  const arcs = data.map((d, i) => {
    const pct = d.value / total;
    const startAngle = cumAngle;
    cumAngle += pct * 360;
    const endAngle = cumAngle;

    const startRad = ((startAngle - 90) * Math.PI) / 180;
    const endRad = ((endAngle - 90) * Math.PI) / 180;
    const largeArc = pct > 0.5 ? 1 : 0;
    const outerR = 80;
    const innerR = 50;

    const x1 = 100 + outerR * Math.cos(startRad);
    const y1 = 100 + outerR * Math.sin(startRad);
    const x2 = 100 + outerR * Math.cos(endRad);
    const y2 = 100 + outerR * Math.sin(endRad);
    const x3 = 100 + innerR * Math.cos(endRad);
    const y3 = 100 + innerR * Math.sin(endRad);
    const x4 = 100 + innerR * Math.cos(startRad);
    const y4 = 100 + innerR * Math.sin(startRad);

    const path = `M ${x1} ${y1} A ${outerR} ${outerR} 0 ${largeArc} 1 ${x2} ${y2} L ${x3} ${y3} A ${innerR} ${innerR} 0 ${largeArc} 0 ${x4} ${y4} Z`;

    return { ...d, path, color: colors[i % colors.length], pct };
  });

  return (
    <div className="space-y-3">
      {title && <p className="text-xs font-semibold text-slate-600">{title}</p>}
      <div className="flex flex-col sm:flex-row items-center gap-6">
        <svg width="200" height="200" viewBox="0 0 200 200">
          {arcs.map((a, i) => (
            <path key={i} d={a.path} fill={a.color} stroke="white" strokeWidth="2" />
          ))}
          <text x="100" y="95" textAnchor="middle" fill="#334155" fontSize="14" fontWeight="700" fontFamily="sans-serif">
            ₹{total.toLocaleString()}
          </text>
          <text x="100" y="112" textAnchor="middle" fill="#94a3b8" fontSize="9" fontFamily="sans-serif">
            Total
          </text>
        </svg>
        <div className="flex flex-wrap gap-2">
          {arcs.map((a, i) => (
            <div key={i} className="flex items-center gap-1.5 text-xs text-slate-600">
              <span className="w-3 h-3 rounded-sm flex-shrink-0" style={{ backgroundColor: a.color }} />
              <span className="truncate max-w-[120px]">{a.label}</span>
              <span className="text-slate-400 font-mono">({(a.pct * 100).toFixed(0)}%)</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ─── Main Financial Summary Component ────────────────────────
const FinancialSummary = () => {
  const { user, isSuperAdmin } = useAuth();
  const isAdmin = user?.role === "admin" || isSuperAdmin;
  const [year, setYear] = useState(new Date().getFullYear());
  const [buildings, setBuildings] = useState([]);
  const [selectedBuildingId, setSelectedBuildingId] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [clearingCache, setClearingCache] = useState(false);
  const [cacheMessage, setCacheMessage] = useState("");
  const [error, setError] = useState("");

  const handleClearCache = async () => {
    setClearingCache(true);
    setCacheMessage("");
    try {
      await financeService.clearCache();
      try {
        await fetchSummary();
      } catch (fErr) {
        console.warn("Summary refresh warning after cache clear:", fErr);
      }
      setCacheMessage("✅ Cache cleared!");
      setTimeout(() => setCacheMessage(""), 4000);
    } catch (err) {
      console.error("Failed to clear cache:", err);
      const errMsg =
        err?.response?.data?.error ||
        err?.response?.data?.detail ||
        "Clear failed";
      setCacheMessage(`❌ ${errMsg}`);
      setTimeout(() => setCacheMessage(""), 5000);
    } finally {
      setClearingCache(false);
    }
  };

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
    fetchSummary();
  }, [year, selectedBuildingId]);

  const fetchSummary = async () => {
    setLoading(true);
    setError("");
    try {
      let url = `/financialSummary/?year=${year}`;
      if (isSuperAdmin && selectedBuildingId) {
        url += `&building_id=${selectedBuildingId}`;
      }
      const response = await apiClient.get(url);
      setData(response.data);
    } catch (err) {
      console.error("Failed to fetch financial summary:", err);
      const rawError = err?.response?.data;
      const msg =
        rawError?.error?.message ||
        (typeof rawError?.detail === "string" ? rawError.detail : null) ||
        (typeof rawError?.error === "string" ? rawError.error : null) ||
        err?.message ||
        "Failed to load financial summary.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const getSpecialTitles = () => {
    const titlesSet = new Set();
    data?.members?.forEach((m) => {
      Object.keys(m.special_income || {}).forEach((title) => titlesSet.add(title));
    });
    return Array.from(titlesSet);
  };

  const handleExport = () => {
    if (!data) return;
    const months = data.months || [];
    const specialTitles = getSpecialTitles();

    const memberSheetData = data.members.map((m) => ({
      Name: m.name, Flat: m.flat, ...m.monthly, ...m.special_income, Total: m.total,
    }));
    const memberMonthlyTotalRow = { Name: "Total", Flat: "", Total: data.total_row?.total || 0 };
    months.forEach((month) => { memberMonthlyTotalRow[month] = data.total_row?.monthly?.[month] || 0; });
    specialTitles.forEach((title) => { memberMonthlyTotalRow[title] = data.total_row?.special_income?.[title] || 0; });
    memberSheetData.push(memberMonthlyTotalRow);

    const wb = utils.book_new();
    utils.book_append_sheet(wb, utils.json_to_sheet(memberSheetData), "Member Contributions");

    const expenseData = data.expenses?.categories?.map((cat) => ({
      Category: cat.category, ...cat.monthly_expenses, Total: cat.total_spent,
    })) || [];
    const expenseTotalRow = { Category: "Total", Total: data.expenses?.total_expense || 0 };
    months.forEach((month) => { expenseTotalRow[month] = data.expenses?.total_monthly_expense?.[month] || 0; });
    expenseData.push(expenseTotalRow);
    utils.book_append_sheet(wb, utils.json_to_sheet(expenseData), "Expenses");

    writeFile(wb, `Financial_Summary_${year}.xlsx`);
  };

  const months = data?.months || [];
  const specialTitles = getSpecialTitles();

  // Build dynamic DataTable columns for members
  const memberColumns = useMemo(() => {
    const cols = [
      { key: "name", label: "Member", render: (v) => <span className="font-semibold text-slate-900">{v}</span> },
      { key: "flat", label: "Flat", render: (v) => <span className="font-mono text-slate-500 text-xs">{v}</span> },
    ];
    months.forEach((m) => {
      cols.push({
        key: `month_${m}`, label: m, align: "right",
        render: (v) => v ? <span className="font-mono">₹{Number(v).toLocaleString()}</span> : <span className="text-slate-300">—</span>,
      });
    });
    specialTitles.forEach((t) => {
      cols.push({
        key: `special_${t}`, label: t, align: "right",
        render: (v) => v ? <span className="font-mono text-sky-700">₹{Number(v).toLocaleString()}</span> : <span className="text-slate-300">—</span>,
      });
    });
    cols.push({
      key: "total", label: "Total", align: "right",
      render: (v) => <span className="font-bold font-mono text-emerald-700">₹{Number(v || 0).toLocaleString()}</span>,
    });
    return cols;
  }, [months, specialTitles]);

  // Flatten member data for DataTable
  const memberRows = useMemo(() => {
    if (!data?.members) return [];
    return data.members.map((m, idx) => {
      const row = { id: idx, name: m.name, flat: m.flat, total: m.total };
      months.forEach((mon) => { row[`month_${mon}`] = m.monthly?.[mon] || 0; });
      specialTitles.forEach((t) => { row[`special_${t}`] = m.special_income?.[t] || 0; });
      return row;
    });
  }, [data, months, specialTitles]);

  const memberFooter = useMemo(() => {
    if (!data?.total_row) return null;
    const row = { name: "TOTAL", flat: "", total: data.total_row.total };
    months.forEach((mon) => { row[`month_${mon}`] = data.total_row.monthly?.[mon] || 0; });
    specialTitles.forEach((t) => { row[`special_${t}`] = data.total_row.special_income?.[t] || 0; });
    return row;
  }, [data, months, specialTitles]);

  // Expense columns + rows
  const expenseColumns = useMemo(() => {
    const cols = [
      { key: "category", label: "Category", render: (v) => <span className="font-semibold text-slate-900">{v}</span> },
    ];
    months.forEach((m) => {
      cols.push({
        key: `month_${m}`, label: m, align: "right",
        render: (v) => v ? <span className="font-mono">₹{Number(v).toLocaleString()}</span> : <span className="text-slate-300">—</span>,
      });
    });
    cols.push({
      key: "total_spent", label: "Total Spent", align: "right",
      render: (v) => <span className="font-bold font-mono text-rose-600">₹{Number(v || 0).toLocaleString()}</span>,
    });
    return cols;
  }, [months]);

  const expenseRows = useMemo(() => {
    if (!data?.expenses?.categories) return [];
    return data.expenses.categories.map((c, idx) => {
      const row = { id: idx, category: c.category, total_spent: c.total_spent };
      months.forEach((mon) => { row[`month_${mon}`] = c.monthly_expenses?.[mon] || 0; });
      return row;
    });
  }, [data, months]);

  const expenseFooter = useMemo(() => {
    if (!data?.expenses) return null;
    const row = { category: "TOTAL", total_spent: data.expenses.total_expense };
    months.forEach((mon) => { row[`month_${mon}`] = data.expenses.total_monthly_expense?.[mon] || 0; });
    return row;
  }, [data, months]);

  // Chart data
  const monthlyIncomeChartData = useMemo(() => {
    if (!data?.total_row?.monthly) return [];
    return months.map((m) => ({ label: m.slice(0, 3), value: data.total_row.monthly[m] || 0 }));
  }, [data, months]);

  const monthlyExpenseChartData = useMemo(() => {
    if (!data?.expenses?.total_monthly_expense) return [];
    return months.map((m) => ({ label: m.slice(0, 3), value: data.expenses.total_monthly_expense[m] || 0 }));
  }, [data, months]);

  const expenseDonutData = useMemo(() => {
    if (!data?.expenses?.categories) return [];
    return data.expenses.categories.map((c) => ({ label: c.category, value: c.total_spent || 0 }));
  }, [data]);

  const totalIncome = data?.total_row?.total || 0;
  const totalExpense = data?.expenses?.total_expense || 0;
  const openingBalance = data?.opening_balance || 0;
  const netPosition = openingBalance + totalIncome - totalExpense;

  return (
    <div className="space-y-6">

      {/* Controls Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-wrap gap-4 justify-between items-center">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            📊 Financial Summary
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">Annual income, expenses & cash flow overview</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isSuperAdmin && (
            <select
              id="summary-building-select"
              className="bg-white border border-slate-300 text-slate-700 text-xs rounded-lg px-3 py-2 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-200"
              value={selectedBuildingId}
              onChange={(e) => setSelectedBuildingId(e.target.value)}
            >
              {buildings.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          )}

          <select
            id="summary-year-select"
            className="bg-white border border-slate-300 text-slate-700 text-xs rounded-lg px-3 py-2 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-200"
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
          >
            {[...Array(8)].map((_, i) => {
              const y = new Date().getFullYear() - i;
              return <option key={y} value={y}>{y} – {y + 1}</option>;
            })}
          </select>

          <button
            onClick={handleExport}
            disabled={!data || loading}
            className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white font-semibold text-xs px-4 py-2 rounded-lg shadow-sm transition flex items-center gap-1.5"
          >
            📥 Export Excel
          </button>

          {isAdmin && (
            <button
              onClick={handleClearCache}
              disabled={clearingCache}
              title="Purge backend Redis/LocMem cache and refresh financial report"
              className="bg-amber-500 hover:bg-amber-600 active:bg-amber-700 disabled:opacity-50 text-white font-semibold text-xs px-3.5 py-2 rounded-lg shadow-sm transition flex items-center gap-1.5 cursor-pointer"
            >
              {clearingCache ? "⏳ Clearing..." : "🧹 Clear Cache"}
            </button>
          )}

          {cacheMessage && (
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 rounded-lg animate-fade-in">
              {cacheMessage}
            </span>
          )}
        </div>
      </div>

      {loading && (
        <div className="py-12 flex justify-center">
          <LoadingSpinner size="lg" label="Calculating financial ledger..." />
        </div>
      )}

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-600 p-4 rounded-xl text-center text-sm font-medium">
          ❌ {error}
        </div>
      )}

      {data && !loading && (
        <>
          {/* KPI Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard label="Opening Balance" value={openingBalance} icon="🏦" color="slate" />
            <KpiCard label="Total Income" value={totalIncome} icon="📈" color="emerald" />
            <KpiCard label="Total Expenses" value={totalExpense} icon="📉" color="rose" />
            <KpiCard label="Net Cash Position" value={netPosition} icon="💎" color="sky" />
          </div>

          {/* Member Contributions Table */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                💚 Member Contributions
              </h2>
              <span className="text-xs text-slate-400">{data.members?.length || 0} members</span>
            </div>
            <DataTable
              columns={memberColumns}
              data={memberRows}
              footerRow={memberFooter}
              searchKeys={["name", "flat"]}
              emptyIcon="👥"
              emptyMessage="No member contribution data available."
              compact
            />
          </div>

          {/* Expenses Table */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                ❤️ Expenses by Category
              </h2>
              <span className="text-xs text-slate-400">{data.expenses?.categories?.length || 0} categories</span>
            </div>
            <DataTable
              columns={expenseColumns}
              data={expenseRows}
              footerRow={expenseFooter}
              searchKeys={["category"]}
              emptyIcon="🧾"
              emptyMessage="No expense data available."
              compact
            />
          </div>

          {/* Charts Section */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
              <BarChart data={monthlyIncomeChartData} barColor="#10b981" label="📈 Monthly Income Collections" />
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
              <BarChart data={monthlyExpenseChartData} barColor="#f43f5e" label="📉 Monthly Expense Outflows" />
            </div>
          </div>

          {expenseDonutData.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
              <DonutChart data={expenseDonutData} title="🍩 Expense Category Breakdown" />
            </div>
          )}
        </>
      )}
    </div>
  );
};

// ─── KPI Card Sub-Component ──────────────────────────────────
const KpiCard = ({ label, value, icon, color }) => {
  const colorMap = {
    slate: "bg-slate-50 border-slate-200 text-slate-700",
    emerald: "bg-emerald-50 border-emerald-200 text-emerald-700",
    rose: "bg-rose-50 border-rose-200 text-rose-700",
    sky: "bg-sky-50 border-sky-200 text-sky-700",
  };
  const scheme = colorMap[color] || colorMap.slate;

  return (
    <div className={`border rounded-xl p-4 shadow-sm ${scheme}`}>
      <div className="flex items-center justify-between">
        <p className="text-[10px] font-bold uppercase tracking-wider opacity-70">{label}</p>
        <span className="text-lg">{icon}</span>
      </div>
      <p className="text-xl font-extrabold mt-1 font-mono">
        ₹{Number(value || 0).toLocaleString()}
      </p>
    </div>
  );
};

export default FinancialSummary;
