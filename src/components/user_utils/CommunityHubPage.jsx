import React, { useState, useEffect } from "react";
import { useAuth } from "../../context/AuthContext";
import AnnouncementPageUser from "./AnnouncementPageUser";
import AnnouncementPage from "../admin_panel/AnnouncementPage";
import ComplaintForm from "./ComplaintForm";
import AdminComplaintPage from "../admin_panel/ComplaintPage";
import NotificationPage from "../admin_panel/NotificationPage";

const CommunityHubPage = ({ initialSubTab = "announcements" }) => {
  // isAdmin already computed correctly in AuthContext — no triple-check needed
  const { isAdmin } = useAuth();
  const [activeSubTab, setActiveSubTab] = useState(initialSubTab);

  useEffect(() => {
    if (initialSubTab) setActiveSubTab(initialSubTab);
  }, [initialSubTab]);

  const tabs = [
    { id: "announcements", label: "📢 Announcements" },
    { id: "complaints", label: "⚠️ Complaints" },
    { id: "notifications", label: "🔔 Notifications" },
  ];

  const renderSubTab = () => {
    switch (activeSubTab) {
      case "announcements":
        return isAdmin ? <AnnouncementPage /> : <AnnouncementPageUser />;
      case "complaints":
        return isAdmin ? <AdminComplaintPage /> : <ComplaintForm />;
      case "notifications":
        return <NotificationPage />;
      default:
        return isAdmin ? <AnnouncementPage /> : <AnnouncementPageUser />;
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header + Sub-tab Selector */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            🏛️ Community & Updates Hub
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Official announcements, complaint tickets, and activity notifications inbox
          </p>
        </div>

        {/* Tab Pills — responsive wrap */}
        <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
          {tabs.map((tab) => {
            const isActive = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveSubTab(tab.id)}
                className={`
                  px-4 py-2 rounded-lg font-semibold text-xs transition-all flex items-center gap-1.5
                  ${isActive
                    ? "bg-sky-600 text-white shadow-sm"
                    : "bg-slate-50 text-slate-600 hover:bg-sky-50 hover:text-sky-700 border border-slate-200"
                  }
                `}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Sub-tab Content Area */}
      <div>{renderSubTab()}</div>
    </div>
  );
};

export default CommunityHubPage;
