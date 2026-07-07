import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Link } from "react-router-dom";

function Home() {
    const [file, setFile] = useState(null);
    const navigate = useNavigate();
    async function uploadPDF() {
        if (!file) {
            alert("Choose a PDF first");
            return;
        }

        const formData = new FormData();
        formData.append("file", file);

        const res = await fetch("http://127.0.0.1:5000/upload", {
            method: "POST",
            body: formData,
        });

        const data = await res.json();

        if (res.ok) {
            navigate("/reader", {
                state: {
                    filename: data.filename,
                },
            });
        } else {
            alert(data.error);
        }
    }

    return (
        <div className="home">
            <div className="home-card">
                <h1>NovelWorld AI</h1>
                <h2>Upload your PDF</h2>

                <div className="home-file-row">
                    <input
                        type="file"
                        accept=".pdf"
                        onChange={(e) => setFile(e.target.files[0])}
                    />
                </div>

                <div className="home-actions">
                    <button className="btn btn-primary btn-block" onClick={uploadPDF}>
                        Upload PDF
                    </button>

                    <div className="home-divider">or</div>

                    <Link to="/recommendations">
                        <button className="btn btn-secondary btn-block">
                            Browse Recommendations
                        </button>
                    </Link>
                </div>
            </div>
        </div>
    );
}

export default Home;