from flask import Blueprint, request, jsonify
import requests

books = Blueprint("books", __name__)

# ---------------- SEARCH ---------------- #

@books.route("/search")
def search():

    query = request.args.get("q", "")

    if not query:
        return jsonify([])

    url = f"https://www.googleapis.com/books/v1/volumes?q={query}&maxResults=20"

    response = requests.get(url)
    data = response.json()

    results = []

    for item in data.get("items", []):

        info = item.get("volumeInfo", {})
        access = item.get("accessInfo", {})

        image = ""

        if info.get("imageLinks"):
            image = info["imageLinks"].get("thumbnail", "")

        results.append({

            "id": item.get("id",""),

            "title": info.get("title","Unknown"),

            "author": ", ".join(info.get("authors",["Unknown"])),

            "genre": ", ".join(info.get("categories",["Unknown"])),

            "cover": image,

            "description": info.get("description","No description available."),

            "pages": info.get("pageCount","Unknown"),

            "publisher": info.get("publisher","Unknown"),

            "published": info.get("publishedDate","Unknown"),

            "preview": info.get("previewLink",""),

            "webReader": access.get("webReaderLink","")

        })

    return jsonify(results)