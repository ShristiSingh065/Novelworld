import { BrowserRouter, Routes, Route } from "react-router-dom";

import Home from "./pages/Home";

import BookDetails from "./pages/BookDetails";

import "./App.css";

function App(){

    return(

        <BrowserRouter>

            <Routes>

                <Route

                    path="/"

                    element={<Home/>}

                />

                <Route

                    path="/book"

                    element={<BookDetails/>}

                />

            </Routes>

        </BrowserRouter>

    );

}

export default App;