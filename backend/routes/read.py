from flask import Blueprint, request, jsonify
import requests
from bs4 import BeautifulSoup

read = Blueprint("read", __name__)


@read.route("/read")
def read_book():

    work = request.args.get("work")

    if not work:
        return jsonify({"text": "Book not found."})

    work_url = f"https://openlibrary.org{work}.json"

    work_data = requests.get(work_url).json()

    editions = work_data.get("links", [])

    for link in editions:

        if "read" in link.get("title", "").lower():

            try:

                html = requests.get(link["url"]).text

                soup = BeautifulSoup(html, "html.parser")

                text = soup.get_text(separator=" ")

                return jsonify({"text": text[:12000]})

            except:

                pass

    return jsonify({
        "text":
        "⚠️ Sorry, this book isn't freely readable online."
    })