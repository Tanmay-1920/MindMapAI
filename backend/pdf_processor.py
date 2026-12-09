
import pymupdf


def extract_pdf_text(file_bytes):

    pages = []

    with pymupdf.open(
        stream=file_bytes,
        filetype="pdf"
    ) as document:

        if document.needs_pass:
            raise ValueError("Password-protected PDFs are not supported.")

        for page_number, page in enumerate(document, start=1):

            text = page.get_text().strip()

            pages.append({
                "page_number": page_number,
                "text": text,
                "word_count": len(text.split())
            })

    full_text = "\n\n".join(
        page["text"] for page in pages
    )

    return {
        "total_pages": len(pages),
        "total_words": len(full_text.split()),
        "total_characters": len(full_text),
        "pages": pages,
        "full_text": full_text,
        "preview": full_text[:1000]
    }
