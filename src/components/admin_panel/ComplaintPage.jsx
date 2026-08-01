import React, { useEffect, useState } from "react";
import axios from "axios";
import { API_BASE_URL } from "../../api";

const AdminComplaintPage = ({ authHeader }) => {
  const [complaints, setComplaints] = useState([]);
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    fetchComplaints();
  }, []);

  const fetchComplaints = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/api/complaints/`, authHeader);
      setComplaints(res.data);
    } catch (_err) {
      setFeedback("❌ Failed to load complaints.");
    }
  };

  const handleStatusChange = async (id, newStatus) => {
    try {
      await axios.patch(
        `${API_BASE_URL}/api/complaints/${id}/`,
        { status: newStatus },
        authHeader
      );
      setFeedback("✅ Status updated.");
      fetchComplaints();
    } catch {
      setFeedback("❌ Failed to update status.");
    }
  };

  return (
    <div className="max-w-5xl mx-auto p-4">
      <h2 className="text-2xl font-bold mb-4">📬 All Complaints</h2>

      {feedback && <p className="text-blue-600 mb-2">{feedback}</p>}

      {complaints.length === 0 ? (
        <p className="text-gray-600">No complaints received.</p>
      ) : (
        <ul className="space-y-4">
          {complaints.map((complaint) => (
            <li
              key={complaint.id}
              className="border p-4 rounded shadow bg-white"
            >
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-semibold">{complaint.subject}</h3>
                <span className="text-sm text-gray-500">
                  {new Date(complaint.created_at).toLocaleString()}
                </span>
              </div>

              <p className="text-gray-800 mt-2 whitespace-pre-line">
                {complaint.description}
              </p>

              <div className="text-sm text-gray-600 mt-2 space-y-1">
                <p>
                  <strong>Sender:</strong>{" "}
                  {complaint.sender?.username || complaint.sender_name || "N/A"}
                </p>
                <p>
                  <strong>Recipient:</strong>{" "}
                  {complaint.recipient?.username ||
                    complaint.recipient_name ||
                    "N/A"}
                </p>
              </div>

              <div className="mt-3">
                <label className="text-sm font-medium">Status:</label>
                <select
                  className="ml-2 border px-2 py-1 rounded"
                  value={complaint.status}
                  onChange={(e) =>
                    handleStatusChange(complaint.id, e.target.value)
                  }
                >
                  <option value="open">Open</option>
                  <option value="in_progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                </select>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default AdminComplaintPage;
