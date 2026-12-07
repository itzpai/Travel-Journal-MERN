import { Link } from "react-router-dom";
import { ArrowRight, Trash2 } from "lucide-react";
import { TravelEntry } from "../types";
import { htmlToPlainText } from "../utils/richText";

type FeaturedStoryProps = {
  entry: TravelEntry;
  isOwner: boolean;
  onDelete: (id: string) => void;
};

export default function FeaturedStory({
  entry,
  isOwner,
  onDelete,
}: FeaturedStoryProps) {
  const handleDeleteClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (
      window.confirm(
        `Are you sure you want to delete "${entry.name}"? This cannot be undone.`,
      )
    ) {
      onDelete(entry._id);
    }
  };

  const date = entry.createdAt
    ? new Date(entry.createdAt).toLocaleDateString(undefined, {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : null;

  return (
    <article className="relative">
      <Link
        to={`/entry/${entry._id}`}
        className="group block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
      >
        <div className="overflow-hidden rounded-xl border border-hairline bg-surface">
          <img
            src={entry.imageUrl}
            alt={entry.name}
            className="aspect-5/2 w-full object-cover transition-transform duration-300 group-hover:scale-[1.01]"
          />
        </div>
        <div className="mt-6 max-w-[68ch]">
          <div className="flex items-center gap-2 text-sm text-ink-muted">
            <span>{entry.country}</span>
            <span className="text-ink-faint" aria-hidden>
              ·
            </span>
            <span>{entry.user.username}</span>
            {date && (
              <>
                <span className="text-ink-faint" aria-hidden>
                  ·
                </span>
                <time dateTime={entry.createdAt}>{date}</time>
              </>
            )}
          </div>
          <h2 className="mt-2 font-sans text-3xl font-semibold leading-tight tracking-tight text-ink transition-colors group-hover:text-accent md:text-[34px]">
            {entry.name}
          </h2>
          <p className="mt-3 line-clamp-2 font-serif text-lg leading-relaxed text-ink-muted">
            {htmlToPlainText(entry.about)}
          </p>
          <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-accent transition-colors group-hover:text-accent-ink">
            Read
            <ArrowRight size={14} aria-hidden />
          </span>
        </div>
      </Link>

      {isOwner && (
        <button
          type="button"
          onClick={handleDeleteClick}
          aria-label={`Delete ${entry.name}`}
          title="Delete entry"
          className="absolute right-2 top-2 z-10 rounded-md bg-surface/90 p-2 text-ink-muted transition-colors hover:bg-surface hover:text-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <Trash2 size={16} aria-hidden />
        </button>
      )}
    </article>
  );
}
