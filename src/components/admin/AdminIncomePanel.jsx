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

const AdminIncomePanel = () => {
  const [incomes, setIncomes] = useState([]);
  const [filteredIncomes, setFilteredIncomes] = useState([]);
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
    if (user) {
      fetchIncomes();
    }
  }, [user, selectedBuilding]);

  useEffect(() => {
    filterByYear(yearFilter);
  }, [incomes, yearFilter]);

  const getCurrentUser = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/api/currentUser/`, authHeader);
      setUser(res.data);
console.log(res,".............")
      if (res.data.flat === null) {
        // Super admin - don't set building yet
        setSelectedBuilding(null);
      } else {
        // Building admin - fix building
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
    } catch (err) {
      console.error("Error fetching buildings:", err);
    }
  };

  const fetchIncomes = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_BASE_URL}/api/income/`, authHeader);
      let data = res.data;

      // Filter by selected building
      if (user?.flat === null && selectedBuilding) {
        // Super admin view by dropdown
        data = data.filter((i) => i.building?.id === selectedBuilding);
      } else if (user?.flat?.building?.id) {
        // Building admin only sees their building
        data = data.filter((i) => i.building?.id === user.flat.building.id);
      }

      setIncomes(data);
    } catch (err) {
      console.error("Error fetching income data:", err);
    } finally {
      setLoading(false);
    }
  };

  const filterByYear = (year) => {
    const parsedYear = parseInt(year);
    const filtered = incomes.filter((i) => {
      const incomeYear = new Date(i.date).getFullYear();
      return incomeYear === parsedYear;
    });
    setFilteredIncomes(filtered);
  };

  const formatMember = (i) => {
    const user = i.member?.user;
    const flat = user?.flat;
    const building = flat?.building;
    return `${user?.username || "-"} (${building?.name || "-"} - ${flat?.number || "-"})`;
  };

  const chartData = {
    labels: filteredIncomes.map((i) => new Date(i.date).toLocaleDateString()),
    datasets: [
      {
        label: "Income Over Time",
        data: filteredIncomes.map((i) => i.amount),
        borderColor: "#3b82f6",
        backgroundColor: "#93c5fd",
        fill: false,
        tension: 0.3,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: { position: "top" },
      title: { display: true, text: "Income Chart" },
    },
  };

  return (
    <div className="max-w-6xl mx-auto p-6 bg-white shadow rounded">
      <h2 className="text-xl font-bold mb-4">Admin Income Overview</h2>

      {/* Building Filter (Only for Super Admins) */}
      {user?.flat === null && (
        <div className="mb-4">
          <label className="mr-2 font-medium">Select Building:</label>
          <select
            value={selectedBuilding || ""}
            onChange={(e) => setSelectedBuilding(parseInt(e.target.value))}
            className="border px-3 py-1 rounded"
          >
            {/* <option value="">-- Select --</option> */}
            {buildings.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Year Filter */}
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

      {/* Table */}
      {loading ? (
        <p>Loading...</p>
      ) : filteredIncomes.length === 0 ? (
        <p className="text-gray-500">No income data for {yearFilter}.</p>
      ) : (
        <div className="overflow-x-auto mb-6">
          <table className="w-full border text-sm">
            <thead className="bg-gray-100">
              <tr>
                <th className="border px-2 py-1">ID</th>
                <th className="border px-2 py-1">Member</th>
                <th className="border px-2 py-1">Amount</th>
                <th className="border px-2 py-1">Date</th>
                <th className="border px-2 py-1">Status</th>
                <th className="border px-2 py-1">Transaction ID</th>
              </tr>
            </thead>
            <tbody>
              {filteredIncomes.map((i) => (
                <tr key={i.id}>
                  <td className="border px-2 py-1">{i.id}</td>
                  <td className="border px-2 py-1">{formatMember(i)}</td>
                  <td className="border px-2 py-1">{i.amount}</td>
                  <td className="border px-2 py-1">{i.date}</td>
                  <td className="border px-2 py-1">{i.status}</td>
                  <td className="border px-2 py-1">{i.transaction_id}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Chart */}
      <div className="bg-gray-100 p-4 rounded shadow">
        <Line data={chartData} options={chartOptions} />
      </div>
    </div>
  );
};

export default AdminIncomePanel;
