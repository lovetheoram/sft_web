import React, { useEffect, useState } from "react";
import societyService from "../../services/societyService";
import useDataFetcher from "../../hooks/useDataFetcher";
import useToast from "../../hooks/useToast";
import LoadingSpinner from "../common/LoadingSpinner";

const fetchDocuments = (params) => societyService.getDocuments(params);

const DocumentPage = () => {
  const { toast } = useToast();
  const [file, setFile] = useState(null);
  const [docTitle, setDocTitle] = useState("");
  const [uploading, setUploading] = useState(false);

  const { data: documents, loading, error, hasMore, total, fetched, fetchData, loadMore } =
    useDataFetcher(fetchDocuments, { limit: 10, autoFetch: false });

  const handleUpload = async () => {
    if (!file || !docTitle.trim()) {
      toast.warning("Please provide a title and select a file.");
      return;
    }
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("title", docTitle.trim());
      formData.append("file", file);
      await societyService.uploadDocument(formData);
      toast.success("Document uploaded.");
      setDocTitle("");
      setFile(null);
      fetchData();
    } catch {
      toast.error("Upload failed. Admins only.");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this document?")) return;
    try {
      await societyService.deleteDocument(id);
      toast.success("Deleted.");
      fetchData();
    } catch {
      toast.error("Delete failed.");
    }
  };

  const inputCls = "w-full bg-white border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100 transition";

  return (
    <div className="space-y-5 max-w-4xl mx-auto">

      {/* Upload Section */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
        <h2 className="text-sm font-bold text-slate-900">📤 Upload Society Document</h2>
        <input
          type="text"
          placeholder="Document title (e.g. Society Bylaws 2025)"
          className={inputCls}
          value={docTitle}
          onChange={(e) => setDocTitle(e.target.value)}
        />
        <input
          type="file"
          onChange={(e) => setFile(e.target.files[0])}
          className="w-full text-sm text-slate-700 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-sky-50 file:text-sky-700 hover:file:bg-sky-100"
        />
        <button
          onClick={handleUpload}
          disabled={uploading || !docTitle.trim() || !file}
          className="bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white font-semibold text-sm px-5 py-2.5 rounded-lg shadow-sm transition"
        >
          {uploading ? "Uploading..." : "Upload Document"}
        </button>
      </div>

      {/* List Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-slate-900">
          Society Documents
          {fetched && <span className="ml-2 text-xs text-slate-400 font-normal">{documents.length}/{total}</span>}
        </h3>
        {!fetched ? (
          <button onClick={() => fetchData()}
            className="bg-sky-600 hover:bg-sky-700 text-white font-semibold text-xs px-4 py-2 rounded-lg shadow-sm transition">
            📥 Load Documents
          </button>
        ) : (
          <button onClick={() => fetchData()}
            className="text-xs font-semibold text-slate-600 hover:text-sky-700 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg transition">
            🔄 Refresh
          </button>
        )}
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm px-4 py-3 rounded-xl">❌ {error}</div>
      )}

      {loading && (
        <div className="py-10 flex justify-center"><LoadingSpinner size="lg" label="Loading documents..." /></div>
      )}

      {/* Lazy state */}
      {!fetched && !loading && (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
          <div className="text-4xl">📄</div>
          <p className="text-slate-600 text-sm font-semibold">Documents not loaded yet</p>
          <p className="text-slate-400 text-xs">Click "Load Documents" to fetch the document archive</p>
        </div>
      )}

      {/* Empty state */}
      {fetched && !loading && documents.length === 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <div className="text-3xl mb-2">📭</div>
          <p className="text-slate-500 text-sm">No documents uploaded yet.</p>
        </div>
      )}

      {/* Document List */}
      {fetched && !loading && documents.length > 0 && (
        <div className="space-y-3">
          {documents.map((doc) => (
            <div key={doc.id} className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-900">📄 {doc.title}</p>
                <p className="text-[10px] text-slate-400 mt-0.5 font-mono">
                  {new Date(doc.uploaded_at || doc.created_at).toLocaleString()}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {doc.file && (
                  <a href={doc.file} target="_blank" rel="noopener noreferrer"
                    className="text-xs font-semibold text-sky-700 bg-sky-50 border border-sky-200 px-3 py-1.5 rounded-lg hover:bg-sky-100 transition">
                    📥 Download
                  </a>
                )}
                <button onClick={() => handleDelete(doc.id)}
                  className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 px-3 py-1.5 rounded-lg hover:bg-rose-100 transition">
                  🗑️ Delete
                </button>
              </div>
            </div>
          ))}

          {hasMore && (
            <button onClick={loadMore} disabled={loading}
              className="w-full py-3 text-sm font-semibold text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-xl transition disabled:opacity-50">
              {loading ? "Loading..." : `⬇ Load More (${total - documents.length} remaining)`}
            </button>
          )}
          {!hasMore && documents.length > 0 && (
            <p className="text-center text-xs text-slate-400 py-2">All {total} documents loaded</p>
          )}
        </div>
      )}
    </div>
  );
};

export default DocumentPage;
