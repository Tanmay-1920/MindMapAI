# MindMap AI 🧠
### Think. Connect. Learn.

MindMap AI is an AI-powered learning platform that transforms lecture PDFs into interactive mind maps, structured examination answers and personalized study assistance.

Instead of simply summarizing documents, MindMap AI helps students understand complex topics visually and prepare for university examinations.

## ✨ Features

### 🧠 AI Mind Map Generation
- Upload lecture PDFs and extract their text.
- Generate hierarchical mind maps using Gemini AI.
- Explore concepts and subtopics through interactive graphs.
- Zoom, pan and navigate knowledge maps.

### 🎓 AI Exam Preparation
- Generate university-style answers for 2, 5 and 10-mark questions.
- Switch between simple explanations and examination-ready answers.
- Generate structured responses with definitions, examples and comparison tables.
- View relevant source page references.

### 💬 AI Study Tutor
- Ask questions about uploaded lecture material.
- Get detailed, student-friendly explanations.
- Ask contextual follow-up questions.
- Receive key revision points and PDF page references.

### 📚 Document Management
- Upload and manage lecture PDFs.
- Save extracted document content and generated mind maps.
- Reopen previously generated mind maps.
- Delete documents and associated study data.
- Store generated study answers persistently.

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| React | Frontend |
| Vite | Development and build tooling |
| JavaScript | Frontend logic |
| CSS | Interface styling |
| React Flow | Interactive mind maps |
| Framer Motion | UI animations |
| Lucide React | Icons |
| Python | Backend |
| FastAPI | REST API |
| PyMuPDF | PDF text extraction |
| Google Gemini API | AI generation |
| SQLite | Persistent storage |
| Pydantic | Data validation |

## 🏗️ Architecture

```text
MindMap AI
│
├── Frontend
│   ├── React
│   ├── Vite
│   ├── React Flow
│   └── Study Interfaces
│
├── Backend
│   ├── FastAPI
│   ├── PDF Processor
│   ├── AI Engine
│   ├── Study Engine
│   └── Tutor Engine
│
├── AI Services
│   └── Google Gemini
│
└── Storage
    ├── SQLite Database
    └── Local PDF Storage
```

## 🚀 Getting Started

### Prerequisites

- Python 3.10 or later
- Node.js and npm
- A Google Gemini API key

### 1. Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd MindMapAI
```

### 2. Configure environment variables

Create a `.env` file in the project root.

```env
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=your_supported_gemini_model
```

Never commit your actual `.env` file.

### 3. Set up the backend

Open a terminal:

```bash
python -m venv .venv
```

Activate the virtual environment on Windows:

```powershell
.venv\Scripts\Activate.ps1
```

Install backend dependencies:

```bash
pip install fastapi uvicorn python-multipart pymupdf google-genai pydantic python-dotenv
```

Start FastAPI:

```bash
cd backend
python -m uvicorn main:app --reload --port 8000
```

Backend API:

`http://127.0.0.1:8000`

API documentation:

`http://127.0.0.1:8000/docs`

### 4. Set up the frontend

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open:

`http://localhost:5173`

Keep both frontend and backend servers running during local development.

## 📸 Application Preview

Screenshots of the application will be added here.

- Dashboard
- Interactive AI Mind Maps
- Exam Answer Generation
- AI Study Tutor
- Document Library

## 🗺️ Roadmap

- [x] PDF upload and text extraction
- [x] AI-powered mind map generation
- [x] Interactive knowledge visualization
- [x] Understand and Exam Answer modes
- [x] 2, 5 and 10-mark answer generation
- [x] AI Study Tutor
- [x] Persistent document storage
- [x] Persistent study-answer caching
- [ ] Smart AI Flashcards
- [ ] AI-generated quizzes
- [ ] Learning analytics
- [ ] Improved diagram and image understanding
- [ ] User authentication
- [ ] Cloud deployment

## 🔒 Current Limitations

MindMap AI is currently an actively developed local MVP.

- It does not yet support multi-user authentication.
- Uploaded documents are stored locally.
- AI responses depend on the availability and limits of the Gemini API.
- Diagram and image understanding is still under development.
- The AI Tutor uses an initial keyword-based retrieval approach.

Do not expose the development backend publicly without adding authentication, authorization and appropriate security protections.

## 👨‍💻 About the Project

MindMap AI was developed to explore how Generative AI can make academic learning more visual, interactive and effective.

The project combines full-stack development, AI integration, document processing and interactive data visualization.

**Built with curiosity and a goal to make learning smarter.**

## 📸 Application Preview

### Dashboard
![MindMap AI Dashboard](docs/screenshots/dashboard.png)

### Interactive AI Mind Maps
![Interactive Mind Maps](docs/screenshots/mindmap.png)

### AI Exam Preparation
![Exam Answer Generation](docs/screenshots/exam-answer.png)

### AI Study Tutor
![AI Study Tutor](docs/screenshots/study-tutor.png)

### Document Management
![Document Library](docs/screenshots/documents.png)
