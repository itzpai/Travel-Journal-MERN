import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, PenLine } from "lucide-react";
import { getEntryById } from "../utils/api";
import { useAuth } from "../context/AuthContext";
import { TravelEntry } from "../types";
import { normalizeAbout, sanitizeEntryHtml } from "../utils/richText";

function formatDate(value?: string): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export default function EntryDetail() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [entry, setEntry] = useState<TravelEntry | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      loadEntry();
    }
  }, [id]);

  const loadEntry = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getEntryById(id!);
      setEntry(data);
    } catch (err) {
      setError("Entry not found");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div aria-busy="true">
        <div className="mb-6 flex items-center justify-between">
          <div className="skeleton h-5 w-20 rounded" />
          <div className="skeleton h-9 w-20 rounded-md" />
        </div>
        <div className="skeleton aspect-[5/2] w-full rounded-xl border border-hairline" />
        <div className="mx-auto max-w-[68ch] pt-10">
          <div className="skeleton mb-3 h-4 w-48 rounded" />
          <div className="skeleton mb-8 h-10 w-2/3 rounded" />
          <div className="skeleton mb-1 h-8 w-full rounded" />
          <div className="skeleton mb-4 h-8 w-full rounded" />
          <div className="skeleton h-8 w-5/6 rounded" />
        </div>
      </div>
    );
  }

  if (error || !entry) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
        <p className="text-lg text-ink-muted">{error || "Entry not found"}</p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center gap-1.5 rounded-md border border-hairline bg-surface px-4 py-2 text-sm font-medium text-ink transition-colors hover:border-accent hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <ArrowLeft size={15} aria-hidden />
          Back to journal
        </Link>
      </div>
    );
  }

  const isOwner = Boolean(user && entry.user._id === user._id);
  const readingHtml = sanitizeEntryHtml(normalizeAbout(entry.about));

  return (
    <article className="mx-auto w-full max-w-[1100px]">
      <div className="mb-6 flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm text-ink-muted transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <ArrowLeft size={15} aria-hidden />
          Journal
        </Link>
        {isOwner && (
          <Link
            to={`/entry/${entry._id}/edit`}
            className="inline-flex items-center gap-1.5 rounded-md border border-hairline bg-surface px-3.5 py-2 text-sm font-medium text-ink transition-colors hover:border-accent hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <PenLine size={15} aria-hidden />
            Edit
          </Link>
        )}
      </div>

      <img
        src={entry.imageUrl}
        alt={entry.name}
        className="aspect-[5/2] w-full rounded-xl border border-hairline object-fit"
      />

      <div className="mx-auto max-w-[68ch] pt-10">
        <div className="flex items-center gap-2 text-sm text-ink-muted">
          <span>{entry.country}</span>
          <span className="text-ink-faint" aria-hidden>
            ·
          </span>
          <span>{entry.user.username}</span>
          {entry.createdAt && (
            <>
              <span className="text-ink-faint" aria-hidden>
                ·
              </span>
              <time dateTime={entry.createdAt}>
                {formatDate(entry.createdAt)}
              </time>
            </>
          )}
        </div>

        <h1 className="mt-3 font-sans text-3xl font-semibold leading-tight tracking-tight text-ink md:text-[34px]">
          {entry.name}
        </h1>

        <div
          className="prose-entry mt-8"
          dangerouslySetInnerHTML={{ __html: readingHtml }}
        />
      </div>
    </article>
  );
}
