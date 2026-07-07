from flask import Blueprint, request, jsonify
import requests
import os
import pdfplumber
from routes.fav import load_favorites
from collections import Counter
import re
from dotenv import load_dotenv

load_dotenv()
recommend = Blueprint("recommend", __name__)

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # backend/
UPLOAD_DIR = os.path.join(BASE_DIR, "uploads")
GOOGLE_BOOKS_API_KEY = os.getenv("GOOGLE_BOOKS_API_KEY")
GOOGLE_BOOKS_API = "https://www.googleapis.com/books/v1/volumes"
OPEN_LIBRARY_SUBJECTS_API = "https://openlibrary.org/subjects"
OPEN_LIBRARY_SEARCH_API = "https://openlibrary.org/search.json"


def format_openlibrary_book(work):
    cover_id = work.get("cover_id")
    cover_url = f"https://covers.openlibrary.org/b/id/{cover_id}-M.jpg" if cover_id else ""

    return {
        "id": work.get("key", "").replace("/works/", "ol_"),
        "title": work.get("title", "Unknown"),
        "author": ", ".join(work.get("authors", [{}])[0].get("name", "Unknown") for _ in [0]) if work.get("authors") else "Unknown",
        "genre": work.get("subject", ["Unknown"])[0] if work.get("subject") else "Unknown",
        "cover": cover_url,
        "description": "No description available.",
        "pages": "Unknown",
        "publisher": "Unknown",
        "published": str(work.get("first_publish_year", "Unknown")),
        "preview": f"https://openlibrary.org{work.get('key', '')}",
        "webReader": ""
    }


def search_openlibrary_subject(subject, limit=100):
    all_books = []
    subject_slug = subject.lower().replace(" ", "_")

    for sort_param in ["", "&sort=new"]:
        try:
            url = f"{OPEN_LIBRARY_SUBJECTS_API}/{subject_slug}.json?limit={limit}{sort_param}"
            print("Requesting:", url)
            response = requests.get(url, timeout=10)
            response.raise_for_status()
            data = response.json()
            works = data.get("works", [])
            print(f"Open Library items found ({sort_param or 'default'}):", len(works))
            all_books.extend([format_openlibrary_book(w) for w in works])
        except Exception as e:
            print(f"Open Library API error ({sort_param}): {e}")

    # Deduplicate by id
    deduped = {b["id"]: b for b in all_books if b.get("id")}
    return list(deduped.values())


def search_openlibrary_author(author, limit=40):
    try:
        url = f"{OPEN_LIBRARY_SEARCH_API}?author={requests.utils.quote(author)}&limit={limit}"
        print("Requesting:", url)
        response = requests.get(url, timeout=10)
        response.raise_for_status()
        data = response.json()
        docs = data.get("docs", [])

        results = []
        for d in docs:
            cover_id = d.get("cover_i")
            cover_url = f"https://covers.openlibrary.org/b/id/{cover_id}-M.jpg" if cover_id else ""
            results.append({
                "id": d.get("key", "").replace("/works/", "ol_"),
                "title": d.get("title", "Unknown"),
                "author": ", ".join(d.get("author_name", ["Unknown"])),
                "genre": ", ".join(d.get("subject", ["Unknown"])[:1]) if d.get("subject") else "Unknown",
                "cover": cover_url,
                "description": "No description available.",
                "pages": "Unknown",
                "publisher": "Unknown",
                "published": str(d.get("first_publish_year", "Unknown")),
                "preview": f"https://openlibrary.org{d.get('key', '')}",
                "webReader": ""
            })

        print("Open Library author items found:", len(results))
        return results
    except Exception as e:
        print(f"Open Library author search error: {e}")
        return []
def format_book(item):
    info = item.get("volumeInfo", {})
    access = item.get("accessInfo", {})

    image = ""
    if info.get("imageLinks"):
        image = info["imageLinks"].get("thumbnail", "")

    return {
        "id": item.get("id", ""),
        "title": info.get("title", "Unknown"),
        "author": ", ".join(info.get("authors", ["Unknown"])),
        "genre": ", ".join(info.get("categories", ["Unknown"])),
        "cover": image,
        "description": info.get("description", "No description available."),
        "pages": info.get("pageCount", "Unknown"),
        "publisher": info.get("publisher", "Unknown"),
        "published": info.get("publishedDate", "Unknown"),
        "preview": info.get("previewLink", ""),
        "webReader": access.get("webReaderLink", "")
    }

def search_google_books(query, max_results=20, pages=1, order_by=None):
    """
    Fetches up to `pages` pages of results (40 per page) and combines them.
    """
    all_books = []

    for page in range(pages):
        start_index = page * 40

        try:
            url = (
                f"{GOOGLE_BOOKS_API}?q={query}"
                f"&maxResults=40"
                f"&startIndex={start_index}"
                f"&key={GOOGLE_BOOKS_API_KEY}"
            )
            if order_by:
                url += f"&orderBy={order_by}"

            print("Requesting:", url)
            response = requests.get(url, timeout=10)
            response.raise_for_status()
            data = response.json()
            items = data.get("items", [])

            if not items:
                break  # no more results available, stop early

            all_books.extend([format_book(item) for item in items])

        except Exception as e:
            print(f"Google Books API error on page {page}: {e}")
            break

    print("Total items found:", len(all_books))
    return all_books[:max_results] if max_results else all_books


