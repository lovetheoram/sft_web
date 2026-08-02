import React, { useState } from "react";
import AdminUserPanel from "./AdminUserPanel";
import AdminIncomePanel from "./AdminIncomePanel";
import AdminExpensePanel from "./AdminExpensePanel";
import UtilsPage from "./UtilsPage";

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState("users");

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
        <div>
          <h1 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            📈 Admin Analytics & Management
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            User management, building utilities, income audit verification, and expense review
          </p>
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
