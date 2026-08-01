import React, { useEffect, useState, useRef } from "react";
import axios from "axios";
import { API_BASE_URL } from "../../api";

const FlatManager = ({ authHeader }) => {
  const [flats, setFlats] = useState([]);
  const [newFlatNumber, setNewFlatNumber] = useState("");
  const [message, setMessage] = useState("");
  const [buildings, setBuildings] = useState([]); // list of buildings (for superadmin)
  const [selectedBuildingId, setSelectedBuildingId] = useState("");
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);

  const flatInputRef = useRef(null);

  // 🔁 Fetch current user's building (for admin)
  const fetchMyBuilding = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/api/building/my_building/`, authHeader);
      setBuildings([res.data]);
      setSelectedBuildingId(res.data.id);
      setIsSuperAdmin(false);
    } catch (_err) {
      // If user is superadmin, fallback to full list
      fetchAllBuildings();
    }
  };

  // 🔁 Fetch all buildings (for superadmin)
  const fetchAllBuildings = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/api/building/`, authHeader);
      setBuildings(res.data);
      setIsSuperAdmin(true);
    } catch (_err) {
      console.error("Could not fetch buildings.");
      setMessage("❌ Error fetching buildings.");
    }
  };

  // 🔁 On load: fetch my_building or fallback to all buildings
  useEffect(() => {
    fetchMyBuilding();
  }, []);

  // 🔁 When building selected, fetch flats
  useEffect(() => {
    if (selectedBuildingId) fetchFlats(selectedBuildingId);
    else setFlats([]);
  }, [selectedBuildingId]);

  const fetchFlats = async (buildingId) => {
    try {
      const res = await axios.get(`${API_BASE_URL}/api/flat/?building_id=${buildingId}`, authHeader);
      setFlats(res.data);
    } catch (err) {
      console.error("Failed to fetch flats", err);
      setMessage("❌ Could not fetch flats.");
    }
  };

  const addFlat = async () => {
    if (!newFlatNumber.trim() || !selectedBuildingId) return;
    try {
      const payload = {
        number: newFlatNumber,
        is_occupied: false,
        building_id : selectedBuildingId
      };

      

      const res = await axios.post(`${API_BASE_URL}/api/flat/`, payload, authHeader);
      setFlats([...flats, res.data]);
      setNewFlatNumber("");
      flatInputRef.current?.focus();
      setMessage("✅ Flat added.");
    } catch (err) {
      console.error("Failed to add flat", err);
      setMessage("❌ Could not add flat.");
    }
  };

  const deleteFlat = async (id) => {
    if (!window.confirm("Are you sure you want to delete this flat?")) return;
    try {
      await axios.delete(`${API_BASE_URL}/api/flat/${id}/`, authHeader);
      setFlats(flats.filter((f) => f.id !== id));
      setMessage("🗑️ Flat deleted.");
    } catch (err) {
      console.error("Failed to delete flat", err);
      setMessage("❌ Could not delete flat.");
    }
  };

  return (
    <div className="mb-10">
      <h2 className="text-lg font-semibold mb-3">🏠 Manage Flats</h2>

      {isSuperAdmin ? (
        <div className="mb-4">
          <label className="block text-sm font-medium mb-1">Select Building</label>
          <select
            className="border px-3 py-2 rounded w-full max-w-xs"
            value={selectedBuildingId}
            onChange={(e) => setSelectedBuildingId(e.target.value)}
          >
            <option value="">-- Select --</option>
            {buildings.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
      ) : (
        <p className="text-sm mb-3 text-gray-600">
          Managing flats for <strong>{buildings[0]?.name}</strong>
        </p>
      )}

      {selectedBuildingId && (
        <>
          <div className="flex gap-2 mb-4 flex-col sm:flex-row">
            <input
              type="text"
              ref={flatInputRef}
              value={newFlatNumber}
              onChange={(e) => setNewFlatNumber(e.target.value)}
              placeholder="Flat number"
              className="border px-3 py-2 rounded flex-grow max-w-xs"
            />
            <button
              onClick={addFlat}
              className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
            >
              Add Flat
            </button>
          </div>

          {flats.length === 0 ? (
            <p className="text-sm text-gray-600">No flats found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm border">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="border px-2 py-1">ID</th>
                    <th className="border px-2 py-1">Number</th>
                    <th className="border px-2 py-1">Occupied</th>
                    <th className="border px-2 py-1 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {flats.map((flat) => (
                    <tr key={flat.id}>
                      <td className="border px-2 py-1">{flat.id}</td>
                      <td className="border px-2 py-1">{flat.number}</td>
                      <td className="border px-2 py-1">
                        {flat.is_occupied ? "Yes" : "No"}
                      </td>
                      <td className="border px-2 py-1 text-right">
                        <button
                          onClick={() => deleteFlat(flat.id)}
                          className="bg-red-500 text-white px-2 py-1 rounded text-xs hover:bg-red-600"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {message && <div className="mt-3 text-blue-700">{message}</div>}
    </div>
  );
};

export default FlatManager;
