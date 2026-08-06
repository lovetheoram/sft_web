import React, { useState } from "react";
import financeService from "../../services/financeService";
import AdminUserPanel from "./AdminUserPanel";
import AdminIncomePanel from "./AdminIncomePanel";
import AdminExpensePanel from "./AdminExpensePanel";
import UtilsPage from "./UtilsPage";

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState("users");
  const [clearingCache, setClearingCache] = useState(false);
  const [cacheStatus, setCacheStatus] = useState("");

  const handleClearCache = async () => {
    setClearingCache(true);
    setCacheStatus("");
    try {
      await financeService.clearCache();
      setCacheStatus("✅ Cache cleared!");
      setTimeout(() => setCacheStatus(""), 4000);
    } catch (err) {
      console.error("Clear cache error:", err);
      setCacheStatus("❌ Failed");
      setTimeout(() => setCacheStatus(""), 4000);
    } finally {
      setClearingCache(false);
    }
  };

  const tabs = [
    { key: "users", label: "Users", icon: "👤" },
    { key: "utility", label: "Utility", icon: "📁" },
    { key: "income", label: "Income Audit", icon: "💰" },
    { key: "expenses", label: "Expense Audit", icon: "💸" },
  ];

  const renderTab = () => {
    switch (activeTab) {
      case "users":
        return <AdminUserPanel />;
      case "utility":
        return <UtilsPage />;
      case "income":
        return <AdminIncomePanel />;
      case "expenses":
        return <AdminExpensePanel />;
      default:
        return <AdminUserPanel />;
    }
  };

  return (
    <div className="space-y-5">
      {/* Header + Tab Selector */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              📈 Admin Analytics & Management
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              User management, building utilities, income audit verification, and expense review
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleClearCache}
              disabled={clearingCache}
              title="Purge backend Redis/LocMem system cache"
              className="bg-amber-500 hover:bg-amber-600 active:bg-amber-700 disabled:opacity-50 text-white font-semibold text-xs px-3.5 py-2 rounded-lg shadow-sm transition flex items-center gap-1.5 cursor-pointer"
            >
              {clearingCache ? "⏳ Clearing..." : "🧹 Clear System Cache"}
            </button>
            {cacheStatus && (
              <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-1.5 rounded-lg">
                {cacheStatus}
              </span>
            )}
          </div>
        </div>

        {/* Tab Pills */}
        <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`
                  px-3 py-2 rounded-lg font-semibold text-xs transition-all flex items-center gap-1.5
                  ${isActive
                    ? "bg-sky-600 text-white shadow-sm"
                    : "bg-slate-50 text-slate-600 hover:bg-sky-50 hover:text-sky-700 border border-slate-200"
                  }
                `}
              >
                <span>{tab.icon}</span>
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Tab Content */}
      <div>
        {renderTab()}
      </div>
    </div>
  );
};

export default AdminDashboard;
