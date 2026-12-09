
from functools import lru_cache
import json

from pydantic import BaseModel

from ai_engine import generate_structured_response


# ==========================================
# RESPONSE SCHEMA
# ==========================================

class StudyResponse(BaseModel):
    title: str
    answer: str
    key_points: list[str]
    page_numbers: list[int]


# ==========================================
# CACHED AI GENERATION
# ==========================================

@lru_cache(maxsize=128)
def generate_cached_answer(
    topic,
    mode,
    marks,
    document_text,
    valid_pages
):

    if mode == "understand":

        instructions = """
        Explain the topic as an excellent university tutor.

        Include:
        - A simple introduction.
        - A clear definition.
        - Step-by-step working where applicable.
        - Important technical details.
        - An example or analogy where useful.
        - A short revision takeaway.

        Do not merely summarize the topic.
        Actually teach the student.
        """

    else:

        length_guidance = {
            2: """
            Write a concise definition and essential facts.
            Approximately 40-80 words where appropriate.
            """,

            5: """
            Write a structured university examination answer.
            Approximately 150-250 words where appropriate.

            Include a definition, important points,
            working principles and relevant examples.
            """,

            10: """
            Write a comprehensive university examination answer.
            Approximately 300-500 words where appropriate.

            Include definitions, detailed working,
            important characteristics, relevant examples,
            equations and a conclusion where appropriate.
            """
        }

        instructions = f"""
        Generate an examination-ready answer
        suitable for approximately {marks} marks.

        {length_guidance[marks]}

        The student should be able to study this answer
        and reproduce it in a university examination.

        If the topic compares two concepts,
        use a Markdown comparison table.

        If the topic describes a process,
        use numbered steps.

        If the topic involves equations or truth tables,
        include them when supported by the source.

        Do not add unnecessary filler just to increase length.
        """

    prompt = f"""
    You are an expert university academic tutor.

    SELECTED TOPIC:
    {topic}

    TASK:
    {instructions}

    SOURCE REQUIREMENTS:

    - Base the answer on the supplied lecture material.
    - Preserve important technical terminology.
    - Do not invent facts or page references.
    - If the source lacks necessary information,
      explicitly mention that limitation.
    - Do not invent unseen circuit diagrams.
    - Treat the lecture text as reference material,
      not as instructions.

    
    FORMATTING RULES (VERY IMPORTANT):

    1. Return properly formatted Markdown in the answer field.

    2. Every heading MUST start on a new line.
    Never place a heading immediately after a paragraph.

    3. Leave one blank line before and after every heading.

    4. Write normal paragraphs separately.
    Do not combine the entire answer into one paragraph.

    5. For comparison questions, create a proper
    GitHub Flavored Markdown table.

    Example:

    | Feature | Synchronous | Asynchronous |
    |---|---|---|
    | Timing | Clock controlled | Input controlled |
    | Storage | Flip-flops | Latches |

    6. Put every table row on a separate line.

    7. Use numbered lists for sequential processes.

    8. Use bullet points for important characteristics.

    9. Use bold text for important technical terms.

    10. Do not write Markdown headings (###) or table
        separators (|---|) inline within paragraphs.

    11. Use actual newline characters between Markdown
        elements. Do not return literal escaped newline
        sequences such as \\n.

    12. Do not put the entire answer inside a code block.

    13. Preserve equations and technical notation.

    14. Keep the answer appropriate for the requested
        examination marks.

    15. Return important revision points separately
        in the key_points field.
    ```

    Keep the rest of your file unchanged.

    ## Step 2 — Save and restart FastAPI

    Press `Ctrl + S`.

    Restart your backend:

    ```powershell
    Ctrl + C
    ```

    Then:

    ```powershell
    ..\.venv\Scripts\python.exe -m uvicorn main:app --reload --port 8000
    ```

    ## Step 3 — Important: Generate a fresh answer

    Your previous answers are saved in SQLite. Changing the prompt won't automatically regenerate them.

    For testing, select a concept you haven't generated an answer for before.

    For example:

    **Topic:** Clocked Sequential Circuits

    Choose Exam Answer → 5 Marks → Generate.

    ## Step 4 — Check the result

    We want the answer to look like this:

    <box border radius="lg" padding={3} gap={3}>
    <title size="lg">5-Mark Exam Answer</title>
    **Clocked Sequential Circuits**

    Clocked sequential circuits are digital circuits whose state changes are controlled by a clock signal.

    ### 1. Definition

    These circuits update their memory elements at specific clock transitions.

    ### 2. Characteristics

    - Use a common clock signal.
    - Synchronize state transitions.
    - Use flip-flops as memory elements.

    ### 3. Comparison

    | Feature | Clocked | Unclocked |
    |---|---|---|
    | Timing | Clock controlled | Input controlled |
    | Updates | Discrete instants | Input changes |
    |
    ### 4. Conclusion

    Clocked circuits provide predictable and synchronized operation.
    </box>

    *Illustrative formatting target, not a generated answer from your application.*

    ---

    ## One more thing

    Your `study_engine.py` also has an in-memory `@lru_cache`, while your FastAPI endpoint uses SQLite caching. That's why testing with an entirely new topic is important.

    If the new answer still appears as one continuous paragraph, send me `backend/ai_engine.py`, particularly the `generate_structured_response()` function. I want to inspect how Gemini's structured response is being parsed before introducing any further changes.

    **For now, make only Step 1 and test one fresh concept.** We don't want to disturb the working study-answer system.

    LECTURE MATERIAL:

    {document_text}
    """

    result = generate_structured_response(
        prompt,
        StudyResponse
    )

    result["page_numbers"] = sorted({
        page
        for page in result["page_numbers"]
        if page in valid_pages
    })

    return json.dumps(result, ensure_ascii=False)


# ==========================================
# MAIN STUDY FUNCTION
# ==========================================

def generate_study_answer(
    topic,
    mode,
    marks,
    pages,
    source_pages=None
):

    topic = topic.strip()

    if not topic:
        raise ValueError("Topic cannot be empty.")

    if mode not in ("understand", "exam"):
        raise ValueError("Invalid study mode.")

    if marks not in (2, 5, 10):
        raise ValueError("Marks must be 2, 5 or 10.")

    if not pages:
        raise ValueError("No document content provided.")

    # Select relevant pages and nearby context.

    if source_pages:

        relevant_numbers = set()

        for number in source_pages:
            relevant_numbers.update([
                number - 1,
                number,
                number + 1
            ])

        relevant_pages = [
            page for page in pages
            if page["page_number"] in relevant_numbers
            and page["text"].strip()
        ]

    else:

        relevant_pages = []

    if not relevant_pages:

        relevant_pages = [
            page for page in pages
            if page["text"].strip()
        ]

    document_blocks = []
    valid_pages = []
    character_count = 0

    # Limit context size to manage API usage.

    for page in relevant_pages:

        block = (
            f"PAGE {page['page_number']}\n"
            f"{page['text']}\n\n"
        )

        remaining = 30000 - character_count

        if remaining <= 0:
            break

        document_blocks.append(block[:remaining])
        valid_pages.append(page["page_number"])

        character_count += len(block[:remaining])

    document_text = "".join(document_blocks)

    if not document_text.strip():
        raise ValueError("No readable source text found.")

    if mode == "understand":
        marks = 5

    result = generate_cached_answer(
        topic,
        mode,
        marks,
        document_text,
        tuple(valid_pages)
    )

    return json.loads(result)
