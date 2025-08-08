import React, { useEffect, useState, useRef } from "react";
import axios from "axios";
import { API_BASE_URL } from "../api";

const ExpensePage = () => {
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [amount, setAmount] = useState("");
  const [month, setMonth] = useState("");
  const [note, setNote] = useState("");
  const [message, setMessage] = useState("");
  const [expenses, setExpenses] = useState([]);
  const [buildingId, setBuildingId] = useState(null);
  const amountInputRef = useRef(null);

  const token = localStorage.getItem("accessToken");
  const authHeader = {
    headers: { Authorization: `Bearer ${token}` },
  };

  const fetchBuilding = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/api/building/my_building/`, authHeader);
      setBuildingId(res.data.id);
    } catch (err) {
      console.error("❌ Could not fetch building for admin.", err);
      setMessage("❌ You must be a building admin to add expenses.");
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/api/categories/`, authHeader);
      setCategories(res.data);
    } catch (err) {
      console.error("Failed to fetch categories", err);
    }
  };

  const fetchExpenses = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/api/expense/`, authHeader);
      setExpenses(res.data);
    } catch (err) {
      console.error("Failed to fetch expenses", err);
    }
  };

  useEffect(() => {
    fetchBuilding();
    fetchCategories();
    fetchExpenses();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!buildingId) {
      setMessage("❌ You are not authorized to add expenses.");
      return;
    }

    if (!selectedCategory || !amount || !month) {
      setMessage("⚠️ All fields except note are required.");
      return;
    }

    try {
      await axios.post(
        `${API_BASE_URL}/api/expense/`,
        {
          category_id: selectedCategory,
          amount,
          date: `${month}-01`,
          description: note,
          building_id: buildingId,
        },
        authHeader
      );

      setMessage("✅ Expense added successfully!");
      setAmount("");
      setSelectedCategory("");
      setMonth("");
      setNote("");
      fetchExpenses();
      amountInputRef.current?.focus();
    } catch (err) {
      console.error("Failed to add expense", err.response?.data || err);
      setMessage("❌ Failed to add expense.");
    }
  };

  return (
    <div className="max-w-2xl mx-auto bg-white p-6 rounded shadow">
      <h2 className="text-xl font-semibold mb-4">Add Expense</h2>

      {message && (
        <p className={`mb-4 text-sm ${message.startsWith("✅") ? "text-green-700" : "text-red-700"}`}>
          {message}
        </p>
      )}

      {buildingId && (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block mb-1 font-medium">Category</label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full border px-3 py-2 rounded"
              required
            >
              <option value="">-- Select Category --</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block mb-1 font-medium">Amount (₹)</label>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              ref={amountInputRef}
              className="w-full border px-3 py-2 rounded"
              required
            />
          </div>

          <div>
            <label className="block mb-1 font-medium">Month</label>
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="w-full border px-3 py-2 rounded"
              required
            />
          </div>

          <div>
            <label className="block mb-1 font-medium">Note (Optional)</label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full border px-3 py-2 rounded"
            />
          </div>

          <button
            type="submit"
            className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700"
          >
            Add Expense
          </button>
        </form>
      )}

      <h3 className="text-lg font-semibold mt-8 mb-2">Expense Records</h3>
      <table className="w-full border text-sm">
        <thead className="bg-gray-100">
          <tr>
            <th className="border px-3 py-2">Category</th>
            <th className="border px-3 py-2">Amount (₹)</th>
            <th className="border px-3 py-2">Date</th>
            <th className="border px-3 py-2">Note</th>
          </tr>
        </thead>
        <tbody>
          {expenses.map((exp) => (
            <tr key={exp.id}>
              <td className="border px-3 py-2">{exp.category?.name || exp.category}</td>
              <td className="border px-3 py-2 text-right">₹{exp.amount}</td>
              <td className="border px-3 py-2">{exp.date}</td>
              <td className="border px-3 py-2">{exp.description}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default ExpensePage;
