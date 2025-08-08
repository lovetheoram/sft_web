import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import { API_BASE_URL } from "../../api";

const BuildingManager = ({ authHeader }) => {
  const [buildings, setBuildings] = useState([]);
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const inputRef = useRef(null);
  const [message, setMessage] = useState("");

  const fetchBuildings = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/api/building/`, authHeader);
      setBuildings(res.data);
    } catch {
      setMessage("❌ Error fetching buildings.");
    }
  };

  useEffect(() => {
    fetchBuildings();
  }, []);

  const addBuilding = async () => {
    if (!name.trim()) return;
    try {
      const res = await axios.post(`${API_BASE_URL}/api/building/`, { name, address }, authHeader);
      setBuildings([...buildings, res.data]);
      setName("");
      setAddress("");
      inputRef.current.focus();
      setMessage("✅ Building added.");
    } catch {
      setMessage("❌ Could not add building.");
    }
  };

  const deleteBuilding = async (id) => {
    if (!window.confirm("Are you sure you want to delete this building?")) return;
    try {
      await axios.delete(`${API_BASE_URL}/api/building/${id}/`, authHeader);
      setBuildings(buildings.filter((b) => b.id !== id));
      setMessage("🗑️ Building deleted.");
    } catch {
      setMessage("❌ Could not delete building.");
    }
  };

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold">🏗 Buildings</h2>
      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={name}
          ref={inputRef}
          onChange={(e) => setName(e.target.value)}
          placeholder="Name"
          className="border px-3 py-1 rounded w-full"
        />
        <input
          type="text"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="Address"
          className="border px-3 py-1 rounded w-full"
        />
        <button onClick={addBuilding} className="bg-green-600 text-white px-4 py-1 rounded hover:bg-green-700">
          Add
        </button>
      </div>
      <table className="w-full text-sm border">
        <thead className="bg-gray-100">
          <tr>
            <th className="border px-2 py-1">ID</th>
            <th className="border px-2 py-1">Name</th>
            <th className="border px-2 py-1">Address</th>
            <th className="border px-2 py-1 text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {buildings.map((b) => (
            <tr key={b.id}>
              <td className="border px-2 py-1">{b.id}</td>
              <td className="border px-2 py-1">{b.name}</td>
              <td className="border px-2 py-1">{b.address}</td>
              <td className="border px-2 py-1 text-right">
                <button
                  onClick={() => deleteBuilding(b.id)}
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

export default BuildingManager;