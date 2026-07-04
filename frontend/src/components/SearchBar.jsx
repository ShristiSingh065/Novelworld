function SearchBar({ query, setQuery, searchBooks }) {
  return (
    <div className="searchBox">
      <input
        type="text"
        placeholder="Search books, authors, genres..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") searchBooks();
        }}
      />

      <button onClick={searchBooks}>
        🔍 Search
      </button>
    </div>
  );
}

export default SearchBar;