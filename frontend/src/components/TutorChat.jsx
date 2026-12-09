
import { useEffect, useRef, useState } from "react";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import {
  BrainCircuit,
  Send,
  BookOpen,
  Sparkles,
  User,
  Bot,
  Trash2,
  LoaderCircle,
  FileText,
  MessageCircle,
  AlertCircle
} from "lucide-react";

import "./TutorChat.css";


const API = "http://127.0.0.1:8000";


const suggestions = [
  "Explain the most important concepts in this lecture.",
  "What is the difference between a latch and a flip-flop?",
  "Explain setup time and hold time with an example.",
  "Give me important topics for my examination."
];


function TutorChat() {

  const [documents, setDocuments] = useState([]);
  const [selectedDocument, setSelectedDocument] = useState("");

  const [messages, setMessages] = useState([]);

  const [question, setQuestion] = useState("");

  const [loadingDocuments, setLoadingDocuments] = useState(true);
  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");

  const messagesEndRef = useRef(null);


  // ==========================================
  // LOAD DOCUMENT LIBRARY
  // ==========================================

  useEffect(() => {

    async function loadDocuments() {

      try {

        const response = await fetch(
          `${API}/documents`
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.detail || "Unable to load documents."
          );
        }

        const savedDocuments = data.documents || [];

        setDocuments(savedDocuments);

        const readyDocument = savedDocuments.find(
          doc => doc.has_mindmap
        );

        if (readyDocument) {
          setSelectedDocument(readyDocument.id);
        }

      } catch (err) {

        setError(err.message);

      } finally {

        setLoadingDocuments(false);

      }
    }

    loadDocuments();

  }, []);


  // ==========================================
  // AUTO SCROLL
  // ==========================================

  useEffect(() => {

    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth"
    });

  }, [messages, loading]);


  // ==========================================
  // SELECT DOCUMENT
  // ==========================================

  function handleDocumentChange(event) {

    setSelectedDocument(event.target.value);

    setMessages([]);

    setError("");

  }


  // ==========================================
  // SEND QUESTION TO AI
  // ==========================================

  async function sendMessage(customQuestion) {

    const text = (
      customQuestion ?? question
    ).trim();

    if (!text || loading || !selectedDocument) {
      return;
    }

    const selectedDoc = documents.find(
      doc => doc.id === selectedDocument
    );

    const previousMessages = messages;

    setMessages(previous => [
      ...previous,
      {
        role: "user",
        content: text
      }
    ]);

    setQuestion("");
    setLoading(true);
    setError("");


    try {

      const response = await fetch(
        `${API}/study-chat`,
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json"
          },

          body: JSON.stringify({

            document_id: selectedDocument,

            question: text,

            selected_topic: null,

            history: previousMessages
              .slice(-8)
              .map(message => ({
                role: message.role,
                content: message.content
              }))

          })
        }
      );


      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "AI tutor could not answer."
        );
      }


      setMessages(previous => [

        ...previous,

        {
          role: "assistant",
          content: data.answer,
          key_points: data.key_points || [],
          page_numbers: data.page_numbers || [],
          confidence_note: data.confidence_note || ""
        }

      ]);

    } catch (err) {

      setMessages(previous => previous.filter(
        (message, index) =>
          !(index === previous.length - 1 &&
            message.role === "user" &&
            message.content === text)
      ));

      setQuestion(text);

      setError(err.message);

    } finally {

      setLoading(false);

    }

  }


  // ==========================================
  // CLEAR CONVERSATION
  // ==========================================

  function clearConversation() {

    if (loading) return;

    setMessages([]);
    setQuestion("");
    setError("");

  }


  // ==========================================
  // ENTER TO SEND
  // ==========================================

  function handleKeyDown(event) {

    if (
      event.key === "Enter" &&
      !event.shiftKey
    ) {

      event.preventDefault();

      sendMessage();

    }

  }


  const selectedDoc = documents.find(
    doc => doc.id === selectedDocument
  );


  return (

    <div className="tutor-page">


      {/* HEADER */}

      <div className="tutor-header">

        <div className="tutor-title">

          <div className="tutor-logo">
            <BrainCircuit size={25} />
          </div>

          <div>

            <span className="tutor-eyebrow">
              YOUR PERSONAL AI LEARNING COMPANION
            </span>

            <h1>AI Study Tutor</h1>

            <p>
              Ask questions. Understand concepts.
              Learn at your own pace.
            </p>

          </div>

        </div>


        <button
          className="tutor-clear-button"
          onClick={clearConversation}
          disabled={loading || messages.length === 0}
        >
          <Trash2 size={15} />
          Clear chat
        </button>

      </div>


      {/* DOCUMENT SELECTOR */}

      <div className="tutor-document-bar">

        <div className="tutor-document-label">

          <BookOpen size={19} />

          <div>
            <strong>Study material</strong>
            <span>Select the lecture you want to discuss.</span>
          </div>

        </div>


        <select
          value={selectedDocument}
          onChange={handleDocumentChange}
          disabled={loadingDocuments || loading}
        >

          <option value="">
            {loadingDocuments
              ? "Loading documents..."
              : "Select a document"}
          </option>

          {documents.map(doc => (

            <option
              key={doc.id}
              value={doc.id}
            >
              {doc.filename}
            </option>

          ))}

        </select>

      </div>


      {/* CHAT AREA */}

      <div className="tutor-chat-container">


        {!selectedDocument ? (

          <div className="tutor-empty">

            <div className="tutor-empty-icon">
              <FileText size={35} />
            </div>

            <h2>
              Select your study material
            </h2>

            <p>
              Choose an uploaded PDF above to start
              asking questions about your lecture.
            </p>

          </div>

        ) : messages.length === 0 ? (

          <div className="tutor-welcome">

            <div className="tutor-welcome-icon">
              <Sparkles size={30} />
            </div>

            <span className="tutor-eyebrow">
              READY TO HELP YOU LEARN
            </span>

            <h2>
              What would you like to understand today?
            </h2>

            <p>
              {selectedDoc?.filename}
            </p>


            <div className="tutor-suggestions">

              {suggestions.map((suggestion, index) => (

                <button
                  key={index}
                  onClick={() => sendMessage(suggestion)}
                  disabled={loading}
                >
                  <MessageCircle size={15} />

                  {suggestion}

                </button>

              ))}

            </div>

          </div>

        ) : (

          <div className="tutor-messages">

            {messages.map((message, index) => (

              <div
                key={index}
                className={`tutor-message ${message.role}`}
              >

                <div className="tutor-avatar">

                  {message.role === "user"
                    ? <User size={18} />
                    : <Bot size={19} />}

                </div>


                <div className="tutor-message-content">

                  <span className="tutor-message-label">

                    {message.role === "user"
                      ? "YOU"
                      : "MINDMAP AI TUTOR"}

                  </span>


                  <div className="tutor-markdown">

                    <ReactMarkdown
                      remarkPlugins={[remarkGfm]}
                    >
                      {message.content}
                    </ReactMarkdown>

                  </div>


                  {message.role === "assistant" && (

                    <>

                      {message.key_points?.length > 0 && (

                        <div className="tutor-key-points">

                          <strong>
                            <Sparkles size={14} />
                            Key points
                          </strong>

                          <ul>

                            {message.key_points.map(
                              (point, pointIndex) => (

                                <li key={pointIndex}>
                                  {point}
                                </li>

                              )
                            )}

                          </ul>

                        </div>

                      )}


                      {message.page_numbers?.length > 0 && (

                        <div className="tutor-references">

                          <FileText size={14} />

                          <span>Source pages:</span>

                          {message.page_numbers.map(page => (

                            <span
                              className="tutor-page-tag"
                              key={page}
                            >
                              {page}
                            </span>

                          ))}

                        </div>

                      )}


                      {message.confidence_note && (

                        <p className="tutor-confidence">
                          {message.confidence_note}
                        </p>

                      )}

                    </>

                  )}

                </div>

              </div>

            ))}


            {loading && (

              <div className="tutor-message assistant">

                <div className="tutor-avatar">
                  <Bot size={19} />
                </div>

                <div className="tutor-message-content">

                  <span className="tutor-message-label">
                    MINDMAP AI TUTOR
                  </span>

                  <div className="tutor-thinking">

                    <LoaderCircle size={17} />

                    Analyzing your lecture...

                  </div>

                </div>

              </div>

            )}

            <div ref={messagesEndRef}/>

          </div>

        )}


      </div>


      {/* ERROR */}

      {error && (

        <div className="tutor-error">

          <AlertCircle size={16} />

          {error}

        </div>

      )}


      {/* MESSAGE INPUT */}

      <div className="tutor-input-area">

        <div className="tutor-input-wrapper">

          <textarea
            value={question}
            onChange={event => setQuestion(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              selectedDocument
                ? "Ask anything about your lecture..."
                : "Select a document to start..."
            }
            disabled={!selectedDocument || loading}
            rows={2}
          />


          <button
            className="tutor-send-button"
            onClick={() => sendMessage()}
            disabled={
              !question.trim() ||
              loading ||
              !selectedDocument
            }
            title="Send message"
          >

            {loading
              ? <LoaderCircle size={19} className="tutor-send-spinner"/>
              : <Send size={19} />}

          </button>

        </div>

        <p>
          AI answers are based primarily on your selected lecture.
          Verify important information against the original material.
        </p>

      </div>


    </div>

  );

}

export default TutorChat;
