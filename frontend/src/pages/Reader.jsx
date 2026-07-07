import { useLocation } from "react-router-dom";
import { useState, useRef, useEffect } from "react";import { Document, Page, pdfjs } from "react-pdf";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";


pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

function Reader() {

    const { state } = useLocation();

    const [numPages, setNumPages] = useState(null);
    const [pageNumber, setPageNumber] = useState(1);
    const [fromPage, setFromPage] = useState(1);
    const [toPage, setToPage] = useState(1);
    const [loadingAudio, setLoadingAudio] = useState(false);
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [isPaused, setIsPaused] = useState(false);
    const [ttsError, setTtsError] = useState("");
    const [note, setNote] = useState("");
    const utteranceRef = useRef(null);
    const [pageForImage, setPageForImage] = useState(1);
    const [generatedImage, setGeneratedImage] = useState(null);
    const [imgLoading, setImgLoading] = useState(false);
    const [imgError, setImgError] = useState("");
    const [showImageModal, setShowImageModal] = useState(false);
    const pdfUrl = `http://127.0.0.1:5000/pdf/${encodeURIComponent(state?.filename)}`;
    useEffect(() => {
    if (!state?.filename) return;

    fetch(`http://127.0.0.1:5000/notes/pdf/${encodeURIComponent(state.filename)}`)
        .then((res) => res.json())
        .then((data) => setNote(data.note || ""))
        .catch((err) => console.error("Failed to load note:", err));
}, [state?.filename]);

    function onDocumentLoadSuccess({ numPages }) {
        setNumPages(numPages);
        setToPage(numPages);
    }
        async function handleListen() {
        setTtsError("");

        if (!state?.filename) {
            setTtsError("No file loaded.");
            return;
        }

        if (fromPage < 1 || toPage < fromPage) {
            setTtsError("Enter a valid page range.");
            return;
        }

        setLoadingAudio(true);

        try {
            const res = await fetch(
                `http://127.0.0.1:5000/extract-text?filename=${encodeURIComponent(
                    state.filename
                )}&from=${fromPage}&to=${toPage}`
            );

            const data = await res.json();

            if (!res.ok) {
                setTtsError(data.error || "Failed to extract text");
                setLoadingAudio(false);
                return;
            }

            if (!data.text || !data.text.trim()) {
                setTtsError(data.warning || "No readable text found on these pages.");
                setLoadingAudio(false);
                return;
            }

            speakText(data.text);
        } catch (err) {
            console.error(err);
            setTtsError("Could not reach the server.");
        } finally {
            setLoadingAudio(false);
        }
    }

    function speakText(text) {
        window.speechSynthesis.cancel();

        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 1;
        utterance.pitch = 1;

        utterance.onstart = () => {
            setIsSpeaking(true);
            setIsPaused(false);
        };

        utterance.onend = () => {
            setIsSpeaking(false);
            setIsPaused(false);
        };

        utterance.onerror = () => {
            setIsSpeaking(false);
            setIsPaused(false);
            setTtsError("Something went wrong during playback.");
        };

        utteranceRef.current = utterance;
        window.speechSynthesis.speak(utterance);
    }

    function pauseSpeech() {
        window.speechSynthesis.pause();
        setIsPaused(true);
    }

    function resumeSpeech() {
        window.speechSynthesis.resume();
        setIsPaused(false);
    }

    function stopSpeech() {
        window.speechSynthesis.cancel();
        setIsSpeaking(false);
        setIsPaused(false);
    }
    async function saveNote(text) {
        if (!state?.filename) return;
        try {
            await fetch(
                `http://127.0.0.1:5000/notes/pdf/${encodeURIComponent(state.filename)}`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ note: text }),
                }
            );
        } catch (err) {
            console.error("Failed to save note:", err);
        }
    }
    async function handleGenerateImage() {
        setImgError("");
        setGeneratedImage(null);
        if (!state?.filename) {
            setImgError("No file loaded.");
            return;
        }
        if (!pageForImage || pageForImage < 1) {
            setImgError("Enter a valid page number.");
            return;
        }
        setImgLoading(true);
        try {
            const res = await fetch(
                `http://127.0.0.1:5000/generate-image?filename=${encodeURIComponent(
                    state.filename
                )}&page=${pageForImage}`
            );
            const data = await res.json();
            if (!res.ok) {
                setImgError(data.error || "Failed to generate image.");
            } else {
                setGeneratedImage(data.image);
                setShowImageModal(true);
            }
        } catch (err) {
            console.error(err);
            setImgError("Could not reach the server.");
        } finally {
            setImgLoading(false);
        }
    }

    return (
        <div
            style={{
                textAlign:"center",
                padding:"20px"
            }}
        >

            <h1> NovelWorld Reader</h1>

            <Document
                file={pdfUrl}
                onLoadSuccess={onDocumentLoadSuccess}
            >
                <Page pageNumber={pageNumber} />
            </Document>

            <br/>

            <button
                disabled={pageNumber <= 1}
                onClick={() =>
                    setPageNumber(pageNumber - 1)
                }
            >
                Previous
            </button>

            <span
                style={{
                    margin:"0 20px"
                }}
            >
                Page {pageNumber} of {numPages}
            </span>

            <button
                disabled={pageNumber >= numPages}
                onClick={() =>
                    setPageNumber(pageNumber + 1)
                }
            >
                Next
            </button>
            <hr style={{ margin: "30px 0" }} />

            <h3> Listen to Pages</h3>

            <div style={{ display: "flex", justifyContent: "center", gap: "10px", alignItems: "center" }}>
                <label>
                    From:
                    <input
                        type="number"
                        min="1"
                        max={numPages || 1}
                        value={fromPage}
                        onChange={(e) => setFromPage(Number(e.target.value))}
                        style={{ width: "60px", marginLeft: "5px" }}
                    />
                </label>

                <label>
                    To:
                    <input
                        type="number"
                        min="1"
                        max={numPages || 1}
                        value={toPage}
                        onChange={(e) => setToPage(Number(e.target.value))}
                        style={{ width: "60px", marginLeft: "5px" }}
                    />
                </label>

                <button onClick={handleListen} disabled={loadingAudio || isSpeaking}>
                    {loadingAudio ? "Loading..." : "▶ Listen"}
                </button>

                {isSpeaking && !isPaused && (
                    <button onClick={pauseSpeech}>⏸ Pause</button>
                )}

                {isSpeaking && isPaused && (
                    <button onClick={resumeSpeech}>▶ Resume</button>
                )}

                {isSpeaking && (
                    <button onClick={stopSpeech}>⏹ Stop</button>
                )}
            </div>
            <hr style={{ margin: "30px 0" }} />
            <h3> Reader's Notes</h3>
            <textarea
            placeholder="Jot down your thoughts about this book..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
            onBlur={(e) => saveNote(e.target.value)}
            style={{
                width: "100%",
                maxWidth: "600px",
                minHeight: "120px",
                padding: "10px",
                borderRadius: "6px",
                border: "1px solid #ccc",
                fontSize: "14px",
                boxSizing: "border-box",
                }}
            />
            <hr style={{ margin: "30px 0" }} />
            <h3> Visualize a Page</h3>
            <div style={{ display: "flex", justifyContent: "center", gap: "10px", alignItems: "center" }}>
                <label>
                    Page:
                    <input
                    type="number"
                    min="1"
                    max={numPages || 1}
                    value={pageForImage}
                    onChange={(e) => setPageForImage(Number(e.target.value))}
                    style={{ width: "60px", marginLeft: "5px" }}
                    />
                    </label>
                    <button onClick={handleGenerateImage} disabled={imgLoading}>
                        {imgLoading ? "Generating..." : " Generate Image"}
                        </button>
            </div>
            {imgError && (
                <p style={{ color: "red", marginTop: "10px" }}>{imgError}</p>
                )}
                {showImageModal && generatedImage && (
                    <div
                    onClick={() => setShowImageModal(false)}
                    style={{
                        position: "fixed",
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        background: "rgba(0,0,0,0.7)",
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
                padding: "20px",
                maxWidth: "90%",
                maxHeight: "90vh",
                overflowY: "auto",
                position: "relative",
            }}
        >
            <button
                onClick={() => setShowImageModal(false)}
                style={{
                    position: "absolute",
                    top: "10px",
                    right: "10px",
                    border: "none",
                    background: "transparent",
                    fontSize: "20px",
                    cursor: "pointer",
                }}
            >
                ✕
            </button>
            <img
                src={generatedImage}
                alt={`Page ${pageForImage} illustration`}
                style={{ maxWidth: "100%", borderRadius: "8px", display: "block" }}
            />
            <p style={{ marginTop: "10px", color: "#666" }}>
                Illustration for page {pageForImage}
            </p>
        </div>
    </div>
)}
            {ttsError && (
                <p style={{ color: "red", marginTop: "10px" }}>{ttsError}</p>
            )}
        </div>
    );
}

export default Reader;