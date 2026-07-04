const API="http://127.0.0.1:5000";

export async function searchBooks(query){

    const res=await fetch(`${API}/search?q=${encodeURIComponent(query)}`);

    return await res.json();

}

export async function getBookDetails(work){

    const res=await fetch(`${API}/details?work=${encodeURIComponent(work)}`);

    return await res.json();

}