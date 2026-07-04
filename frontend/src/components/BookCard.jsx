import { useNavigate } from "react-router-dom";

function BookCard({ book }) {

    const navigate = useNavigate();

    return (

        <div
            className="card"
            onClick={() => navigate("/book", { state: book })}
        >

            {book.cover ? (
                <img src={book.cover} alt={book.title}/>
            ) : (
                <div className="noCover">
                    No Cover
                </div>
            )}

            <h3>{book.title}</h3>

            <p>{book.author}</p>

            <span>{book.genre || "Unknown"}</span>

        </div>

    );
}

export default BookCard;