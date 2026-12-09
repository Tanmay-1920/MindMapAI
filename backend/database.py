
import sqlite3
import json
import uuid

from pathlib import Path
from datetime import datetime, timezone


# ==========================================
# DATABASE CONFIGURATION
# ==========================================

PROJECT_ROOT = Path(__file__).resolve().parent.parent

DATA_DIR = PROJECT_ROOT / "data"
UPLOAD_DIR = Path(__file__).resolve().parent / "uploads"

DB_PATH = DATA_DIR / "mindmap.db"

DATA_DIR.mkdir(parents=True, exist_ok=True)
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


# ==========================================
# DATABASE CONNECTION
# ==========================================


from contextlib import contextmanager


@contextmanager
def get_connection():

    connection = sqlite3.connect(DB_PATH)

    connection.row_factory = sqlite3.Row

    connection.execute("PRAGMA foreign_keys = ON")

    try:
        yield connection
        connection.commit()

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()


def current_timestamp():

    return datetime.now(timezone.utc).isoformat()


# ==========================================
# INITIALIZE DATABASE
# ==========================================

def initialize_database():

    with get_connection() as connection:

        connection.execute("""
            CREATE TABLE IF NOT EXISTS documents (

                id TEXT PRIMARY KEY,

                filename TEXT NOT NULL,

                stored_filename TEXT NOT NULL UNIQUE,

                file_size INTEGER NOT NULL,

                total_pages INTEGER DEFAULT 0,

                total_words INTEGER DEFAULT 0,

                pages_json TEXT NOT NULL,

                mindmap_json TEXT,

                created_at TEXT NOT NULL,

                updated_at TEXT NOT NULL

            )
        """)

        connection.execute("""
            CREATE TABLE IF NOT EXISTS study_answers (

                id INTEGER PRIMARY KEY AUTOINCREMENT,

                document_id TEXT NOT NULL,

                topic TEXT NOT NULL,

                mode TEXT NOT NULL,

                marks INTEGER NOT NULL,

                response_json TEXT NOT NULL,

                created_at TEXT NOT NULL,

                FOREIGN KEY (document_id)
                REFERENCES documents(id)
                ON DELETE CASCADE,

                UNIQUE (
                    document_id,
                    topic,
                    mode,
                    marks
                )

            )
        """)

        connection.execute("""
            CREATE INDEX IF NOT EXISTS
            idx_documents_created
            ON documents(created_at)
        """)

    print("MindMap AI database initialized.")


# ==========================================
# SAVE DOCUMENT
# ==========================================

def save_document(
    filename,
    stored_filename,
    file_size,
    pages,
    total_words
):

    document_id = str(uuid.uuid4())

    timestamp = current_timestamp()

    with get_connection() as connection:

        connection.execute("""
            INSERT INTO documents (

                id,
                filename,
                stored_filename,
                file_size,
                total_pages,
                total_words,
                pages_json,
                mindmap_json,
                created_at,
                updated_at

            )

            VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?, ?)

        """, (

            document_id,
            filename,
            stored_filename,
            file_size,
            len(pages),
            total_words,
            json.dumps(pages, ensure_ascii=False),
            timestamp,
            timestamp

        ))

    return get_document(document_id)


# ==========================================
# GET SINGLE DOCUMENT
# ==========================================

def get_document(document_id):

    with get_connection() as connection:

        row = connection.execute("""
            SELECT *
            FROM documents
            WHERE id = ?
        """, (document_id,)).fetchone()

    if row is None:
        return None

    document = dict(row)

    document["pages"] = json.loads(
        document.pop("pages_json")
    )

    document["mindmap"] = (
        json.loads(document["mindmap_json"])
        if document["mindmap_json"]
        else None
    )

    document.pop("mindmap_json")

    return document


# ==========================================
# LIST DOCUMENTS
# ==========================================

def list_documents():

    with get_connection() as connection:

        rows = connection.execute("""
            SELECT
                id,
                filename,
                file_size,
                total_pages,
                total_words,
                created_at,
                updated_at,
                mindmap_json IS NOT NULL AS has_mindmap

            FROM documents

            ORDER BY created_at DESC

        """).fetchall()

    return [dict(row) for row in rows]


# ==========================================
# SAVE GENERATED MIND MAP
# ==========================================

def save_mindmap(document_id, mindmap):

    with get_connection() as connection:

        cursor = connection.execute("""
            UPDATE documents

            SET mindmap_json = ?,
                updated_at = ?

            WHERE id = ?

        """, (

            json.dumps(mindmap, ensure_ascii=False),
            current_timestamp(),
            document_id

        ))

        return cursor.rowcount > 0


# ==========================================
# DELETE DOCUMENT
# ==========================================

def delete_document(document_id):

    with get_connection() as connection:

        row = connection.execute("""
            SELECT stored_filename
            FROM documents
            WHERE id = ?
        """, (document_id,)).fetchone()

        if row is None:
            return None

        stored_filename = row["stored_filename"]

        connection.execute("""
            DELETE FROM documents
            WHERE id = ?
        """, (document_id,))

    file_path = UPLOAD_DIR / stored_filename

    if file_path.is_file():
        file_path.unlink()

    return True


# ==========================================
# STUDY ANSWER CACHE
# ==========================================

def get_saved_answer(
    document_id,
    topic,
    mode,
    marks
):

    with get_connection() as connection:

        row = connection.execute("""
            SELECT response_json

            FROM study_answers

            WHERE document_id = ?
            AND topic = ?
            AND mode = ?
            AND marks = ?

        """, (

            document_id,
            topic,
            mode,
            marks

        )).fetchone()

    if row is None:
        return None

    return json.loads(row["response_json"])


def save_study_answer(
    document_id,
    topic,
    mode,
    marks,
    response
):

    with get_connection() as connection:

        connection.execute("""
            INSERT INTO study_answers (

                document_id,
                topic,
                mode,
                marks,
                response_json,
                created_at

            )

            VALUES (?, ?, ?, ?, ?, ?)

            ON CONFLICT (
                document_id,
                topic,
                mode,
                marks
            )

            DO UPDATE SET
                response_json = excluded.response_json,
                created_at = excluded.created_at

        """, (

            document_id,
            topic,
            mode,
            marks,
            json.dumps(response, ensure_ascii=False),
            current_timestamp()

        ))
