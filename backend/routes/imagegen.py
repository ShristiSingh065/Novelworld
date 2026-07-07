from flask import Blueprint, request, jsonify
import os
import base64
import requests
import pdfplumber
from urllib.parse import quote

imagegen = Blueprint("imagegen", __name__)
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # backend/
UPLOAD_DIR = os.path.join(BASE_DIR, "uploads")


def extract_page_text(filepath, page_number):
    with pdfplumber.open(filepath) as pdf:
        if page_number < 1 or page_number > len(pdf.pages):
            return None
        page = pdf.pages[page_number - 1]
        return (page.extract_text() or "").strip()


@imagegen.route("/generate-image")
def generate_image():
    filename = request.args.get("filename")
    page = request.args.get("page")

    if not filename or not page:
        return jsonify({"error": "filename and page are required"}), 400

    try:
        page_number = int(page)
    except ValueError:
        return jsonify({"error": "page must be a number"}), 400

    filepath = os.path.join(UPLOAD_DIR, filename)
    if not os.path.exists(filepath):
        return jsonify({"error": "File not found"}), 404

    try:
        text = extract_page_text(filepath, page_number)
    except Exception as e:
        return jsonify({"error": f"Could not read page: {e}"}), 500

    if text is None:
        return jsonify({"error": "That page number doesn't exist in this PDF."}), 400

    if not text:
        return jsonify({"error": "No readable text found on this page."}), 400
    prompt_source = text[:600]
    prompt = f"A detailed illustration depicting this scene: {prompt_source}"

    image_url = f"https://image.pollinations.ai/prompt/{quote(prompt)}?width=768&height=512&nologo=true"

    try:
        resp = requests.get(image_url, timeout=40)
        resp.raise_for_status()
    except Exception as e:
        return jsonify({"error": f"Image generation failed: {e}"}), 502

    encoded = base64.b64encode(resp.content).decode("utf-8")

    return jsonify({
        "image": f"data:image/jpeg;base64,{encoded}",
        "promptUsed": prompt_source
    })