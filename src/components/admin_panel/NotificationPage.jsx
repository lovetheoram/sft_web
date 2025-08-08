import React, { useEffect, useState } from "react";
import axios from "axios";
import { API_BASE_URL } from "../../api";

const NotificationPage = ({authHeader}) => {
  const [notifications, setNotifications] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [filterStatus, setFilterStatus] = useState("all");

  
  const fetchNotifications = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/api/notifications/`, authHeader);
      setNotifications(res.data);
    } catch (error) {
      console.error("Error fetching notifications", error);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const handleView = async (notificationId) => {
    try {
      const res = await axios.get(`${API_BASE_URL}/api/notifications/${notificationId}/`, authHeader);
      setSelectedId(notificationId);
      setSelectedDetail(res.data);
    } catch (error) {
      console.error("Error retrieving notification:", error);
    }
  };

  const handleAction = async (type) => {
    if (!selectedDetail || !selectedDetail.income) return;

    const incomeId = selectedDetail.income.id;

    try {
      const url =
        type === "verify"
          ? `${API_BASE_URL}/api/income/${incomeId}/verify/`
          : `${API_BASE_URL}/api/income/${incomeId}/reject/`;

      await axios.post(url, {}, authHeader);
      setSelectedDetail(null);
      setSelectedId(null);
      fetchNotifications();
    } catch (error) {
      console.error(`Error during ${type}:`, error);
    }
  };

  const getStatusLabel = (status) => {
    if (status === "verified") return <span className="text-green-600">Verified</span>;
    if (status === "fraud") return <span className="text-red-600">Rejected</span>;
    return <span className="text-yellow-600">Pending</span>;
  };

  const filteredNotifications =
    filterStatus === "all"
      ? notifications
      : notifications.filter((n) => n.income?.status === filterStatus);

  return (
    <div className="p-6 max-w-3xl mx-auto min-h-screen bg-gray-100 overflow-y-auto">
      <h2 className="text-2xl font-bold mb-4">Notifications</h2>

      {/* 🔽 Filter */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-1">Filter by Status</label>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="w-full max-w-xs border rounded px-3 py-2 shadow-sm focus:outline-none focus:ring focus:border-blue-300"
        >
          <option value="all">All</option>
          <option value="pending">Pending</option>
          <option value="verified">Verified</option>
          <option value="fraud">Rejected</option>
        </select>
      </div>

      {/* 🔔 Notification List */}
      <ul className="space-y-4">
        {filteredNotifications.length === 0 ? (
          <p className="text-gray-500">No notifications found for selected status.</p>
        ) : (
          filteredNotifications.map((n) => (
            <li key={n.id} className="p-4 border rounded shadow-sm bg-white">
              <div className="font-medium text-lg">{n.message}</div>
              {n.income ? (
                <>
                  <div className="text-sm text-gray-600">
{/* <span className="mr-4">From: {n.income?.member?.user?.username || "Unknown"}</span> */}
<span className="mr-4">
  From: {
    typeof n.income?.member === "object"
      ? n.income.member?.user?.username || "Unknown"
      : n.income?.member || "Unknown"
  }
</span>

                    <span>Income ID: {n.income.id}</span>
                  </div>
                  <div className="text-sm mt-1">
                    Status: {getStatusLabel(n.income.status)} | Seen: {n.seen ? "Yes" : "No"}
                  </div>
                </>
              ) : (
                <p className="text-sm text-red-500">Related income record not found.</p>
              )}
              <div className="text-xs text-gray-400 mt-1">
                {new Date(n.created_at).toLocaleString()}
              </div>

              <button
                className="mt-3 mr-2 px-3 py-1 bg-indigo-600 text-white rounded hover:bg-indigo-700"
                onClick={() => handleView(n.id)}
              >
                View Details
              </button>

              {selectedId === n.id && selectedDetail && (
                <div className="mt-4 border-t pt-4 text-sm space-y-2">
                  <p><strong>Message:</strong> {selectedDetail.message}</p>
                  {selectedDetail.income ? (
                    <>
                      <p><strong>Income ID:</strong> {selectedDetail.income.id}</p>
                      <p><strong>Seen:</strong> {selectedDetail.seen ? "Yes" : "No"}</p>
                      <p><strong>Status:</strong> {getStatusLabel(selectedDetail.income.status)}</p>

                      {selectedDetail.income.payment_proof && (
                        <p>
                          <strong>Payment Proof:</strong>{" "}
                          <a
                            href={selectedDetail.income.payment_proof}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 underline"
                          >
                            View File
                          </a>
                        </p>
                      )}

                      {selectedDetail.income.status === "pending" && (
                        <div className="flex gap-2 mt-2">
                          <button
                            onClick={() => handleAction("verify")}
                            className="bg-green-600 text-white px-4 py-1 rounded hover:bg-green-700"
                          >
                            Verify
                          </button>
                          <button
                            onClick={() => handleAction("reject")}
                            className="bg-red-600 text-white px-4 py-1 rounded hover:bg-red-700"
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </>
                  ) : (
                    <p className="text-red-500">Income record not found for this notification.</p>
                  )}
                </div>
              )}
            </li>
          ))
        )}
      </ul>

      <div className="h-10"></div>
    </div>
  );
};

export default NotificationPage;
