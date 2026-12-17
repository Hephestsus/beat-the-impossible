import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

const link = ({ isActive }: { isActive: boolean }) => (isActive ? "font-bold no-underline" : "no-underline hover:underline");

export default function Layout() {
  const { user, logout } = useAuth();
  return (
    <div className="mx-auto flex min-h-screen max-w-3xl flex-col px-3">
      <header className="flex flex-wrap items-baseline gap-x-4 gap-y-1 border-b border-gray-300 py-3">
        <NavLink to="/" className="mr-2 text-lg font-bold no-underline">
          🪨 Beat The Impossible
        </NavLink>
        <nav className="flex flex-wrap gap-x-3 gap-y-1 text-sm">
          <NavLink to="/" end className={link}>Home</NavLink>
          <span className="text-gray-300">|</span>
          <NavLink to="/play" className={link}>Play</NavLink>
          <span className="text-gray-300">|</span>
          <NavLink to="/modes" className={link}>Game Modes</NavLink>
          <span className="text-gray-300">|</span>
          <NavLink to="/leaderboard" className={link}>Leaderboard</NavLink>
          <span className="text-gray-300">|</span>
          <NavLink to="/community" className={link}>Community</NavLink>
          <span className="text-gray-300">|</span>
          {user ? (
            <>
              <NavLink to={`/u/${user.username}`} className={link}>{user.username}</NavLink>
              <button onClick={logout} className="cursor-pointer text-gray-500 hover:underline">logout</button>
            </>
          ) : (
            <NavLink to="/login" className={link}>Login</NavLink>
          )}
        </nav>
      </header>
      <main className="flex-1 py-5">
        <Outlet />
      </main>
      <footer className="border-t border-gray-300 py-3 text-xs text-gray-500">
        A small word game. The AI judge is sometimes wrong — that's half the fun.
      </footer>
    </div>
  );
}
