import MindMap from "./components/MindMap";
import { useState, useRef } from "react";
import { motion } from "framer-motion";
import DocumentLibrary from "./components/DocumentLibrary";
import TutorChat from "./components/TutorChat";
import {
  BrainCircuit,
  LayoutDashboard,
  Network,
  MessageSquare,
  Layers,
  ClipboardCheck,
  Settings,
  Search,
  Bell,
  Plus,
  Upload,
  FileText,
  Clock,
  ArrowUpRight,
  Sparkles,
  BookOpen,
  GraduationCap,
  ChevronRight,
  X,
  CheckCircle2,
  Command,
  Menu,
} from "lucide-react";

import "./App.css";

const tools = [
  {
    title: "AI Mind Maps",
    description: "Turn complex topics into interactive visual maps.",
    icon: Network,
    color: "purple",
    tag: "Visual learning",
  },
  {
    title: "AI Study Tutor",
    description: "Ask questions and understand difficult concepts.",
    icon: MessageSquare,
    color: "blue",
    tag: "Learn smarter",
  },
  {
    title: "Smart Flashcards",
    description: "Generate revision cards from your study material.",
    icon: Layers,
    color: "green",
    tag: "Quick revision",
  },
  {
    title: "AI Quizzes",
    description: "Test your knowledge with generated questions.",
    icon: ClipboardCheck,
    color: "orange",
    tag: "Test yourself",
  },
];

const initialDocuments = [
  {
    name: "Computer Organization & Architecture",
    type: "PDF DOCUMENT",
    date: "Recently opened",
    icon: "COA",
    color: "purple",
  },
  {
    name: "Operating Systems",
    type: "PDF DOCUMENT",
    date: "2 days ago",
    icon: "OS",
    color: "blue",
  },
  {
    name: "Data Structures and Algorithms",
    type: "PDF DOCUMENT",
    date: "3 days ago",
    icon: "DSA",
    color: "green",
  },
];

function App() {
  const [activePage, setActivePage] = useState("Overview");
  const [documents, setDocuments] = useState(initialDocuments);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadMessage, setUploadMessage] = useState("");
  const [search, setSearch] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [mindMapResult, setMindMapResult] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const fileInput = useRef(null);
  const [documentPages, setDocumentPages] = useState([]);
  const [activeDocumentId, setActiveDocumentId] = useState(null);
  const navigation = [
    { name: "Overview", icon: LayoutDashboard },
    { name: "My Documents", icon: FileText },
    { name: "Mind Maps", icon: Network },
    { name: "AI Study Tutor", icon: MessageSquare },
    { name: "Flashcards", icon: Layers },
    { name: "Quizzes", icon: ClipboardCheck },
  ];

