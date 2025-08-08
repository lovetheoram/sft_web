import React, { useState } from "react";
import NotificationPage from "./NotificationPage";
import ComplaintPage from "./ComplaintPage";
import AnnouncementPage from "./AnnouncementPage";
import DocumentPage from "./DocumentPage";

const AdminPanel = () => {
  const [activeTab, setActiveTab] = useState("notifications");
  const token = localStorage.getItem("accessToken");
  const authHeader = { headers: { Authorization: `Bearer ${token}` } };

  const renderTab = () => {
    switch (activeTab) {
      case "notifications":
        return <NotificationPage  authHeader={authHeader}/>;
      case "complaints":
        return <ComplaintPage authHeader={authHeader}/>;
      case "announcements":
        return <AnnouncementPage authHeader={authHeader}/>;
      case "documents":
        return <DocumentPage authHeader={authHeader}/>;
      default:
        return null;
    }
  };

  return (
    <div className="relative min-h-screen bg-gray-100 ">
      <div className="p-6 max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold mb-4">Admin Dashboard</h1>

        <div className="flex space-x-4 mb-6">
          <button
            onClick={() => setActiveTab("notifications")}
            className={`px-4 py-2 rounded ${activeTab === "notifications" ? "bg-blue-600 text-white" : "bg-gray-200"}`}
          >
            Notifications
          </button>
          <button
            onClick={() => setActiveTab("complaints")}
            className={`px-4 py-2 rounded ${activeTab === "complaints" ? "bg-blue-600 text-white" : "bg-gray-200"}`}
          >
            Complaints
          </button>
          <button
            onClick={() => setActiveTab("announcements")}
            className={`px-4 py-2 rounded ${activeTab === "announcements" ? "bg-blue-600 text-white" : "bg-gray-200"}`}
          >
            Announcements
          </button>
          <button
            onClick={() => setActiveTab("documents")}
            className={`px-4 py-2 rounded ${activeTab === "documents" ? "bg-blue-600 text-white" : "bg-gray-200"}`}
          >
            Documents
          </button>
        </div>

        {/* ✅ Avoid clipping here */}
        <div className="relative z-0">
          {renderTab()}
        </div>
      </div>
    </div>
  );
};

export default AdminPanel;
