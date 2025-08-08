import React, { useEffect, useState } from "react";
import axios from "axios";
import { Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  LineElement,
  PointElement,
  CategoryScale,
  LinearScale,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import { API_BASE_URL } from "../../api";

ChartJS.register(LineElement, PointElement, CategoryScale, LinearScale, Title, Tooltip, Legend);

const AdminExpensePanel = () => {
  const [expenses, setExpenses] = useState([]);
  const [filteredExpenses, setFilteredExpenses] = useState([]);
  const [buildings, setBuildings] = useState([]);
  const [selectedBuilding, setSelectedBuilding] = useState(null);
  const [yearFilter, setYearFilter] = useState(new Date().getFullYear());
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);

  const token = localStorage.getItem("accessToken");
  const authHeader = { headers: { Authorization: `Bearer ${token}` } };

  useEffect(() => {
    getCurrentUser();
    getBuildings();
  }, []);

  useEffect(() => {
    if (user) fetchExpenses();
  }, [user, selectedBuilding]);

  useEffect(() => {
    filterByYear(yearFilter);
  }, [expenses, yearFilter]);

  const getCurrentUser = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/api/currentUser/`, authHeader);
      setUser(res.data);
      if (!res.data.flat) {
        // super admin
        setSelectedBuilding(null);
      } else {
        setSelectedBuilding(res.data.flat.building.id);
      }
    } catch (err) {
      console.error("Error fetching user:", err);
    }
  };

  const getBuildings = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/api/building/`, authHeader);
      setBuildings(res.data);
      if (res.data.length > 0 && selectedBuilding === null && user?.flat === null) {
        setSelectedBuilding(res.data[0].id);
      }
    } catch (err) {
      console.error("Error fetching buildings:", err);
    }
  };

  const fetchExpenses = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_BASE_URL}/api/expense/`, authHeader);
      let data = res.data;

      if (!user?.flat && selectedBuilding) {
        data = data.filter((e) => e.building?.id === selectedBuilding);
      } else if (user?.flat) {
        data = data.filter((e) => e.building?.id === user.flat.building.id);
      }
      setExpenses(data);
    } catch (err) {
      console.error("Error fetching expense data:", err);
    } finally {
      setLoading(false);
    }
  };

  const filterByYear = (year) => {
    const parsedYear = parseInt(year);
    const filtered = expenses.filter((e) => new Date(e.date).getFullYear() === parsedYear);
    setFilteredExpenses(filtered);
  };

  const chartData = {
    labels: filteredExpenses.map((e) => new Date(e.date).toLocaleDateString()),
    datasets: [
      {
        label: "Expense Over Time",
        data: filteredExpenses.map((e) => e.amount),
        borderColor: "#ef4444",
        backgroundColor: "#fca5a5",
        fill: false,
        tension: 0.3,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: { position: "top" },
      title: { display: true, text: "Expense Chart" },
    },
  };

  return (
    <div className="max-w-6xl mx-auto p-6 bg-white shadow rounded">
      <h2 className="text-xl font-bold mb-4">Admin Expense Overview</h2>

      {user && !user.flat && (
        <div className="mb-4">
          <label className="mr-2 font-medium">Select Building:</label>
          <select
            value={selectedBuilding || ""}
            onChange={(e) => setSelectedBuilding(parseInt(e.target.value))}
            className="border px-3 py-1 rounded"
          >
            {buildings.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="mb-4">
        <label className="mr-2 font-medium">Filter by Year:</label>
        <select
          value={yearFilter}
          onChange={(e) => setYearFilter(e.target.value)}
          className="border px-3 py-1 rounded"
        >
          {Array.from({ length: 5 }, (_, i) => {
            const y = new Date().getFullYear() - i;
            return (
              <option key={y} value={y}>
                {y}
              </option>
            );
          })}
        </select>
      </div>

      {loading ? (
        <p>Loading...</p>
      ) : filteredExpenses.length === 0 ? (
        <p className="text-gray-500">No expense data for {yearFilter}.</p>
      ) : (
        <div className="overflow-x-auto mb-6">
          <table className="w-full border text-sm">
            <thead className="bg-gray-100">
              <tr>
                <th className="border px-2 py-1">ID</th>
                <th className="border px-2 py-1">Category</th>
                <th className="border px-2 py-1">Amount</th>
                <th className="border px-2 py-1">Date</th>
                <th className="border px-2 py-1">Description</th>
                <th className="border px-2 py-1">Bill Number</th>
              </tr>
            </thead>
            <tbody>
              {filteredExpenses.map((e) => (
                <tr key={e.id}>
                  <td className="border px-2 py-1">{e.id}</td>
                  <td className="border px-2 py-1">{e.category?.name}</td>
                  <td className="border px-2 py-1">{e.amount}</td>
                  <td className="border px-2 py-1">{e.date}</td>
                  <td className="border px-2 py-1">{e.description}</td>
                  <td className="border px-2 py-1">{e.bill_number}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="bg-gray-100 p-4 rounded shadow">
        <Line data={chartData} options={chartOptions} />
      </div>
    </div>
  );
};

export default AdminExpensePanel;