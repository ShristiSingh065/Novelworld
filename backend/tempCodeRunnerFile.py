from flask import Flask
from flask_cors import CORS

from routes.books import books

app = Flask(__name__)
CORS(app)

app.register_blueprint(books)


@app.route("/")
def home():
    return {
        "message": "NovelVerse Backend Running!"
    }


if __name__ == "__main__":
    app.run(debug=True)