import React, { useState } from "react";
import { Menu, X } from "lucide-react";
import AdminUserPanel from "./AdminUserPanel";
import AdminIncomePanel from "./AdminIncomePanel";
import AdminExpensePanel from "./AdminExpensePanel";
import UtilsPage from "./UtilsPage";

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const tabs = [
    { key: "dashboard", label: "🏠 Dashboard" },
    { key: "users", label: "👤 Users" },
    { key: "utility", label: "📁 Utility" },
    { key: "income", label: "💰 Income" },
    { key: "expenses", label: "💸 Expenses" },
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
        return (
          <div className="p-6 text-center text-gray-700">
            <h1 className="text-3xl font-bold text-indigo-700 mb-4">🏢 Admin Dashboard</h1>
            <p className="text-lg text-gray-600">
              Welcome, Admin! Select a section from the sidebar to manage your system data.
            </p>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-gray-100">
      {/* Mobile Header */}
      <div className="lg:hidden flex items-center justify-between bg-white px-4 py-3 shadow-md">
        <h1 className="text-xl font-bold text-indigo-600">Admin Panel</h1>
        <button onClick={() => setSidebarOpen(!sidebarOpen)}>
          {sidebarOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Sidebar */}
      <aside
        className={`${
          sidebarOpen ? "block" : "hidden"
        } lg:block w-full lg:w-64 bg-white shadow-lg border-r transition-all duration-300 z-20`}
      >
        <div className="hidden lg:block px-6 py-5 border-b">
          <h2 className="text-xl font-bold text-indigo-700">Admin Panel</h2>
        </div>
        <nav className="p-4 space-y-2">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => {
                setActiveTab(tab.key);
                setSidebarOpen(false);
              }}
              className={`w-full text-left px-4 py-2 rounded-md text-sm transition-all font-medium ${
                activeTab === tab.key
                  ? "bg-indigo-600 text-white shadow"
                  : "hover:bg-indigo-100 text-gray-700"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 overflow-y-auto">{renderTab()}</main>
    </div>
  );
};

export default AdminDashboard;
