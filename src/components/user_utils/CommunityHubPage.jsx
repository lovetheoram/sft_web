import React, { useState, useEffect } from "react";
import { useAuth } from "../../context/AuthContext";
import AnnouncementPageUser from "./AnnouncementPageUser";
import AnnouncementPage from "../admin_panel/AnnouncementPage";
import ComplaintForm from "./ComplaintForm";
import AdminComplaintPage from "../admin_panel/ComplaintPage";
import NotificationPage from "../admin_panel/NotificationPage";
import CreateAnnouncementModal from "../common/CreateAnnouncementModal";

const CommunityHubPage = ({ initialSubTab = "announcements" }) => {
  const { isAdmin } = useAuth();
  const [activeSubTab, setActiveSubTab] = useState(initialSubTab);
  const [isAnnouncementModalOpen, setIsAnnouncementModalOpen] = useState(false);

  useEffect(() => {
    if (initialSubTab) setActiveSubTab(initialSubTab);
  }, [initialSubTab]);

  const tabs = [
    { id: "announcements", label: "📢 Announcements" },
    { id: "complaints", label: "⚠️ Complaints & Tickets" },
    { id: "notifications", label: "🔔 Activity Alerts" },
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
      {/* Streamlined Header & Navigation Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
              🏛️ Community Hub
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Official announcements, complaint ticket resolution, and alert stream
            </p>
          </div>

          {/* Single High-Impact Context-Sensitive Action */}
          <div>
            {isAdmin ? (
              <button
                onClick={() => setIsAnnouncementModalOpen(true)}
                className="bg-sky-600 hover:bg-sky-700 active:bg-sky-800 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition shadow-sm flex items-center gap-1.5"
              >
                + Broadcast Announcement
              </button>
            ) : activeSubTab !== "complaints" ? (
              <button
                onClick={() => setActiveSubTab("complaints")}
                className="bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition shadow-sm flex items-center gap-1.5"
              >
                + File Complaint Ticket
              </button>
            ) : null}
          </div>
        </div>

        {/* Clean Single Navigation Tab Bar */}
        <div className="flex flex-wrap gap-2 pt-3 border-t border-slate-100">
          {tabs.map((tab) => {
            const isActive = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveSubTab(tab.id)}
                className={`
                  px-4 py-2 rounded-xl font-bold text-xs transition-all flex items-center gap-1.5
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

      {/* Active Sub-Tab View */}
      <div>{renderSubTab()}</div>

      {/* Admin Create Announcement Modal */}
      <CreateAnnouncementModal
        isOpen={isAnnouncementModalOpen}
        onClose={() => setIsAnnouncementModalOpen(false)}
        onSuccess={() => setActiveSubTab("announcements")}
      />
    </div>
  );
};

export default CommunityHubPage;
