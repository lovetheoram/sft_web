import React, { useEffect, useState } from "react";
import axios from "axios";
import { API_BASE_URL } from "../../api";

import BuildingManager from "./BuildingManager";
import CategoryManager from "./CategoryManager";
import FlatManager from "./FlatManager";
import SpecialChargeManager from "./SpecialChargeManager";

const UtilsPage = () => {
  const [buildings, setBuildings] = useState([]);
  const [activeTab, setActiveTab] = useState("buildings");

  const token = localStorage.getItem("accessToken");
  const authHeader = {
    headers: { Authorization: `Bearer ${token}` },
  };

  const fetchBuildings = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/api/building`, authHeader);
      setBuildings(res.data);
    } catch (err) {
      console.error("Error fetching buildings", err);
    }
  };

  useEffect(() => {
    fetchBuildings();
  }, []);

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
