import React, { useState, useMemo } from "react";
import { useAuth } from "../../context/AuthContext";
import BuildingManager from "./BuildingManager";
import CategoryManager from "./CategoryManager";
import FlatManager from "./FlatManager";
import SpecialChargeManager from "./SpecialChargeManager";

const UtilsPage = () => {
  const { token, isSuperAdmin } = useAuth();
  const [activeTab, setActiveTab] = useState(isSuperAdmin ? "buildings" : "categories");

  // Stable auth header from context token — not re-read from localStorage on every render
  const authHeader = useMemo(() => ({
    headers: { Authorization: `Bearer ${token}` },
  }), [token]);

  const allTabs = [
    { id: "buildings", label: "Buildings", superAdminOnly: true },
    { id: "categories", label: "Categories", superAdminOnly: false },
    { id: "flats", label: "Flats", superAdminOnly: false },
    { id: "special", label: "Special Charges", superAdminOnly: false },
  ];

  const tabs = allTabs.filter(tab => !tab.superAdminOnly || isSuperAdmin);

  return (
    <div className="space-y-5 max-w-5xl mx-auto">
      {/* Tab Pills */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
        <h2 className="text-sm font-bold text-slate-900 mb-3">🏗️ Property & Utilities Setup</h2>
        <div className="flex flex-wrap gap-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-2 rounded-lg font-semibold text-xs transition-all ${
                activeTab === tab.id
                  ? "bg-sky-600 text-white shadow-sm"
                  : "bg-slate-50 text-slate-600 hover:bg-sky-50 hover:text-sky-700 border border-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      <div>
        {activeTab === "buildings" && isSuperAdmin && <BuildingManager authHeader={authHeader} />}
        {activeTab === "categories" && <CategoryManager authHeader={authHeader} />}
        {activeTab === "flats" && <FlatManager authHeader={authHeader} />}
        {activeTab === "special" && <SpecialChargeManager authHeader={authHeader} />}
      </div>
    </div>
  );
};

export default UtilsPage;


