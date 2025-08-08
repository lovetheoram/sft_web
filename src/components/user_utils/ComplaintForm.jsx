import React, { useEffect, useState } from "react";
import axios from "axios";
import { API_BASE_URL } from "../../api";

const ComplaintForm = () => {
  const [user, setUser] = useState(null);
  const [recipients, setRecipients] = useState([]);
  const [selectedRecipient, setSelectedRecipient] = useState("");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [feedback, setFeedback] = useState("");
  const [loading, setLoading] = useState(true);

  const token = localStorage.getItem("accessToken");
  const authHeader = {
    headers: { Authorization: `Bearer ${token}` },
  };

  // Load current user
  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await axios.get(`${API_BASE_URL}/api/currentUser/`, authHeader);
        setUser(res.data);
      } catch {
        setFeedback("❌ Failed to load user info.");
      }
    };
    fetchUser();
  }, []);

  // Load building admin + super admins
  useEffect(() => {
    const fetchAdmins = async () => {
      if (!user) return;
      try {
        const [buildingAdminRes, superAdminsRes] = await Promise.all([
          axios.get(`${API_BASE_URL}/api/buildingadmin/`, authHeader),
          axios.get(`${API_BASE_URL}/api/superadmin/`, authHeader),
        ]);

        const buildingAdmin = buildingAdminRes?.data ? [buildingAdminRes.data] : [];
        const superAdminsRaw = superAdminsRes?.data;
      const superAdmins = superAdminsRaw ? [superAdminsRaw] : [];
        console.log(buildingAdmin," bbbbbb  ")
        console.log(superAdmins,"sss    ")
        const combinedRecipients = [...buildingAdmin, ...superAdmins];
        setRecipients(combinedRecipients);
        console.log(combinedRecipients,"  com  ")
      } catch (error) {
        setFeedback("❌ Failed to load admin recipients.",error);
      } finally {
        setLoading(false);
      }
    };

    fetchAdmins();
  }, [user]);

  const handleSubmit = async () => {
    if (!selectedRecipient || !subject.trim() || !description.trim()) {
      setFeedback("❌ All fields are required.");
      return;
    }

    try {
      await axios.post(
        `${API_BASE_URL}/api/complaints/`,
        {
          recipient: selectedRecipient,
          subject,
          description,
        },
        authHeader
      );
      setSubject("");
      setDescription("");
      setSelectedRecipient("");
      setFeedback("✅ Complaint submitted successfully.");
    } catch {
      setFeedback("❌ Failed to submit complaint.");
    }
  };

  return (
    <div className="max-w-xl mx-auto bg-white p-6 rounded shadow">
      <h2 className="text-xl font-bold mb-4">📝 Submit a Complaint</h2>

      {loading ? (
        <p className="text-gray-500">Loading user and recipients...</p>
      ) : (
        <>
          <label className="block font-medium mb-1">Select Recipient</label>
          <select
            className="w-full mb-4 border px-3 py-2 rounded"
            value={selectedRecipient}
            onChange={(e) => setSelectedRecipient(e.target.value)}
          >
            <option value="">-- Select Admin --</option>
            {recipients.map((r) => (
              <option key={r.id} value={r.id}>
                {r.first_name || r.username}{" "}
                ({r.flat ? "Building Admin" : "Super Admin"})
              </option>
            ))}
          </select>

          <label className="block font-medium mb-1">Subject</label>
          <input
            type="text"
            className="w-full mb-4 border px-3 py-2 rounded"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Enter subject"
          />

          <label className="block font-medium mb-1">Description</label>
          <textarea
            className="w-full mb-4 border px-3 py-2 rounded"
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe your issue..."
          />

          <button
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
            onClick={handleSubmit}
          >
            Submit Complaint
          </button>

          {feedback && <p className="mt-4 text-blue-700">{feedback}</p>}
        </>
      )}
    </div>
  );
};

export default ComplaintForm;
