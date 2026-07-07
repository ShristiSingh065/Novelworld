const API = "http://127.0.0.1:5000";

export async function searchBooks(query) {

    try {

        console.log("Searching:", query);

        const res = await fetch(
            `${API}/search?q=${encodeURIComponent(query)}`
        );

        console.log("Response:", res);

        if (!res.ok) {
            throw new Error("HTTP Error: " + res.status);
        }

        const data = await res.json();

        console.log("Books:", data);

        return data;

    } catch (err) {

        console.error("Search Error:", err);

        alert(err);

        return [];

    }

}

export async function getBookDetails(work) {

    const res = await fetch(
        `${API}/details?work=${encodeURIComponent(work)}`
    );

    return await res.json();

}