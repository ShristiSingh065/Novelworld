import { BrowserRouter, Routes, Route } from "react-router-dom";

import Home from "./pages/Home";
import Reader from "./pages/Reader";
import Recommendations from "./pages/Recommendations";

import "./App.css";

function App(){
    return(
        <BrowserRouter>
            <Routes>

                <Route path="/" element={<Home/>}
                />

                <Route path="/reader" element={<Reader/>}
                />
                <Route path="/recommendations" element={<Recommendations />} />

                
            </Routes>
        </BrowserRouter>

    )

}
export default App;