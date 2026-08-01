import React, { useState } from "react";

import BuildingManager from "./BuildingManager";
import CategoryManager from "./CategoryManager";
import FlatManager from "./FlatManager";
import SpecialChargeManager from "./SpecialChargeManager";

const UtilsPage = () => {
  const [activeTab, setActiveTab] = useState("buildings");

  // Use canonical 'access_token' key (snake_case) — never camelCase 'accessToken'
  const token = localStorage.getItem("access_token") || localStorage.getItem("token");
  const authHeader = {
    headers: { Authorization: `Bearer ${token}` },
  };

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">🏗️ Setup Page</h1>

      {/* Tab Buttons */}
      <div className="flex flex-wrap gap-3 mb-6">
        <button
          onClick={() => setActiveTab("buildings")}
          className={`px-4 py-2 rounded ${
            activeTab === "buildings" ? "bg-blue-600 text-white" : "bg-gray-200"
          }`}
        >
          Buildings
        </button>
        <button
          onClick={() => setActiveTab("categories")}
          className={`px-4 py-2 rounded ${
            activeTab === "categories" ? "bg-blue-600 text-white" : "bg-gray-200"
          }`}
        >
          Categories
        </button>
        <button
          onClick={() => setActiveTab("flats")}
          className={`px-4 py-2 rounded ${
            activeTab === "flats" ? "bg-blue-600 text-white" : "bg-gray-200"
          }`}
        >
          Flats
        </button>
        <button
          onClick={() => setActiveTab("special")}
          className={`px-4 py-2 rounded ${
            activeTab === "special" ? "bg-blue-600 text-white" : "bg-gray-200"
          }`}
        >
          Special Charges
        </button>
      </div>

      {/* Tab Content */}
      <div className="mt-4">
        {activeTab === "buildings" && <BuildingManager authHeader={authHeader} />}
        {activeTab === "categories" && <CategoryManager authHeader={authHeader} />}
        {activeTab === "flats" && <FlatManager authHeader={authHeader} />}
        {activeTab === "special" && <SpecialChargeManager authHeader={authHeader} />}
      </div>
    </div>
  );
};

export default UtilsPage;
