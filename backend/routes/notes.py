from flask import Blueprint, request, jsonify
import os
import json

notes = Blueprint("notes", __name__)
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # backend/
NOTES_FILE = os.path.join(BASE_DIR, "notes.json")


def load_notes():
    if not os.path.exists(NOTES_FILE):
        return {"books": {}, "pdfs": {}}
    try:
        with open(NOTES_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return {"books": {}, "pdfs": {}}


def save_notes(data):
    with open(NOTES_FILE, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2)


# ---------- Notes for recommended books ---------- #

@notes.route("/notes/books", methods=["GET"])
def get_all_book_notes():
    data = load_notes()
    return jsonify({"notes": data.get("books", {})})


@notes.route("/notes/book/<book_id>", methods=["POST"])
def save_book_note(book_id):
    body = request.get_json() or {}
    note_text = body.get("note", "")

    data = load_notes()
    data["books"][book_id] = note_text
    save_notes(data)

    return jsonify({"message": "Note saved", "note": note_text})

@notes.route("/notes/pdf/<filename>", methods=["GET"])
def get_pdf_note(filename):
    data = load_notes()
    return jsonify({"note": data.get("pdfs", {}).get(filename, "")})


@notes.route("/notes/pdf/<filename>", methods=["POST"])
def save_pdf_note(filename):
    body = request.get_json() or {}
    note_text = body.get("note", "")

    data = load_notes()
    data["pdfs"][filename] = note_text
    save_notes(data)

    return jsonify({"message": "Note saved", "note": note_text})