@recommend.route("/recommend")
def recommend_by_filters():
    genre = request.args.get("genre", "").strip()
    author = request.args.get("author", "").strip()
    year = request.args.get("year", "").strip()
    until_year = request.args.get("untilYear", "").strip()

    if not genre and not author:
        return jsonify({"error": "Please enter a genre or an author"}), 400

    if year and not year.isdigit():
        return jsonify({"error": "Year must be a number, e.g. 2020"}), 400

    if until_year and not until_year.isdigit():
        return jsonify({"error": "Until Year must be a number, e.g. 2024"}), 400

    def get_year(book):
        published = book.get("published", "")
        if isinstance(published, str) and published.isdigit():
            return int(published)
        return None

    def dedupe_by_title_author(books):
        seen = set()
        unique = []
        for b in books:
            key = (b.get("title", "").strip().lower(), b.get("author", "").strip().lower())
            if key not in seen and key[0]:
                seen.add(key)
                unique.append(b)
        return unique

    results = []

    if author:
        results = search_openlibrary_author(author, limit=60)
        google_author_results = search_google_books(f'inauthor:"{author}"', max_results=None, pages=3, order_by="newest")
        results = dedupe_by_title_author(results + google_author_results)

        if genre and results:
            genre_lower = genre.lower()
            genre_matched = [b for b in results if genre_lower in b.get("genre", "").lower()]
            if genre_matched:
                results = genre_matched

    elif genre:
        ol_results = search_openlibrary_subject(genre, limit=150)

        google_relevance = search_google_books(f"subject:{genre}", max_results=None, pages=5)
        google_newest = search_google_books(f"subject:{genre}", max_results=None, pages=5, order_by="newest")

        results = dedupe_by_title_author(ol_results + google_relevance + google_newest)

    if not results:
        return jsonify({"results": [], "message": "No matching books found."})

    if year:
        target = int(year)
        exact = [b for b in results if get_year(b) == target]

        if exact:
            exact.sort(key=lambda b: b.get("published", "0"), reverse=True)
            return jsonify({"results": exact[:20]})

        for spread in (1, 2, 3):
            nearby = [b for b in results if get_year(b) is not None and abs(get_year(b) - target) <= spread]
            if nearby:
                nearby.sort(key=lambda b: b.get("published", "0"), reverse=True)
                return jsonify({
                    "results": nearby[:20],
                    "message": f"No exact matches for {year} — showing books from {target - spread}-{target + spread} instead."
                })

        return jsonify({
            "results": [],
            "message": f"No matches found near {year}, even after widening the search."
        })

    if until_year:
        target = int(until_year)
        filtered = [b for b in results if get_year(b) is not None and get_year(b) <= target]

        if not filtered:
            return jsonify({"results": [], "message": f"No books found up to {until_year}."})

        filtered.sort(key=lambda b: b.get("published", "0"), reverse=True)
        return jsonify({"results": filtered[:20]})

    results.sort(key=lambda b: b.get("published", "0"), reverse=True)
    return jsonify({"results": results[:20]})

def guess_metadata_from_pdf(filepath):
    """Try PDF metadata first, fall back to first page's text for a title guess."""
    title = None
    author = None

    try:
        with pdfplumber.open(filepath) as pdf:
            meta = pdf.metadata or {}
            title = meta.get("Title")
            author = meta.get("Author")

            if not title and pdf.pages:
                first_page_text = pdf.pages[0].extract_text() or ""
                lines = [l.strip() for l in first_page_text.split("\n") if l.strip()]
                if lines:
                    title = lines[0][:100]
    except Exception:
        pass

    return title, author


@recommend.route("/recommend-from-upload")
def recommend_from_upload():
    filename = request.args.get("filename")

    if not filename:
        return jsonify({"error": "filename is required"}), 400

    filepath = os.path.join(UPLOAD_DIR, filename)

    if not os.path.exists(filepath):
        return jsonify({"error": "File not found"}), 404

    title, author = guess_metadata_from_pdf(filepath)

    if not title and not author:
        return jsonify({
            "results": [],
            "message": "Could not detect enough information from this PDF to recommend similar books."
        })

    search_query = title or author
    matched_results = search_google_books(search_query, max_results=1)

    if not matched_results:
        return jsonify({
            "results": [],
            "message": "Could not find a matching book online to base recommendations on."
        })

    matched_book = matched_results[0]
    genre = matched_book["genre"]
    author_name = matched_book["author"]

    query_parts = []
    if genre and genre != "Unknown":
        query_parts.append(f"subject:{genre.split(',')[0].strip()}")
    elif author_name and author_name != "Unknown":
        query_parts.append(f"inauthor:{author_name}")
    else:
        return jsonify({
            "results": [],
            "message": "Not enough metadata found to generate recommendations."
        })

    query = "+".join(query_parts)
    recommendations = search_google_books(query, max_results=20)

    recommendations = [
        b for b in recommendations
        if b["title"].lower() != matched_book["title"].lower()
    ]

    return jsonify({
        "matchedBook": matched_book,
        "results": recommendations
    })