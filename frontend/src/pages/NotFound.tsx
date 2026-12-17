import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="py-10 text-center">
      <p className="text-4xl">🕳️</p>
      <h1 className="mt-2">Page not found</h1>
      <p className="mt-1 text-gray-600">Even the black hole couldn't find it.</p>
      <Link to="/" className="btn mt-4">
        Home
      </Link>
    </div>
  );
}
