
import { useEffect, useState } from "react";

import {
  FileText,
  Search,
  Trash2,
  Network,
  Clock,
  RefreshCw,
  FolderOpen,
  AlertCircle
} from "lucide-react";

import "./DocumentLibrary.css";


const API = "http://127.0.0.1:8000";


function DocumentLibrary({ onOpenDocument }) {

  const [documents, setDocuments] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [openingId, setOpeningId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);


  // Load saved documents

  async function loadDocuments() {

    setLoading(true);
    setError("");

    try {

      const response = await fetch(`${API}/documents`);

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Unable to load documents."
        );
      }

      setDocuments(data.documents || []);

    } catch (err) {

      setError(err.message);

    } finally {

      setLoading(false);

    }
  }


  useEffect(() => {
    loadDocuments();
  }, []);


  // Open saved document

  async function openDocument(documentId) {

    setOpeningId(documentId);
    setError("");

    try {

      const response = await fetch(
        `${API}/documents/${documentId}`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Unable to open document."
        );
      }

      const document = data.document;

      if (!document.mindmap) {
        throw new Error(
          "This document does not have a generated mind map yet."
        );
      }

      onOpenDocument(document);

    } catch (err) {

      setError(err.message);

    } finally {

      setOpeningId(null);

    }
  }


  // Delete saved document

  async function deleteDocument(documentId, filename) {

    const confirmed = window.confirm(
      `Are you sure you want to delete "${filename}"? This will also delete its saved mind map and study answers.`
    );

    if (!confirmed) return;

    setDeletingId(documentId);
    setError("");

    try {

      const response = await fetch(
        `${API}/documents/${documentId}`,
        {
          method: "DELETE"
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Unable to delete document."
        );
      }

      setDocuments(previous =>
        previous.filter(doc => doc.id !== documentId)
      );

    } catch (err) {

      setError(err.message);

    } finally {

      setDeletingId(null);

    }
  }


  // Search filtering

  const filteredDocuments = documents.filter(doc =>
    doc.filename.toLowerCase().includes(
      search.toLowerCase()
    )
  );


  function formatDate(value) {

    if (!value) return "Recently uploaded";

    return new Date(value).toLocaleDateString(
      "en-IN",
      {
        day: "numeric",
        month: "short",
        year: "numeric"
      }
    );
  }


  return (

    <div className="document-library">

      <div className="library-header">

        <div>

          <span className="library-eyebrow">
            YOUR PERSONAL LIBRARY
          </span>

          <h1>My Documents</h1>

          <p>
            Manage your uploaded lectures and saved AI knowledge maps.
          </p>

        </div>

        <button
          className="library-refresh"
          onClick={loadDocuments}
          disabled={loading}
        >
          <RefreshCw size={16} />
          Refresh
        </button>

      </div>


      {/* SEARCH */}

      <div className="library-toolbar">

        <div className="library-search">

          <Search size={18} />

          <input
            type="text"
            placeholder="Search your documents..."
            value={search}
            onChange={event => setSearch(event.target.value)}
          />

        </div>

        <div className="library-count">
          {documents.length} documents
        </div>

      </div>


      {/* ERROR */}

      {error && (

        <div className="library-error">

          <AlertCircle size={17} />

          {error}

        </div>

      )}


      {/* LOADING */}

      {loading ? (

        <div className="library-empty">

          <RefreshCw size={28} className="library-spinner" />

          <h3>Loading your documents...</h3>

        </div>

      ) : filteredDocuments.length === 0 ? (

        <div className="library-empty">

          <FolderOpen size={42} />

          <h3>
            {search
              ? "No matching documents"
              : "Your library is empty"}
          </h3>

          <p>
            {search
              ? "Try another search term."
              : "Upload your first lecture PDF to start building your knowledge library."}
          </p>

        </div>

      ) : (

        <div className="document-grid">

          {filteredDocuments.map(doc => (

            <div
              className="document-card"
              key={doc.id}
            >

              <div className="document-card-top">

                <div className="document-icon">
                  <FileText size={25} />
                </div>

                <button
                  className="document-delete"
                  title="Delete document"
                  disabled={deletingId === doc.id}
                  onClick={() =>
                    deleteDocument(doc.id, doc.filename)
                  }
                >
                  {deletingId === doc.id
                    ? "..."
                    : <Trash2 size={17} />}
                </button>

              </div>


              <h3 title={doc.filename}>
                {doc.filename}
              </h3>


              <div className="document-metadata">

                <span>
                  <FileText size={13} />
                  {doc.total_pages} pages
                </span>

                <span>
                  <Clock size={13} />
                  {formatDate(doc.created_at)}
                </span>

              </div>


              <div className="document-status">

                <span
                  className={
                    doc.has_mindmap
                      ? "status-ready"
                      : "status-pending"
                  }
                />

                {doc.has_mindmap
                  ? "Mind map ready"
                  : "Mind map not generated"}

              </div>


              <div className="document-actions">

                {doc.has_mindmap ? (

                  <button
                    className="open-mindmap-button"
                    disabled={openingId === doc.id}
                    onClick={() => openDocument(doc.id)}
                  >
                    <Network size={15} />

                    {openingId === doc.id
                      ? "Opening..."
                      : "Open mind map"}
                  </button>

                ) : (

                  <button
                    className="open-mindmap-button"
                    disabled
                  >
                    Mind map unavailable
                  </button>

                )}

              </div>

            </div>

          ))}

        </div>

      )}

    </div>

  );

}

export default DocumentLibrary;
