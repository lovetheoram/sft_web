import React, { useEffect, useState } from "react";
import axios from "axios";
import { API_BASE_URL } from "../../api";

const AnnouncementPageUser = () => {
  const [announcements, setAnnouncements] = useState([]);
  const [feedback, setFeedback] = useState("");
    const token = localStorage.getItem("accessToken");
  const authHeader = {
    headers: { Authorization: `Bearer ${token}` },
  };
  useEffect(() => {
    fetchAnnouncements();
  }, []);

  const fetchAnnouncements = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/api/announcements/`, authHeader);
      setAnnouncements(res.data);
    } catch {
      setFeedback("❌ Failed to load announcements.");
    }
  };

  return (
    <div className="max-w-3xl mx-auto p-4">
      <h2 className="text-2xl font-bold mb-6">📢 Announcements</h2>

      {announcements.length === 0 ? (
        <p className="text-gray-600">No announcements available.</p>
      ) : (
        <ul className="space-y-4">
          {announcements.map((a) => (
            <li key={a.id} className="border p-4 rounded bg-white shadow">
              <div className="flex justify-between items-center">
                <h4 className="font-semibold text-lg">{a.title}</h4>
                <span className="text-xs text-gray-500">
                  {new Date(a.created_at).toLocaleString()}
                </span>
              </div>
              <p className="text-gray-700 mt-2 whitespace-pre-wrap">{a.message}</p>
            </li>
          ))}
        </ul>
      )}

      {feedback && <p className="mt-4 text-red-600 font-medium">{feedback}</p>}
    </div>
  );
};

export default AnnouncementPageUser;