async function handleFile(event) {
  const file = event.target.files?.[0];

  if (!file) return;

  if (file.type !== "application/pdf") {
    setUploadMessage("Please select a PDF file.");
    return;
  }

  if (file.size > 20 * 1024 * 1024) {
    setUploadMessage("PDF must be smaller than 20 MB.");
    return;
  }

  setSelectedFile(file);
  setMindMapResult(null);
  setDocumentPages([]);
  setIsGenerating(false);
  setUploadMessage("Uploading your PDF...");

  try {
    // STEP 1: Upload PDF

    const formData = new FormData();
    formData.append("file", file);

    const response = await fetch(
      "http://127.0.0.1:8000/upload-pdf",
      {
        method: "POST",
        body: formData
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result.detail || "PDF processing failed."
      );
    }
    setActiveDocumentId(result.document_id);
    setDocumentPages(result.pages);
    // STEP 2: Save document information

    setDocuments((previous) => [
      {
        name: result.filename,
        type: "PDF DOCUMENT",
        date: "Just now",
        icon: "PDF",
        color: "purple",
        pages: result.total_pages,
        words: result.total_words
      },
      ...previous.filter(
        (document) => document.name !== result.filename
      )
    ]);

    // STEP 3: Start Gemini processing

    setIsGenerating(true);

    setUploadMessage(
      `PDF extracted successfully! ${result.total_pages} pages and ${result.total_words.toLocaleString()} words. Gemini is analyzing...`
    );

    const aiResponse = await fetch(
      "http://127.0.0.1:8000/generate-mindmap",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
        pages: result.pages,
        document_id: result.document_id
})
      }
    );

    const aiResult = await aiResponse.json();

    if (!aiResponse.ok) {
      throw new Error(
        aiResult.detail || "Mind map generation failed."
      );
    }

    // STEP 4: Store generated mind map

    setMindMapResult(aiResult.mindmap);

    setUploadMessage(
      `Mind map generated successfully! ${aiResult.mindmap.concepts.length} main concepts identified.`
    );

  } catch (error) {

    setUploadMessage(
      "Processing failed: " + error.message
    );

  } finally {

    setIsGenerating(false);

    if (event.target) {
      event.target.value = "";
    }
  }
}

  function openSavedDocument(document) {

    setActiveDocumentId(document.id);

    setDocumentPages(document.pages || []);

    setMindMapResult(document.mindmap);

    setSelectedFile(null);

    setUploadMessage(
      `Opened saved document: ${document.filename}`
    );

    setActivePage("Mind Maps");
  }

  function navigate(page) {
    setActivePage(page);
    setSidebarOpen(false);
  }

  const filteredDocuments = documents.filter((document) =>
    document.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="app-shell">

      {/* SIDEBAR */}

      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>

        <div className="brand">
          <div className="brand-icon">
            <BrainCircuit size={25} />
          </div>

          <div>
            <h2>MindMap<span>AI</span></h2>
            <p>THINK. CONNECT. LEARN.</p>
          </div>

          <button
            className="mobile-close"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={19} />
          </button>
        </div>

        <div className="workspace-label">WORKSPACE</div>

        <nav className="navigation">
          {navigation.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.name}
                className={`nav-item ${
                  activePage === item.name ? "active" : ""
                }`}
                onClick={() => navigate(item.name)}
              >
                <Icon size={19} />
                <span>{item.name}</span>

                {item.name === "Mind Maps" && (
                  <span className="nav-count">NEW</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="upgrade-card">
            <Sparkles size={21} />

            <h4>Your learning space</h4>

            <p>
              Upload your first document and start exploring
              your knowledge visually.
            </p>

            <button onClick={() => fileInput.current?.click()}>
              Get started <ArrowUpRight size={15} />
            </button>
          </div>

          <button
            className="nav-item settings-button"
            onClick={() => navigate("Settings")}
          >
            <Settings size={19} />
            <span>Settings</span>
          </button>

          <div className="profile">
            <div className="avatar">T</div>

            <div className="profile-info">
              <strong>My Workspace</strong>
              <span>Personal account</span>
            </div>

            <ChevronRight size={17} />
          </div>
        </div>
      </aside>

      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* MAIN CONTENT */}

      <main className="main-content">

        {/* TOPBAR */}

        <header className="topbar">

          <button
            className="mobile-menu"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu size={21} />
          </button>

          <div className="breadcrumb">
            Workspace <ChevronRight size={15} />{" "}
            <strong>{activePage}</strong>
          </div>

          <div className="topbar-right">

            <div className="search-box">
              <Search size={17} />

              <input
                type="text"
                placeholder="Search documents..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />

              <span className="shortcut">
                <Command size={11} /> K
              </span>
            </div>

            <button
              className="notification-button"
              aria-label="Notifications"
              title="Notifications"
            >
              <Bell size={19} />
              <span className="notification-dot" />
            </button>

            <div className="top-avatar">T</div>

          </div>
        </header>

        {/* PAGE */}

        <div className="page-content">

          {activePage === "Overview" ? (

            <>

              {/* WELCOME */}

              <motion.section
                className="welcome-section"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45 }}
              >
                <div>
                  <div className="welcome-tag">
                    <Sparkles size={14} />
                    YOUR PERSONAL AI LEARNING SPACE
                  </div>

                  <h1>
                    Learn smarter.
                    <br />
                    <span>Think visually.</span>
                  </h1>

                  <p>
                    Turn your study material into connected knowledge,
                    interactive mind maps and personalized revision.
                  </p>
                </div>

                <div className="welcome-art">
                  <div className="orbit orbit-one" />
                  <div className="orbit orbit-two" />

                  <div className="brain-glow">
                    <BrainCircuit size={76} strokeWidth={1.2} />
                  </div>

                  <div className="floating-node node-one">
                    <Network size={17} />
                  </div>

                  <div className="floating-node node-two">
                    <BookOpen size={17} />
                  </div>

                  <div className="floating-node node-three">
                    <Sparkles size={17} />
                  </div>
                </div>
              </motion.section>

              {/* UPLOAD SECTION */}

              <motion.section
                className="upload-section"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
              >
                <div className="section-heading">
                  <div>
                    <h2>Start with your study material</h2>
                    <p>
                      Upload a lecture or textbook and let AI
                      organize your knowledge.
                    </p>
                  </div>

                  <span className="supported-format">
                    PDF SUPPORTED
                  </span>
                </div>

                <div
                  className="upload-area"
                  onClick={() => fileInput.current?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();

                    const file = e.dataTransfer.files?.[0];

                    if (file) {
                      handleFile({
                        target: { files: [file] },
                      });
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      fileInput.current?.click();
                    }
                  }}
                >
                  <input
                    ref={fileInput}
                    type="file"
                    accept=".pdf,application/pdf"
                    hidden
                    onChange={handleFile}
                  />

                  <div className="upload-icon">
                    <Upload size={26} />
                  </div>

                  <h3>
                    {selectedFile
                      ? selectedFile.name
                      : "Drop your PDF here"}
                  </h3>

                  <p>
                    Drag and drop your file, or{" "}
                    <span>browse files</span>
                  </p>

                  <small>PDF documents · Maximum 20 MB</small>

                  <button
                    className="upload-button"
                    onClick={(e) => {
                      e.stopPropagation();
                      fileInput.current?.click();
                    }}
                  >
                    <Plus size={17} />
                    Upload document
                  </button>
                </div>

                {uploadMessage && (
                  <div className="upload-message">
                    <CheckCircle2 size={16} />
                    {uploadMessage}
                  </div>
                )}
              </motion.section>

              {/* LEARNING TOOLS */}

              <section className="tools-section">

                <div className="section-heading">
                  <div>
                    <h2>Your learning tools</h2>
                    <p>
                      Everything you need to understand and remember.
                    </p>
                  </div>

                  <span className="explore-label">
                    EXPLORE TOOLS <ArrowUpRight size={14} />
                  </span>
                </div>

                <div className="tools-grid">

                  {tools.map((tool, index) => {
                    const Icon = tool.icon;

                    return (
                      <motion.button
                        key={tool.title}
                        className="tool-card"
                        onClick={() => navigate(
                          tool.title === "AI Mind Maps"
                            ? "Mind Maps"
                            : tool.title === "AI Study Tutor"
                              ? "AI Study Tutor"
                              : tool.title === "Smart Flashcards"
                                ? "Flashcards"
                                : "Quizzes"
                        )}
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.15 + index * 0.07 }}
                        whileHover={{ y: -4 }}
                      >
                        <div className={`tool-icon ${tool.color}`}>
                          <Icon size={23} />
                        </div>

                        <span className="tool-tag">{tool.tag}</span>

                        <h3>{tool.title}</h3>

                        <p>{tool.description}</p>

                        <div className="tool-arrow">
                          Explore <ArrowUpRight size={16} />
                        </div>
                      </motion.button>
                    );
                  })}

                </div>
              </section>

              {/* RECENT DOCUMENTS */}

              <section className="documents-section">

                <div className="section-heading">
                  <div>
                    <h2>Recent study materials</h2>
                    <p>
                      Pick up where you left off.
                    </p>
                  </div>

                  <button
                    className="view-all"
                    onClick={() => navigate("My Documents")}
                  >
                    View all <ChevronRight size={16} />
                  </button>
                </div>

                <div className="documents-list">

                  {filteredDocuments.map((document, index) => (

                    <motion.div
                      className="document-row"
                      key={`${document.name}-${index}`}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                    >
                      <div className={`document-icon ${document.color}`}>
                        <FileText size={21} />
                      </div>

                      <div className="document-details">
                        <strong>{document.name}</strong>
                        <span>
                          {document.type} · {document.date}
                        </span>
                      </div>

                      <span className="document-status">
                        <CheckCircle2 size={14} />
                        Added
                      </span>

                      <button
                        className="document-arrow"
                        onClick={() => navigate("My Documents")}
                        aria-label="Open document"
                      >
                        <ChevronRight size={19} />
                      </button>
                    </motion.div>

                  ))}

                  {filteredDocuments.length === 0 && (
                    <div className="empty-search">
                      No documents match your search.
                    </div>
                  )}

                </div>
              </section>

              {/* FOOTER */}

              <footer className="footer">
                <span>MindMap AI © 2026</span>
                <span>
                  Built to make learning more connected.
                  <Sparkles size={13} />
                </span>
              </footer>

            </>

          ) : activePage === "My Documents" ? (

            <DocumentLibrary
              onOpenDocument={openSavedDocument}
            />

          ) : activePage === "Mind Maps" ? (

            <MindMap
              mindMapResult={mindMapResult}
              documentPages={documentPages}
              documentId={activeDocumentId}
            />
          ) : activePage === "AI Study Tutor" ? (

            <TutorChat />

          ) : (

            <motion.section
              className="placeholder-page"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="placeholder-icon">
                <BrainCircuit size={35} />
              </div>

              <h1>{activePage}</h1>

              <p>
                This workspace is being built.
                Your learning experience will appear here soon.
              </p>

              <button
                className="upload-button"
                onClick={() => navigate("Overview")}
              >
                Return to dashboard
              </button>
            </motion.section>

          )}

        </div>
      </main>
    </div>
  );
}

export default App;
