import { Link } from "react-router-dom";

function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <p className="font-serif text-7xl text-ink">404</p>
      <p className="mt-3 text-sm text-ink-muted">
        This page has wandered off the map.
      </p>
      <Link
        to="/"
        className="mt-6 rounded-md border border-hairline bg-surface px-4 py-2 text-sm font-medium text-ink transition-colors hover:border-accent hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        Back to journal
      </Link>
    </div>
  );
}

export default NotFound;
