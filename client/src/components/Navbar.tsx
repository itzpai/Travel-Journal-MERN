import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { PenLine } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const reduceMotion = useReducedMotion();

  const handleLogoutClick = () => setShowLogoutModal(true);
  const cancelLogout = () => setShowLogoutModal(false);
  const confirmLogout = () => {
    logout();
    setShowLogoutModal(false);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (showLogoutModal && e.key === "Enter") {
        confirmLogout();
      }
    };

    if (showLogoutModal) {
      window.addEventListener("keydown", handleKeyDown);
    }

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [showLogoutModal]);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-hairline bg-paper/90 backdrop-blur">
      <nav className="mx-auto flex items-center justify-between px-4 py-3 max-w-[1100px]">
        <Link
          to="/"
          className="whitespace-nowrap font-sans text-base font-semibold tracking-tight text-ink no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:text-lg"
        >
          Travel Journal.
        </Link>

        <div className="flex items-center gap-2 sm:gap-3">
          {user && (
            <Link
              to="/create"
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium text-ink transition-colors hover:bg-hairline/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <PenLine size={15} aria-hidden />
              Write
            </Link>
          )}

          {user ? (
            <div className="flex items-center gap-2 sm:gap-3">
              <span className="hidden text-sm text-ink-muted sm:inline">
                {user.username}
              </span>
              <button
                onClick={handleLogoutClick}
                className="whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium text-ink-muted transition-colors hover:text-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                Log out
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 sm:gap-3">
              <Link
                to="/login"
                className="whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium text-ink transition-colors hover:bg-hairline/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="whitespace-nowrap rounded-md bg-ink px-3.5 py-2 text-sm font-medium text-paper transition-colors hover:bg-ink/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                Register
              </Link>
            </div>
          )}
        </div>
      </nav>
      </header>

      {/* Logout Confirmation Modal */}
      <AnimatePresence>
        {showLogoutModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              className="absolute inset-0 bg-ink/40"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.15 }}
              onClick={cancelLogout}
            />

            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Confirm log out"
              className="relative w-full max-w-sm rounded-xl border border-hairline bg-surface p-6 shadow-xl shadow-ink/10"
              initial={{ opacity: 0, scale: 0.97, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 10 }}
              transition={{ duration: reduceMotion ? 0 : 0.15 }}
            >
              <h3 className="text-lg font-semibold text-ink">Log out?</h3>
              <p className="mt-1 text-sm text-ink-muted">
                You'll need to sign back in to write new stories.
              </p>

              <div className="mt-5 flex gap-3">
                <button
                  onClick={confirmLogout}
                  className="flex-1 rounded-md bg-danger py-2.5 text-sm font-medium text-white transition-colors hover:bg-danger/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  Log out
                </button>
                <button
                  onClick={cancelLogout}
                  className="flex-1 rounded-md border border-hairline py-2.5 text-sm font-medium text-ink transition-colors hover:bg-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  Stay logged in
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
