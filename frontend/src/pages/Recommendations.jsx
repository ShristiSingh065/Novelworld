import { useState, useEffect } from "react";

function Recommendations() {
    const [genre, setGenre] = useState("");
    const [filterResults, setFilterResults] = useState([]);
    const [filterMessage, setFilterMessage] = useState("");
    const [loadingFilter, setLoadingFilter] = useState(false);
    const [year, setYear] = useState("");
    const [uploadedFiles, setUploadedFiles] = useState([]);
    const [selectedFile, setSelectedFile] = useState("");
    const [uploadResults, setUploadResults] = useState([]);
    const [matchedBook, setMatchedBook] = useState(null);
    const [uploadMessage, setUploadMessage] = useState("");
    const [loadingUpload, setLoadingUpload] = useState(false);
    const [untilYear, setUntilYear] = useState("");
    const [favoriteIds, setFavoriteIds] = useState(new Set());
    const [selectedBook, setSelectedBook] = useState(null);
    const [bookNotes, setBookNotes] = useState({});
    useEffect(() => {
        fetch("http://127.0.0.1:5000/uploads")
            .then((res) => res.json())
            .then((data) => {
                if (data.files) setUploadedFiles(data.files);
            })
            .catch((err) => console.error("Failed to load uploads:", err));
        fetch("http://127.0.0.1:5000/favorites")
            .then((res) => res.json())
            .then((data) => {
                if (data.favorites) {
                    setFavoriteIds(new Set(data.favorites.map((b) => b.id)));
                }
            })
            .catch((err) => console.error("Failed to load favorites:", err));
    
        fetch("http://127.0.0.1:5000/uploads")
            .then((res) => res.json())
            .then((data) => {
                if (data.files) setUploadedFiles(data.files);
            })
            .catch((err) => console.error("Failed to load uploads:", err));

        fetch("http://127.0.0.1:5000/favorites")
            .then((res) => res.json())
            .then((data) => {
                if (data.favorites) {
                setFavoriteIds(new Set(data.favorites.map((b) => b.id)));
            }
        })
        .catch((err) => console.error("Failed to load favorites:", err));

        fetch("http://127.0.0.1:5000/notes/books")
            .then((res) => res.json())
            .then((data) => {
                if (data.notes) setBookNotes(data.notes);
            })
            .catch((err) => console.error("Failed to load notes:", err));
}, []);
    

async function handleFilterSearch() {
    setFilterMessage("");
    setFilterResults([]);

    if (!genre.trim()) {
        setFilterMessage("Enter a genre.");
        return;
    }

    setLoadingFilter(true);

    try {
        const params = new URLSearchParams();
        params.append("genre", genre.trim());
        if (genre.trim()) params.append("genre", genre.trim());
        if (year.trim()) params.append("year", year.trim());
        if (untilYear.trim()) params.append("untilYear", untilYear.trim());

        const res = await fetch(
            `http://127.0.0.1:5000/recommend?${params.toString()}`
        );
        const data = await res.json();

        if (!res.ok) {
            setFilterMessage(data.error || "Something went wrong.");
        } else {
            setFilterResults(data.results || []);
            if (!data.results || data.results.length === 0) {
                setFilterMessage(data.message || "No results found.");
            }
        }
    } catch (err) {
        console.error(err);
        setFilterMessage("Could not reach the server.");
    } finally {
        setLoadingFilter(false);
    }
}

    async function handleUploadRecommend() {
        setUploadMessage("");
        setUploadResults([]);
        setMatchedBook(null);

        if (!selectedFile) {
            setUploadMessage("Choose one of your uploaded books first.");
            return;
        }

        setLoadingUpload(true);

        try {
            const res = await fetch(
                `http://127.0.0.1:5000/recommend-from-upload?filename=${encodeURIComponent(
                    selectedFile
                )}`
            );
            const data = await res.json();

            if (!res.ok) {
                setUploadMessage(data.error || "Something went wrong.");
            } else {
                setMatchedBook(data.matchedBook || null);
                setUploadResults(data.results || []);
                if (!data.results || data.results.length === 0) {
                    setUploadMessage(data.message || "No recommendations found.");
                }
            }
        } catch (err) {
            console.error(err);
            setUploadMessage("Could not reach the server.");
        } finally {
            setLoadingUpload(false);
        }
    }
    async function saveBookNote(bookId, noteText) {
    setBookNotes((prev) => ({ ...prev, [bookId]: noteText }));

    try {
        await fetch(`http://127.0.0.1:5000/notes/book/${encodeURIComponent(bookId)}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ note: noteText }),
        });
    } catch (err) {
        console.error("Failed to save note:", err);
    }
}
    async function toggleFavorite(book) {
        const isFav = favoriteIds.has(book.id);

        try {
            if (isFav) {
                await fetch(`http://127.0.0.1:5000/favorites/${encodeURIComponent(book.id)}`, {
                    method: "DELETE",
                });
                setFavoriteIds((prev) => {
                    const next = new Set(prev);
                    next.delete(book.id);
                    return next;
                });
            } else {
                await fetch("http://127.0.0.1:5000/favorites", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(book),
                });
                setFavoriteIds((prev) => new Set(prev).add(book.id));
            }
        } catch (err) {
            console.error("Failed to update favorite:", err);
        }
    }

    function BookGrid({ books }) {
        return (
            <div
                style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))",
                    gap: "16px",
                    marginTop: "16px",
                }}
            >
                {books.map((book, idx) => {
                    const isFav = favoriteIds.has(book.id);

                    return (
                        <div
                            key={book.id || idx}
                            onClick={() => setSelectedBook(book)}
                            style={{
                                border: "1px solid #ddd",
                                borderRadius: "8px",
                                padding: "10px",
                                textAlign: "left",
                                cursor: "pointer",
                                position: "relative",
                                transition: "transform 0.15s, box-shadow 0.15s",
                            }}
                            onMouseEnter={(e) => {
                                e.currentTarget.style.transform = "translateY(-3px)";
                                e.currentTarget.style.boxShadow = "0 4px 12px rgba(0,0,0,0.15)";
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.transform = "translateY(0)";
                                e.currentTarget.style.boxShadow = "none";
                            }}
                        >
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    toggleFavorite(book);
                                }}
                                style={{
                                    position: "absolute",
                                    top: "8px",
                                    right: "8px",
                                    background: "rgba(255,255,255,0.9)",
                                    border: "none",
                                    borderRadius: "50%",
                                    width: "28px",
                                    height: "28px",
                                    cursor: "pointer",
                                    fontSize: "16px",
                                }}
                                title={isFav ? "Remove from favorites" : "Add to favorites"}
                            >
                                {isFav ? "❤️" : "🤍"}
                            </button>

                            {book.cover ? (
                                <img
                                    src={book.cover}
                                    alt={book.title}
                                    style={{ width: "100%", borderRadius: "4px" }}
                                />
                            ) : (
                                <div
                                    style={{
                                        width: "100%",
                                        height: "150px",
                                        background: "#eee",
                                        borderRadius: "4px",
                                    }}
                                />
                            )}
                            <h4 style={{ margin: "8px 0 4px", fontSize: "14px" }}>
                                {book.title}
                            </h4>
                            <p style={{ fontSize: "12px", margin: "2px 0" }}>
                                {book.author}
                            </p>
                            <p style={{ fontSize: "11px", color: "#666", margin: "2px 0" }}>
                                {book.genre}
                            </p>

                        </div>
                    );
                })}
            </div>
        );
    }
    function BookModal({ book, onClose }) {
        if (!book) return null;

        const isFav = favoriteIds.has(book.id);

        return (
            <div
                onClick={onClose}
                style={{
                    position: "fixed",
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: "rgba(0,0,0,0.6)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    zIndex: 1000,
                }}
            >
                <div
                    onClick={(e) => e.stopPropagation()}
                    style={{
                        background: "#fff",
                        borderRadius: "10px",
                        padding: "24px",
                        maxWidth: "500px",
                        width: "90%",
                        maxHeight: "80vh",
                        overflowY: "auto",
                        position: "relative",
                    }}
                >
                    <button
                        onClick={onClose}
                        style={{
                            position: "absolute",
                            top: "12px",
                            right: "12px",
                            border: "none",
                            background: "transparent",
                            fontSize: "20px",
                            cursor: "pointer",
                        }}
                    >
                        ✕
                    </button>

                    <div style={{ display: "flex", gap: "16px" }}>
                        {book.cover && (
                            <img
                                src={book.cover}
                                alt={book.title}
                                style={{ width: "120px", borderRadius: "6px" }}
                            />
                        )}
                        <div>
                            <h2 style={{ margin: "0 0 6px" }}>{book.title}</h2>
                            <p style={{ margin: "2px 0", color: "#444" }}>{book.author}</p>
                            <p style={{ margin: "2px 0", color: "#777", fontSize: "13px" }}>
                                {book.genre} • {book.published}
                            </p>
                            <p style={{ margin: "2px 0", color: "#777", fontSize: "13px" }}>
                                {book.pages !== "Unknown" ? `${book.pages} pages` : ""}
                            </p>

                            <button
                                onClick={() => toggleFavorite(book)}
                                style={{
                                    marginTop: "10px",
                                    padding: "6px 14px",
                                    borderRadius: "6px",
                                    border: "none",
                                    background: isFav ? "#eee" : "#6a5cf5",
                                    color: isFav ? "#333" : "#fff",
                                    cursor: "pointer",
                                }}
                            >
                                {isFav ? "❤️ In Favorites" : "🤍 Add to Favorites"}
                            </button>
                        </div>
                    </div>

                    <p style={{ marginTop: "16px", lineHeight: "1.5" }}>
                        {book.description}
                    </p>

                    {book.preview && (
                        <a href={book.preview} target="_blank" rel="noreferrer">
                            View on Google Books →
                        </a>
                    )}
                    <div style={{ marginTop: "20px" }}>
                        <h4 style={{ margin: "0 0 6px", fontSize: "14px" }}>Reader's Note 

                        </h4>
                        <textarea
                            placeholder="Your note..."
                            value={bookNotes[book.id] || ""}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) =>
                                setBookNotes((prev) => ({ ...prev, [book.id]: e.target.value }))
                            }
                            onBlur={(e) => saveBookNote(book.id, e.target.value)}
                            style={{
                                width: "100%",
                                marginTop: "6px",
                                fontSize: "11px",
                                borderRadius: "4px",
                                border: "1px solid #ddd",
                                padding: "4px",
                                resize: "vertical",
                                minHeight: "40px",
                                boxSizing: "border-box",
                            }}
                        />
                    </div>
                </div>
            </div>
        );
    }
            
        

    return (
        <div style={{ maxWidth: "900px", margin: "0 auto", padding: "20px" }}>
            <h1>Book Recommendations</h1>
            <section style={{ marginBottom: "40px" }}>
                <h2>Search by Genre</h2>
                <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                    <input
                    type="text"
                    placeholder="Genre (e.g. thriller, romance, fantasy)"
                    value={genre}
                    onChange={(e) => setGenre(e.target.value)}
                    />
                    <input
                    type="number"
                    placeholder="Year (optional, e.g. 2020)"
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    style={{ width: "160px" }}
                    />
                    <button onClick={handleFilterSearch} disabled={loadingFilter}>
                        {loadingFilter ? "Searching..." : "Search"}
                    </button>
                </div>
                {filterMessage && <p style={{ color: "red" }}>{filterMessage}</p>}
                {filterResults.length > 0 && <BookGrid books={filterResults} />}
            </section>
            <hr />

            <section style={{ marginTop: "40px" }}>
                <h2>Recommended Based on an Uploaded Book</h2>

                <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                    <select
                        value={selectedFile}
                        onChange={(e) => setSelectedFile(e.target.value)}
                    >
                        <option value="">-- Select an uploaded book --</option>
                        {uploadedFiles.map((f) => (
                            <option key={f} value={f}>
                                {f}
                            </option>
                        ))}
                    </select>

                    <button onClick={handleUploadRecommend} disabled={loadingUpload}>
                        {loadingUpload ? "Finding..." : "Get Recommendations"}
                    </button>
                </div>

                {uploadMessage && <p style={{ color: "red" }}>{uploadMessage}</p>}

                {matchedBook && (
                    <p style={{ marginTop: "10px" }}>
                        Based on: <strong>{matchedBook.title}</strong> by{" "}
                        {matchedBook.author} ({matchedBook.genre})
                    </p>
                )}

                {uploadResults.length > 0 && <BookGrid books={uploadResults} />}
            </section>
            <BookModal book={selectedBook} onClose={() => setSelectedBook(null)} />
            
        </div>
    );
}

export default Recommendations;