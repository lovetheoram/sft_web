import React, { useState } from "react";
import NotificationPage from "./NotificationPage";
import ComplaintPage from "./ComplaintPage";
import AnnouncementPage from "./AnnouncementPage";
import DocumentPage from "./DocumentPage";
import IncomePage from "../IncomePage";
import ExpensePage from "../ExpensePage";

const AdminPanel = () => {
  const [activeTab, setActiveTab] = useState("notifications");
  const token = localStorage.getItem("access_token") || localStorage.getItem("token");
  const authHeader = { headers: { Authorization: `Bearer ${token}` } };

  const tabs = [
    { id: "notifications", label: "Notifications", icon: "🔔" },
    { id: "complaints", label: "Complaints", icon: "⚠️" },
    { id: "announcements", label: "Announcements", icon: "📢" },
    { id: "documents", label: "Documents", icon: "📄" },
    { id: "income-override", label: "Income Override", icon: "💳" },
    { id: "expense-override", label: "Expense Override", icon: "🧾" },
  ];

  const renderTab = () => {
    switch (activeTab) {
      case "notifications":
        return <NotificationPage authHeader={authHeader} />;
      case "complaints":
        return <ComplaintPage authHeader={authHeader} />;
      case "announcements":
        return <AnnouncementPage authHeader={authHeader} />;
      case "documents":
        return <DocumentPage authHeader={authHeader} />;
      case "income-override":
        return <IncomePage />;
      case "expense-override":
        return <ExpensePage />;
      default:
        return null;
    }
  };

  return (
    <div className="space-y-5">
      {/* Header + Tab Selector */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
        <div>
          <h1 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            ⚙️ Admin Control Center
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage notifications, complaints, announcements, documents, and override income/expense records
          </p>
        </div>

        {/* Tab Pills */}
        <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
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

export default AdminPanel;
