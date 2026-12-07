import { Link } from "react-router-dom";
import { Trash2 } from "lucide-react";
import { TravelEntry } from "../types";
import { htmlToPlainText } from "../utils/richText";

type EntryRowProps = {
  entry: TravelEntry;
  isOwner: boolean;
  onDelete: (id: string) => void;
};

export default function EntryRow({ entry, isOwner, onDelete }: EntryRowProps) {
  const handleDeleteClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (
      window.confirm(`Are you sure you want to delete "${entry.name}"? This cannot be undone.`)
    ) {
      onDelete(entry._id);
    }
  };

  const date = entry.createdAt
    ? new Date(entry.createdAt).toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : null;

  return (
    <article className="relative">
      <Link
        to={`/entry/${entry._id}`}
        className="group flex items-center gap-4 py-4 pr-12 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:gap-5"
      >
        <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-hairline bg-surface sm:h-24 sm:w-24">
          <img
            src={entry.imageUrl}
            alt={entry.name}
            className="h-full w-full object-cover"
          />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-sans text-[17px] font-semibold leading-snug text-ink transition-colors group-hover:text-accent">
            {entry.name}
          </h2>
          <p className="mt-1 truncate text-sm text-ink-muted">
            {htmlToPlainText(entry.about)}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ink-faint">
            <span>{entry.country}</span>
            {date && (
              <>
                <span aria-hidden>·</span>
                <time dateTime={entry.createdAt} className="whitespace-nowrap">
                  {date}
                </time>
              </>
            )}
            <span aria-hidden>·</span>
            <span>{entry.user.username}</span>
          </div>
        </div>
      </Link>

      {isOwner && (
        <button
          type="button"
          onClick={handleDeleteClick}
          aria-label={`Delete ${entry.name}`}
          title="Delete entry"
          className="absolute right-0 top-1/2 z-10 -translate-y-1/2 rounded-md p-2 text-ink-faint transition-colors hover:bg-danger/5 hover:text-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <Trash2 size={16} aria-hidden />
        </button>
      )}
    </article>
  );
}
