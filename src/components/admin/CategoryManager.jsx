import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import { API_BASE_URL } from "../../api";

const CategoryManager = ({ authHeader}) => {
  const [categories, setCategories] = useState([]);
  const [newCategoryName, setNewCategoryName] = useState("");
  const categoryInputRef = useRef(null);
  const [message, setMessage] = useState("");
  const [buildingId ,setBuildingId]=useState(0)
  console.log(buildingId,"    ")
  const fetchCategories = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/api/categories/`, authHeader);
      setCategories(res.data);
    } catch (err) {
      setMessage("❌ Error fetching categories.");
    }
  };
  
  const fetchBuilding = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/api/building/my_building`, authHeader);
     
      setBuildingId(res.data.id);
    } catch (err) {
      console.error("Error fetching buildings", err);
    }
  };

  useEffect(() => {
    fetchCategories();
    fetchBuilding();
  }, []);

  const addCategory = async () => {
    if (!newCategoryName.trim()) return;
    try {
      const res = await axios.post(
        `${API_BASE_URL}/api/categories/`,
        { name: newCategoryName, building_id: buildingId },
        authHeader
      );
      setCategories([...categories, res.data]);
      setNewCategoryName("");
      categoryInputRef.current.focus();
      setMessage("✅ Category added.");
    } catch {
      setMessage("❌ Could not add category.");
    }
  };

  const deleteCategory = async (id) => {
    if (!window.confirm("Are you sure you want to delete this category?")) return;
    try {
      await axios.delete(`${API_BASE_URL}/api/categories/${id}/`, authHeader);
      setCategories(categories.filter((c) => c.id !== id));
      setMessage("🗑️ Category deleted.");
    } catch {
      setMessage("❌ Could not delete category.");
    }
  };

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold">📁 Categories</h2>
      <div className="flex gap-2">
        <input
          type="text"
          value={newCategoryName}
          ref={categoryInputRef}
          onChange={(e) => setNewCategoryName(e.target.value)}
          placeholder="New category name"
          className="border px-3 py-1 rounded w-full"
        />
        <button onClick={addCategory} className="bg-green-600 text-white px-4 py-1 rounded hover:bg-green-700">
          Add
        </button>
      </div>
      <table className="w-full text-sm border">
        <thead className="bg-gray-100">
          <tr>
            <th className="border px-2 py-1">ID</th>
            <th className="border px-2 py-1">Name</th>
            <th className="border px-2 py-1 text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {categories.map((cat) => (
            <tr key={cat.id}>
              <td className="border px-2 py-1">{cat.id}</td>
              <td className="border px-2 py-1">{cat.name}</td>
              <td className="border px-2 py-1 text-right">
                <button
                  onClick={() => deleteCategory(cat.id)}
                  className="bg-red-500 text-white px-2 py-0.5 rounded text-xs hover:bg-red-600"
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {message && <p className="text-blue-600">{message}</p>}
    </div>
  );
};

export default CategoryManager;