from flask import Blueprint, request, jsonify
import os
from werkzeug.utils import secure_filename
upload = Blueprint("upload", __name__)

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # backend/
UPLOAD_FOLDER = os.path.join(BASE_DIR, "uploads")

os.makedirs(UPLOAD_FOLDER, exist_ok=True)
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
@upload.route("/upload", methods=["POST"])
def upload_pdf():

    if "file" not in request.files:
        return jsonify({"error":"No file uploaded"}),400

    file=request.files["file"]

    if file.filename=="":
        return jsonify({"error":"No file selected"}),400

    path=os.path.join(UPLOAD_FOLDER,file.filename)

    file.save(path)

    return jsonify({

        "message":"Upload Successful",

        "filename":file.filename,

        "path":path

    })