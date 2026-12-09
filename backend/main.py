
from study_engine import generate_study_answer
from pydantic import BaseModel,Field
from ai_engine import extract_concepts
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from tutor_engine import answer_tutor_question
from pdf_processor import extract_pdf_text
import uuid
from pathlib import Path

from database import (
    initialize_database,
    save_document,
    list_documents,
    get_document,
    save_mindmap,
    delete_document,
    get_saved_answer,
    save_study_answer,
    UPLOAD_DIR
)

app = FastAPI(
    title="MindMap AI API",
    description="Intelligent visual learning backend",
    version="1.0.0"
)
@app.on_event("startup")
def startup_event():
    initialize_database()

# Allow React to communicate with FastAPI

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=False,
    allow_methods=["GET", "POST", "DELETE"],
    allow_headers=["*"]
)


MAX_FILE_SIZE = 20 * 1024 * 1024


# Home endpoint

@app.get("/")
def home():

    return {
        "application": "MindMap AI",
        "status": "Backend running",
        "version": "1.0.0"
    }


# Health check

@app.get("/health")
def health_check():

    return {
        "status": "healthy"
    }


# PDF upload endpoint


@app.post("/upload-pdf")
async def upload_pdf(file: UploadFile = File(...)):

    filename = (file.filename or "").replace("\\", "/").split("/")[-1]

    if not filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=400,
            detail="Only PDF files are supported."
        )

    file_bytes = await file.read(MAX_FILE_SIZE + 1)

    if len(file_bytes) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="PDF must be smaller than 20 MB."
        )

    if not file_bytes:
        raise HTTPException(
            status_code=400,
            detail="The uploaded PDF is empty."
        )

    try:
        result = extract_pdf_text(file_bytes)

        if not result["full_text"].strip():
            raise HTTPException(
                status_code=422,
                detail="No readable text found in this PDF."
            )

        # Generate a unique storage name.
        document_id = str(uuid.uuid4())
        stored_filename = f"{document_id}.pdf"

        file_path = UPLOAD_DIR / stored_filename

        # Save original PDF.
        file_path.write_bytes(file_bytes)

        try:
            document = save_document(
                filename=filename,
                stored_filename=stored_filename,
                file_size=len(file_bytes),
                pages=result["pages"],
                total_words=result["total_words"]
            )

        except Exception:
            file_path.unlink(missing_ok=True)
            raise

        return {
            "success": True,
            "document_id": document["id"],
            "filename": filename,
            "file_size_mb": round(
                len(file_bytes) / (1024 * 1024), 2
            ),
            "total_pages": result["total_pages"],
            "total_words": result["total_words"],
            "total_characters": result["total_characters"],
            "pages": result["pages"],
            "preview": result["preview"]
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=400,
            detail=f"PDF processing failed: {str(error)}"
        )

    finally:
        await file.close()

# Request model for AI concept extraction

class MindMapRequest(BaseModel):
    pages: list[dict]
    document_id: str | None = None


# Generate an AI mind map


@app.post("/generate-mindmap")
def generate_mindmap(request: MindMapRequest):

    if request.document_id:
        document = get_document(request.document_id)

        if document is None:
            raise HTTPException(
                status_code=404,
                detail="Document not found."
            )

        pages = document["pages"]

    else:
        pages = request.pages

    try:
        result = extract_concepts(pages)

        if request.document_id:
            save_mindmap(
                request.document_id,
                result
            )

        return {
            "success": True,
            "document_id": request.document_id,
            "mindmap": result
        }

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except RuntimeError as error:
        raise HTTPException(
            status_code=502,
            detail=str(error)
        )

# ==========================================
# AI STUDY INTELLIGENCE
# ==========================================

class StudyRequest(BaseModel):
    topic: str
    mode: str = "understand"
    marks: int = 5
    pages: list[dict]
    source_pages: list[int] = []
    document_id: str | None = None



@app.post("/study-concept")
def study_concept(request: StudyRequest):

    try:

        # Validate document and retrieve saved content

        if request.document_id:

            document = get_document(request.document_id)

            if document is None:
                raise HTTPException(
                    status_code=404,
                    detail="Document not found."
                )

            pages = document["pages"]

        else:
            pages = request.pages

        if not pages:
            raise HTTPException(
                status_code=400,
                detail="No document content available."
            )

        effective_marks = (
            5 if request.mode == "understand"
            else request.marks
        )

        # STEP 1: Check SQLite cache

        if request.document_id:

            cached_answer = get_saved_answer(
                request.document_id,
                request.topic.strip(),
                request.mode,
                effective_marks
            )

            if cached_answer is not None:

                return {
                    "success": True,
                    "cached": True,
                    "mode": request.mode,
                    "marks": effective_marks,
                    "study": cached_answer
                }

        # STEP 2: Generate using Gemini

        result = generate_study_answer(
            topic=request.topic,
            mode=request.mode,
            marks=effective_marks,
            pages=pages,
            source_pages=request.source_pages
        )

        # STEP 3: Save generated answer in SQLite

        if request.document_id:

            save_study_answer(
                document_id=request.document_id,
                topic=request.topic.strip(),
                mode=request.mode,
                marks=effective_marks,
                response=result
            )

        return {
            "success": True,
            "cached": False,
            "mode": request.mode,
            "marks": effective_marks,
            "study": result
        }

    except HTTPException:
        raise

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except RuntimeError as error:

        raise HTTPException(
            status_code=502,
            detail=str(error)
        )


# ==========================================
# DOCUMENT LIBRARY
# ==========================================

@app.get("/documents")
def get_all_documents():

    return {
        "success": True,
        "documents": list_documents()
    }


@app.get("/documents/{document_id}")
def get_document_details(document_id: str):

    document = get_document(document_id)

    if document is None:
        raise HTTPException(
            status_code=404,
            detail="Document not found."
        )

    # Do not expose the server's storage filename.
    document.pop("stored_filename", None)

    return {
        "success": True,
        "document": document
    }


@app.delete("/documents/{document_id}")
def remove_document(document_id: str):

    deleted = delete_document(document_id)

    if not deleted:
        raise HTTPException(
            status_code=404,
            detail="Document not found."
        )

    return {
        "success": True,
        "message": "Document and associated study data deleted."
    }
class TutorRequest(BaseModel):
    document_id: str
    question: str
    selected_topic: str | None = None
    history: list[dict] = Field(default_factory=list)


# ==========================================
# AI STUDY TUTOR
# ==========================================

@app.post("/study-chat")
def study_chat(request: TutorRequest):

    if not request.question.strip():
        raise HTTPException(
            status_code=400,
            detail="Please enter a question."
        )

    if len(request.question) > 3000:
        raise HTTPException(
            status_code=400,
            detail="Question is too long."
        )

    if len(request.history) > 8:
        raise HTTPException(
            status_code=400,
            detail="Conversation history is too long."
        )

    document = get_document(request.document_id)

    if document is None:
        raise HTTPException(
            status_code=404,
            detail="Document not found."
        )

    try:

        result = answer_tutor_question(
            pages=document["pages"],
            question=request.question,
            history=request.history,
            selected_topic=request.selected_topic
        )

        return {
            "success": True,
            "answer": result["answer"],
            "key_points": result["key_points"],
            "page_numbers": result["page_numbers"],
            "confidence_note": result["confidence_note"]
        }

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except RuntimeError as error:

        raise HTTPException(
            status_code=502,
            detail=str(error)
        )
