import { Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import Community from "./pages/Community";
import CustomGamePage from "./pages/CustomGamePage";
import Home from "./pages/Home";
import Leaderboard from "./pages/Leaderboard";
import Login from "./pages/Login";
import Modes from "./pages/Modes";
import NewCustomGame from "./pages/NewCustomGame";
import NotFound from "./pages/NotFound";
import Play from "./pages/Play";
import Profile from "./pages/Profile";
import Register from "./pages/Register";
import SessionView from "./pages/SessionView";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="play" element={<Navigate to="/play/classic" replace />} />
        <Route path="play/custom/:customId" element={<Play />} />
        <Route path="play/:mode" element={<Play />} />
        <Route path="modes" element={<Modes />} />
        <Route path="leaderboard" element={<Leaderboard />} />
        <Route path="community" element={<Community />} />
        <Route path="community/new" element={<NewCustomGame />} />
        <Route path="community/:id" element={<CustomGamePage />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route path="u/:username" element={<Profile />} />
        <Route path="games/:id" element={<SessionView />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
