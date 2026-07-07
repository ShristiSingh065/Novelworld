from flask import Blueprint, request, jsonify
import os
import pdfplumber

tts = Blueprint("tts", __name__)

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # backend/
UPLOAD_DIR = os.path.join(BASE_DIR, "uploads")


@tts.route("/extract-text")
def extract_text():
    filename = request.args.get("filename")
    from_page = request.args.get("from", type=int)
    to_page = request.args.get("to", type=int)

    if not filename:
        return jsonify({"error": "filename is required"}), 400

    if from_page is None or to_page is None:
        return jsonify({"error": "from and to page numbers are required"}), 400

    if from_page < 1 or to_page < from_page:
        return jsonify({"error": "Invalid page range"}), 400

    filepath = os.path.join(UPLOAD_DIR, filename)

    if not os.path.exists(filepath):
        return jsonify({"error": "File not found"}), 404

    try:
        text_parts = []

        with pdfplumber.open(filepath) as pdf:
            total_pages = len(pdf.pages)

            if to_page > total_pages:
                to_page = total_pages

            for i in range(from_page - 1, to_page):
                page = pdf.pages[i]
                page_text = page.extract_text() or ""
                text_parts.append(page_text)

        full_text = "\n\n".join(text_parts)

        if not full_text.strip():
            return jsonify({
                "text": "",
                "warning": "No extractable text found on these pages (may be scanned images)."
            })

        return jsonify({
            "text": full_text,
            "from": from_page,
            "to": to_page,
            "totalPages": total_pages
        })

    except Exception as e:
        return jsonify({"error": str(e)}), 500