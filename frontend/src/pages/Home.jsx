import { useState } from "react";
import BookCard from "../components/BookCard";
import { searchBooks } from "../services/api";

function Home() {

    const [query, setQuery] = useState("");

    const [books, setBooks] = useState([]);

    async function handleSearch(){

        if(!query.trim()) return;

        const data = await searchBooks(query);

        setBooks(data);

    }

    return (

        <div className="app">

            <h1>📚 NovelVerse</h1>

            <div className="searchBox">

                <input

                    placeholder="Search books, authors or genres..."

                    value={query}

                    onChange={(e)=>setQuery(e.target.value)}

                    onKeyDown={(e)=>{

                        if(e.key==="Enter") handleSearch();

                    }}

                />

                <button onClick={handleSearch}>

                    Search

                </button>

            </div>

            <div className="books">

                {

                    books.map(book=>

                        <BookCard

                            key={book.id}

                            book={book}

                        />

                    )

                }

            </div>

        </div>

    );

}

export default Home;