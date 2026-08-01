import React, { useEffect, useState } from "react";
import axios from "axios";
import { API_BASE_URL } from "../../api";

const AnnouncementPage = ({ authHeader }) => {
  const [announcements, setAnnouncements] = useState([]);
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [feedback, setFeedback] = useState("");
  const [editMode, setEditMode] = useState(false);
  const [editId, setEditId] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editMessage, setEditMessage] = useState("");

  useEffect(() => {
    fetchAnnouncements();
  }, []);

  const fetchAnnouncements = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/api/announcements/`, authHeader);
      setAnnouncements(res.data);
    } catch (_err) {
      setFeedback("❌ Failed to load announcements.");
    }
  };

  const handleCreate = async () => {
    if (!title.trim() || !message.trim()) return;
    try {
      await axios.post(`${API_BASE_URL}/api/announcements/`, { title, message }, authHeader);
      setTitle("");
      setMessage("");
      fetchAnnouncements();
      setFeedback("✅ Announcement posted.");
    } catch {
      setFeedback("❌ You may not have permission to post.");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this announcement?")) return;
    try {
      await axios.delete(`${API_BASE_URL}/api/announcements/${id}/`, authHeader);
      fetchAnnouncements();
      setFeedback("🗑️ Deleted.");
    } catch {
      setFeedback("❌ Delete failed.");
    }
  };

  const openEdit = (a) => {
    setEditId(a.id);
    setEditTitle(a.title);
    setEditMessage(a.message);
    setEditMode(true);
  };

  const handleEditSave = async () => {
    try {
      await axios.put(
        `${API_BASE_URL}/api/announcements/${editId}/`,
        { title: editTitle, message: editMessage },
        authHeader
      );
      setEditMode(false);
      fetchAnnouncements();
      setFeedback("✏️ Edited successfully.");
    } catch {
      setFeedback("❌ Edit failed.");
    }
  };

  return (
    <div className="max-w-3xl mx-auto p-4">
      <h2 className="text-2xl font-bold mb-4">📢 Announcements</h2>

      {/* Create Section - allowed roles handled by backend */}
      <div className="mb-6 bg-gray-100 p-4 rounded">
        <h3 className="font-semibold mb-2">Create Announcement</h3>
        <input
          type="text"
          placeholder="Title"
          className="border px-3 py-2 mb-2 w-full rounded"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <textarea
          placeholder="Message"
          className="border px-3 py-2 mb-2 w-full rounded"
          rows={3}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
        <button
          onClick={handleCreate}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
        >
          Post
        </button>
      </div>

      {/* Announcements List */}
      {announcements.length === 0 ? (
        <p className="text-gray-600">No announcements yet.</p>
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
              <p className="text-gray-700 mt-2">{a.message}</p>
              {/* Actions visible for users with backend permissions */}
              <div className="flex gap-2 mt-2 justify-end">
                <button
                  onClick={() => openEdit(a)}
                  className="text-sm bg-yellow-500 text-white px-3 py-1 rounded hover:bg-yellow-600"
                >
                  Edit
                </button>
                <button
                  onClick={() => handleDelete(a.id)}
                  className="text-sm bg-red-500 text-white px-3 py-1 rounded hover:bg-red-600"
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* Edit Modal */}
      {editMode && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex justify-center items-center z-50">
          <div className="bg-white p-6 rounded shadow-md max-w-md w-full">
            <h3 className="text-lg font-bold mb-4">Edit Announcement</h3>
            <input
              type="text"
              className="border w-full px-3 py-2 mb-3 rounded"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
            />
            <textarea
              className="border w-full px-3 py-2 mb-3 rounded"
              rows={4}
              value={editMessage}
              onChange={(e) => setEditMessage(e.target.value)}
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setEditMode(false)}
                className="bg-gray-500 text-white px-4 py-2 rounded hover:bg-gray-600"
              >
                Cancel
              </button>
              <button
                onClick={handleEditSave}
                className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {feedback && <p className="mt-4 text-blue-600">{feedback}</p>}
    </div>
  );
};

export default AnnouncementPage;
