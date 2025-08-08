import React, { useEffect, useState } from "react";
import axios from "axios";
import { API_BASE_URL } from "../../api";

const DocumentPage = ({ authHeader }) => {
  const [documents, setDocuments] = useState([]);
  const [file, setFile] = useState(null);
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetchDocuments();
  }, []);

  const fetchDocuments = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/api/documents/`, authHeader);
      setDocuments(res.data);
    } catch (err) {
      console.error(err);
      setMessage("❌ Failed to load documents.");
    }
  };

  const handleUpload = async () => {
    if (!file || !title.trim()) return;

    const formData = new FormData();
    formData.append("title", title);
    formData.append("file", file);

    try {
      await axios.post(`${API_BASE_URL}/api/documents/`, formData, {
        ...authHeader,
        headers: {
          ...authHeader.headers,
          "Content-Type": "multipart/form-data",
        },
      });
      setMessage("✅ Document uploaded.");
      setTitle("");
      setFile(null);
      fetchDocuments();
    } catch (err) {
      console.error(err);
      setMessage("❌ Upload failed. (Admins only)");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this document?")) return;

    try {
      await axios.delete(`${API_BASE_URL}/api/documents/${id}/`, authHeader);
      setDocuments((prev) => prev.filter((doc) => doc.id !== id));
      setMessage("🗑️ Deleted successfully.");
    } catch (err) {
      console.error(err);
      setMessage("❌ Delete failed. (Admins only)");
    }
  };

  return (
    <div className="max-w-3xl mx-auto p-4">
      <h2 className="text-2xl font-bold mb-4">📄 Society Documents</h2>
      <p className="mb-6 text-gray-600">View and manage society-related documents.</p>

      {/* Upload Section (Backend restricts access) */}
      <div className="mb-6 bg-gray-100 p-4 rounded">
        <h3 className="font-semibold mb-2">📤 Upload New Document</h3>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Title"
          className="border px-3 py-2 mr-2 mb-2 rounded w-full sm:w-auto"
        />
        <input
          type="file"
          onChange={(e) => setFile(e.target.files[0])}
          className="mr-2 mb-2"
        />
        <button
          onClick={handleUpload}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
        >
          Upload
        </button>
      </div>

      {/* Documents Table */}
      <div>
        {documents.length === 0 ? (
          <p className="text-gray-500">No documents found.</p>
        ) : (
          <table className="w-full border text-sm">
            <thead className="bg-gray-200">
              <tr>
                <th className="border px-2 py-1 text-left">Title</th>
                <th className="border px-2 py-1 text-left">Uploaded</th>
                <th className="border px-2 py-1">File</th>
                <th className="border px-2 py-1">Action</th>
              </tr>
            </thead>
            <tbody>
              {documents.map((doc) => (
                <tr key={doc.id}>
                  <td className="border px-2 py-1">{doc.title}</td>
                  <td className="border px-2 py-1">
                    {new Date(doc.uploaded_at).toLocaleString()}
                  </td>
                  <td className="border px-2 py-1 text-center">
                    <a
                      href={doc.file}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 underline"
                    >
                      View
                    </a>
                  </td>
                  <td className="border px-2 py-1 text-center">
                    <button
                      onClick={() => handleDelete(doc.id)}
                      className="bg-red-500 text-white px-2 py-1 text-xs rounded hover:bg-red-600"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {message && <div className="mt-4 text-blue-700">{message}</div>}
    </div>
  );
};

export default DocumentPage;
