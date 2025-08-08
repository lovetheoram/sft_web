// pages/SpecialChargeManager.jsx

import React, { useState, useEffect } from "react";
import axios from "axios";
import { API_BASE_URL } from "../../api";

const SpecialChargeManager = ({ authHeader }) => {
  const [charges, setCharges] = useState([]);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [description, setDescription] = useState("");

  const fetchCharges = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/api/specialcharges/`, authHeader);
      setCharges(res.data);
    } catch (err) {
      console.error("Failed to fetch special charges", err);
    }
  };

  const addCharge = async () => {
    try {
      const res = await axios.post(
        `${API_BASE_URL}/api/specialcharges/`,
        {
          title,
          amount_expected: amount,
          due_date: dueDate,
          description,
        },
        authHeader
      );
      setCharges([...charges, res.data]);
      setTitle("");
      setAmount("");
      setDueDate("");
      setDescription("");
    } catch (err) {
      console.error("Failed to add special charge", err);
    }
  };

  const deleteCharge = async (id) => {
    if (!window.confirm("Delete this special charge?")) return;
    try {
      await axios.delete(`${API_BASE_URL}/api/specialcharges/${id}/`, authHeader);
      setCharges(charges.filter((c) => c.id !== id));
    } catch (err) {
      console.error("Failed to delete charge", err);
    }
  };

  useEffect(() => {
    fetchCharges();
  }, []);

  return (
    <div className="p-4 bg-white rounded shadow mb-6">
      <h2 className="text-lg font-bold mb-4">⚡ Special Charges</h2>

      <div className="flex flex-wrap gap-2 mb-4">
        <input
          type="text"
          placeholder="Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="border px-3 py-1 rounded"
        />
        <input
          type="number"
          placeholder="Amount"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className="border px-3 py-1 rounded"
        />
        <input
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          className="border px-3 py-1 rounded"
        />
        <input
          type="text"
          placeholder="Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="border px-3 py-1 rounded"
        />
        <button
          onClick={addCharge}
          className="bg-green-600 text-white px-4 py-1 rounded hover:bg-green-700"
        >
          Add
        </button>
      </div>

      <table className="w-full border text-sm">
        <thead className="bg-gray-100">
          <tr>
            <th className="border px-2 py-1">ID</th>
            <th className="border px-2 py-1">Title</th>
            <th className="border px-2 py-1">Amount</th>
            <th className="border px-2 py-1">Due Date</th>
            <th className="border px-2 py-1">Description</th>
            <th className="border px-2 py-1 text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {charges.map((c) => (
            <tr key={c.id}>
              <td className="border px-2 py-1">{c.id}</td>
              <td className="border px-2 py-1">{c.title}</td>
              <td className="border px-2 py-1">₹{c.amount_expected}</td>
              <td className="border px-2 py-1">{c.due_date}</td>
              <td className="border px-2 py-1">{c.description}</td>
              <td className="border px-2 py-1 text-right">
                <button
                  onClick={() => deleteCharge(c.id)}
                  className="text-red-600 font-semibold"
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default SpecialChargeManager;
