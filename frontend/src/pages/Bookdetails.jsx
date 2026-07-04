import { useLocation } from "react-router-dom";

function BookDetails(){

    const {state:book}=useLocation();

    if(!book){

        return <h1>Book not found</h1>;

    }

    return(

        <div className="details">

            <img
                src={book.cover}
                alt={book.title}
            />

            <div>

                <h1>{book.title}</h1>

                <h2>{book.author}</h2>

                <p><b>Genre:</b> {book.genre}</p>

                <p><b>Publisher:</b> {book.publisher}</p>

                <p><b>Published:</b> {book.published}</p>

                <p><b>Pages:</b> {book.pages}</p>

                <br/>

                <p>{book.description}</p>

                <br/>

                {book.preview && (

                    <a
                        href={book.preview}
                        target="_blank"
                        rel="noreferrer"
                    >

                        <button>📖 Read Preview</button>

                    </a>

                )}

                <button>
                    🎧 Listen
                </button>

                <button>
                    🖼 Generate AI Scene
                </button>

            </div>

        </div>

    );

}

export default BookDetails;