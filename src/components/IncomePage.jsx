import React, { useState, useEffect } from "react";
import axios from "axios";
import { API_BASE_URL } from "../api";

const IncomePage = () => {
  const [amount, setAmount] = useState("");
  const [month, setMonth] = useState("");
  const [transactionId, setTransactionId] = useState("");
  const [paymentProof, setPaymentProof] = useState(null);
  const [specialChargeId, setSpecialChargeId] = useState("");
  const [specialCharges, setSpecialCharges] = useState([]);
  const [message, setMessage] = useState("");
  const [transactions, setTransactions] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [buildingId, setBuildingId] = useState(0);

  const token = localStorage.getItem("accessToken");
  const authHeader = {
    headers: { Authorization: `Bearer ${token}` },
  };

  const fetchBuilding = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/api/building/my_building`, authHeader);
      setBuildingId(res.data.id);
      fetchSpecialCharges(res.data.id);
    } catch (err) {
      console.error("Error fetching building", err);
    }
  };

  const fetchSpecialCharges = async (buildingId) => {
    try {
      const res = await axios.get(`${API_BASE_URL}/api/specialcharges/?building=${buildingId}`, authHeader);
      setSpecialCharges(res.data);
    } catch (err) {
      console.error("Error fetching special charges", err);
    }
  };

  useEffect(() => {
    if (!token) {
      setError("Authentication required. Please log in.");
      return;
    }
    fetchTransactions();
    fetchBuilding();
  }, [token]);

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API_BASE_URL}/api/notifications/?ordering=-created_at`, authHeader);
      const data = res.data
        .filter((n) => n.income !== null)
        .map((n) => ({ ...n.income, seen: n.seen }));
      setTransactions(data);
    } catch {
      setError("Could not fetch your transaction history.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append("amount", amount);
    formData.append("date", `${month}-01`);
    formData.append("transaction_id", transactionId);
    formData.append("building_id", buildingId);
    if (specialChargeId) formData.append("special_charge_id", specialChargeId);
    if (paymentProof) formData.append("payment_proof", paymentProof);

    try {
      await axios.post(`${API_BASE_URL}/api/income/`, formData, {
        headers: {
          ...authHeader.headers,
          "Content-Type": "multipart/form-data",
        },
      });
      setMessage("✅ Payment submitted successfully");
      setAmount("");
      setMonth("");
      setTransactionId("");
      setPaymentProof(null);
      setSpecialChargeId("");
      fetchTransactions();
    } catch {
      setMessage("❌ Failed to submit payment");
    }
  };

  if (error) return <p className="text-center text-red-600 mt-10">{error}</p>;

  return (
    <div className="max-w-4xl mx-auto bg-white p-6 rounded-2xl shadow-lg mt-8">
      <h2 className="text-3xl font-bold mb-6 text-gray-800">💸 Make a Payment</h2>
      {message && <p className="mb-4 text-sm font-medium text-blue-700">{message}</p>}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-semibold mb-1">Amount (₹)</label>
          <input
            type="number"
            className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
        </div>

        <div>
          <label className="block text-sm font-semibold mb-1">Month</label>
          <input
            type="month"
            className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            required
          />
        </div>

        <div className="md:col-span-2">
          <label className="block text-sm font-semibold mb-1">Transaction ID</label>
          <input
            type="text"
            className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={transactionId}
            onChange={(e) => setTransactionId(e.target.value)}
            required
          />
        </div>

        <div className="md:col-span-2">
          <label className="block text-sm font-semibold mb-1">Special Charge (Optional)</label>
          <select
            className="w-full border rounded-lg px-3 py-2"
            value={specialChargeId}
            onChange={(e) => setSpecialChargeId(e.target.value)}
          >
            <option value="">None</option>
            {specialCharges.map((charge) => (
              <option key={charge.id} value={charge.id}>
                {charge.title} – ₹{charge.amount_expected} {charge.id}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <label className="block text-sm font-semibold mb-1">Payment Proof (optional)</label>
          <input
            type="file"
            className="w-full border rounded-lg px-3 py-2"
            onChange={(e) => setPaymentProof(e.target.files[0])}
            accept="image/*,application/pdf"
          />
        </div>

        <div className="md:col-span-2">
          <button
            type="submit"
            className="bg-blue-600 text-white font-semibold px-6 py-2 rounded-lg hover:bg-blue-700 transition"
          >
            Submit Payment
          </button>
        </div>
      </form>

      <h3 className="text-2xl font-semibold mt-10 mb-4 text-gray-800">🧾 Payment History</h3>

      {loading ? (
        <p className="text-center">Loading...</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm border">
            <thead className="bg-gray-100 text-left">
              <tr>
                <th className="px-4 py-2 border">Amount</th>
                <th className="px-4 py-2 border">Month</th>
                <th className="px-4 py-2 border">Transaction ID</th>
                <th className="px-4 py-2 border">Special Charge</th>
                <th className="px-4 py-2 border">Status</th>
                <th className="px-4 py-2 border">Proof</th>
                <th className="px-4 py-2 border">Seen</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((i) => (
                <tr key={i.id} className="hover:bg-gray-50">
                  <td className="px-4 py-2 border text-right font-medium">₹{i.amount}</td>
                  <td className="px-4 py-2 border">
                    {new Date(i.date).toLocaleDateString("en-IN", {
                      year: "numeric",
                      month: "short",
                    })}
                  </td>
                  <td className="px-4 py-2 border">{i.transaction_id || "-"}</td>
                  <td className="px-4 py-2 border">{i.special_charge || "-"}</td>
                  <td className="px-4 py-2 border">
                    {i.status === "verified" ? (
                      <span className="text-green-600 font-semibold">Verified</span>
                    ) : i.status === "fraud" ? (
                      <span className="text-red-600 font-semibold">Rejected</span>
                    ) : (
                      <span className="text-yellow-600 font-semibold">Pending</span>
                    )}
                  </td>
                  <td className="px-4 py-2 border text-center">
                    {i.payment_proof ? (
                      <a
                        href={i.payment_proof}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 underline"
                      >
                        View
                      </a>
                    ) : (
                      "-"
                    )}
                  </td>
                  <td className="px-4 py-2 border text-center">
                    {i.seen ? "✅" : "❌"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default IncomePage;
