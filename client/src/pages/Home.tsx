import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { PenLine } from "lucide-react";
import { getAllEntries, deleteEntry } from "../utils/api";
import { useAuth } from "../context/AuthContext";
import FeaturedStory from "../components/FeaturedStory";
import EntryRow from "../components/EntryRow";
import { TravelEntry } from "../types";

export default function Home() {
  const [entries, setEntries] = useState<TravelEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();

  useEffect(() => {
    loadEntries();
  }, []);

  const loadEntries = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getAllEntries();
      setEntries(data);
    } catch (err) {
      setError("Failed to load travel entries");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteEntry(id);
      setEntries(entries.filter((entry) => entry._id !== id));
    } catch (err) {
      alert("Failed to delete entry");
    }
  };

  if (loading) {
    return (
      <div aria-busy="true">
        <div className="skeleton aspect-[5/2] w-full rounded-xl border border-hairline" />
        <div className="mt-6 max-w-[68ch]">
          <div className="skeleton mb-2 h-4 w-48 rounded" />
          <div className="skeleton mb-3 h-9 w-2/3 rounded" />
          <div className="skeleton mb-1 h-7 w-full rounded" />
          <div className="skeleton h-7 w-2/3 rounded" />
          <div className="skeleton mt-4 h-4 w-14 rounded" />
        </div>
        <div className="mt-12 border-t border-hairline pt-2">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="flex items-center gap-4 border-b border-hairline py-4 sm:gap-5"
            >
              <div className="skeleton h-20 w-20 shrink-0 rounded-lg border border-hairline sm:h-24 sm:w-24" />
              <div className="min-w-0 flex-1">
                <div className="skeleton mb-1.5 h-5 w-1/3 rounded" />
                <div className="skeleton mb-1.5 h-4 w-3/4 rounded" />
                <div className="skeleton h-3 w-1/4 rounded" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-100 text-center">
        <p className="text-ink-muted text-lg">{error}</p>
        <p className="text-ink-faint text-sm mt-2">
          Please check your connection and try again
        </p>
      </div>
    );
  }

  if (entries.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-100 text-center">
        <h2 className="font-serif text-2xl text-ink">No entries yet.</h2>
        <p className="mt-2 text-sm text-ink-muted">Write the first one.</p>
        <Link
          to="/create"
          className="mt-6 inline-flex items-center gap-1.5 rounded-md bg-ink px-4 py-2.5 text-sm font-medium text-paper transition-colors hover:bg-ink/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <PenLine size={15} aria-hidden />
          Write an entry
        </Link>
      </div>
    );
  }

  const [featured, ...rest] = entries;

  return (
    <main>
      <FeaturedStory
        entry={featured}
        isOwner={Boolean(user && featured.user._id === user._id)}
        onDelete={handleDelete}
      />

      {rest.length > 0 && (
        <div className="mt-12 border-t border-hairline">
          {rest.map((entry) => (
            <EntryRow
              key={entry._id}
              entry={entry}
              isOwner={Boolean(user && entry.user._id === user._id)}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}
    </main>
  );
}
