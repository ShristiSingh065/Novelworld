from flask import Flask
import os
from flask_cors import CORS
from routes.tts import tts
from routes.recommend import recommend
from flask import send_from_directory
from routes.upload import upload
from routes.read import read
from routes.books import books
from routes.fav import favorites
from routes.notes import notes
from routes.imagegen import imagegen
app = Flask(__name__)
CORS(app)

app.register_blueprint(books)
app.register_blueprint(read)
app.register_blueprint(upload)
app.register_blueprint(tts)
app.register_blueprint(recommend)
app.register_blueprint(favorites)
app.register_blueprint(notes)
app.register_blueprint(imagegen)
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
UPLOAD_DIR = os.path.join(BASE_DIR, "uploads")
@app.route("/pdf/<path:filename>")
def serve_pdf(filename):
    return send_from_directory(UPLOAD_DIR, filename, mimetype="application/pdf")
@app.route("/")
def home():
    return {
        "message": "NovelVerse AI Backend Running"
    }

print(app.url_map)

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000)