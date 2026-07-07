from flask import Blueprint, request, jsonify
import os
import json

favorites = Blueprint("favorites", __name__)

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # backend/
FAVORITES_FILE = os.path.join(BASE_DIR, "favorites.json")


def load_favorites():
    if not os.path.exists(FAVORITES_FILE):
        return []
    try:
        with open(FAVORITES_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return []


def save_favorites(data):
    with open(FAVORITES_FILE, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2)


@favorites.route("/favorites", methods=["GET"])
def get_favorites():
    return jsonify({"favorites": load_favorites()})


@favorites.route("/favorites", methods=["POST"])
def add_favorite():
    book = request.get_json()

    if not book or not book.get("id"):
        return jsonify({"error": "Invalid book data"}), 400

    favs = load_favorites()

    if any(b["id"] == book["id"] for b in favs):
        return jsonify({"message": "Already in favorites", "favorites": favs})

    favs.append(book)
    save_favorites(favs)

    return jsonify({"message": "Added to favorites", "favorites": favs})


@favorites.route("/favorites/<book_id>", methods=["DELETE"])
def remove_favorite(book_id):
    favs = load_favorites()
    favs = [b for b in favs if b["id"] != book_id]
    save_favorites(favs)

    return jsonify({"message": "Removed from favorites", "favorites": favs})