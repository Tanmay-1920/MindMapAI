
import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";

import {
  BrainCircuit,
  GraduationCap,
  Sparkles,
  Copy,
  Check,
  LoaderCircle,
  BookOpen,
  X
} from "lucide-react";

import "katex/dist/katex.min.css";
import "./StudyPanel.css";


function StudyPanel({
  selectedNode,
  documentPages,
  documentId,
  onClear
}) {

  const [mode, setMode] = useState("understand");
  const [marks, setMarks] = useState(5);

  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const cacheKey =
    mode === "understand"
      ? "understand"
      : `exam-${marks}`;

  const result = answers[cacheKey];


  async function generateAnswer() {

    if (loading || result) return;

    setLoading(true);
    setError("");
    setCopied(false);

    try {

      const response = await fetch(
        "http://127.0.0.1:8000/study-concept",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json"
          },

          body: JSON.stringify({
            topic: selectedNode.label,
            mode: mode,
            marks: mode === "understand" ? 5 : marks,
            pages: documentPages,
            document_id: documentId,
            source_pages: selectedNode.page_numbers || []
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Unable to generate answer."
        );
      }

      setAnswers(previous => ({
        ...previous,
        [cacheKey]: data.study
      }));

    } catch (err) {

      setError(err.message);

    } finally {

      setLoading(false);

    }
  }


  async function copyAnswer() {

    if (!result) return;

    try {

      await navigator.clipboard.writeText(
        result.answer
      );

      setCopied(true);

    } catch {

      setError("Unable to copy the answer.");

    }
  }


  return (

    <div className="study-panel">

      <div className="study-header">

        <div>

          <div className="study-eyebrow">
            <Sparkles size={14} />
            AI STUDY INTELLIGENCE
          </div>

          <h2>{selectedNode.label}</h2>

          <p>{selectedNode.explanation}</p>

        </div>

        <button
          className="study-close"
          onClick={onClear}
          title="Clear selection"
        >
          <X size={20} />
        </button>

      </div>


      {/* STUDY MODES */}

      <div className="study-tabs">

        <button
          disabled={loading}
          className={mode === "understand" ? "active" : ""}
          onClick={() => {
            setMode("understand");
            setError("");
            setCopied(false);
          }}
        >
          <BrainCircuit size={18} />
          Understand
        </button>

        <button
          disabled={loading}
          className={mode === "exam" ? "active" : ""}
          onClick={() => {
            setMode("exam");
            setError("");
            setCopied(false);
          }}
        >
          <GraduationCap size={18} />
          Exam Answer
        </button>

      </div>


      {/* MARKS SELECTOR */}

      {mode === "exam" && (

        <div className="marks-section">

          <span>ANSWER LENGTH</span>

          <div className="marks-options">

            {[2, 5, 10].map(value => (

              <button
                key={value}
                disabled={loading}
                className={marks === value ? "active" : ""}
                onClick={() => {
                  setMarks(value);
                  setError("");
                  setCopied(false);
                }}
              >
                {value} Marks
              </button>

            ))}

          </div>

        </div>

      )}


      {/* ANSWER CONTENT */}

      {loading ? (

        <div className="study-loading">

          <LoaderCircle
            size={32}
            className="study-spinner"
          />

          <h3>Preparing your answer...</h3>

          <p>
            Gemini is analyzing your lecture material.
          </p>

        </div>

      ) : result ? (

        <div className="study-result">

          <div className="study-result-heading">

            <span>
              {mode === "understand"
                ? "DETAILED EXPLANATION"
                : `${marks}-MARK EXAM ANSWER`}
            </span>

            <button
              className="study-copy"
              onClick={copyAnswer}
            >
              {copied
                ? <Check size={15} />
                : <Copy size={15} />}

              {copied ? "Copied" : "Copy answer"}
            </button>

          </div>


          <div className="study-markdown">

            <ReactMarkdown
              remarkPlugins={[remarkGfm, remarkMath]}
              rehypePlugins={[rehypeKatex]}
            >
              {result.answer.replace(/\\n/g, "\n")}
            </ReactMarkdown>

          </div>


          {result.key_points?.length > 0 && (

            <div className="study-key-points">

              <h3>
                <Sparkles size={17} />
                Key revision points
              </h3>

              <ul>

                {result.key_points.map((point, index) => (
                  <li key={index}>{point}</li>
                ))}

              </ul>

            </div>

          )}

        </div>

      ) : (

        <div className="study-generate-area">

          <div className="study-feature-icon">

            {mode === "understand"
              ? <BrainCircuit size={32} />
              : <GraduationCap size={32} />}

          </div>

          <h3>
            {mode === "understand"
              ? "Understand this concept"
              : `Prepare a ${marks}-mark answer`}
          </h3>

          <p>

            {mode === "understand"
              ? "Get a detailed explanation with simple examples and important technical details."
              : "Generate a structured examination answer based on your lecture material."}

          </p>

          <button
            className="study-generate-button"
            onClick={generateAnswer}
            disabled={!documentPages?.length}
          >
            <Sparkles size={17} />

            {mode === "understand"
              ? "Generate explanation"
              : "Generate exam answer"}

          </button>

          {!documentPages?.length && (
            <p>Upload a PDF to enable AI study answers.</p>
          )}

        </div>

      )}


      {error && (

        <div className="study-error">

          {error}

        </div>

      )}


      {/* SOURCE REFERENCES */}

      <div className="study-sources">

        <h4>
          <BookOpen size={16} />
          Source pages
        </h4>

        <div className="study-page-list">

          {(result?.page_numbers ||
            selectedNode.page_numbers ||
            []).map(page => (

            <span key={page}>Page {page}</span>

          ))}

        </div>

        <small>
          AI-generated study material.
          Verify important details against your lecture.
        </small>

      </div>

    </div>

  );

}

export default StudyPanel;
