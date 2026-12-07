import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useEditor } from "@tiptap/react";
import type { Editor as TiptapEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Placeholder } from "@tiptap/extensions";
import { ArrowLeft, MapPin } from "lucide-react";
import { createEntry, getEntryById, updateEntry } from "../utils/api";
import { entrySchema } from "../validations/schemas";
import { useAuth } from "../context/AuthContext";
import { TravelEntry } from "../types";
import {
  htmlToPlainText,
  normalizeAbout,
  sanitizeEntryHtml,
} from "../utils/richText";
import {
  clearDraft,
  draftKeyFor,
  readDraft,
  snapshotOf,
  useDraftBackup,
  writeDraft,
  type DraftValues,
  type EditorDraft,
} from "../hooks/useDraftBackup";
import CoverDropzone from "../components/editor/CoverDropzone";
import RichTextEditor from "../components/editor/RichTextEditor";
import {
  EntryImage,
  uploadInlineImage,
} from "../components/editor/imageUpload";

type FieldErrors = Partial<Record<"name" | "country" | "about" | "imageUrl", string>>;
type LoadError = null | "not-found" | "forbidden";

function getEditorHtml(editor: TiptapEditor | null, fallback = ""): string {
  if (!editor) return fallback;
  // getHTML throws before the ProseMirror view is mounted — fall back.
  try {
    return editor.getHTML();
  } catch {
    return fallback;
  }
}

function safeSetContent(editor: TiptapEditor | null, html: string): void {
  // setContent throws before the ProseMirror view is mounted — skip.
  try {
    editor?.commands.setContent(html);
  } catch {
    // Ignore.
  }
}

export default function Editor() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isEdit = Boolean(id);
  const draftKey = draftKeyFor(id);

  const [entry, setEntry] = useState<TravelEntry | null>(null);
  const [entryLoaded, setEntryLoaded] = useState(false);
  const [loadError, setLoadError] = useState<LoadError>(null);
  const [name, setName] = useState("");
  const [country, setCountry] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [coverUploading, setCoverUploading] = useState(false);
  const [inlineUploading, setInlineUploading] = useState(0);
  const [publishing, setPublishing] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [editorError, setEditorError] = useState<string | null>(null);
  const [draftRecovered, setDraftRecovered] = useState(false);

  const nameRef = useRef(name);
  nameRef.current = name;
  const countryRef = useRef(country);
  countryRef.current = country;
  const imageUrlRef = useRef(imageUrl);
  imageUrlRef.current = imageUrl;
  const editorRef = useRef<TiptapEditor | null>(null);
  const baselineRef = useRef(snapshotOf({}));
  const baselineSetRef = useRef(false);
  const publishedRef = useRef(false);
  const loadedRef = useRef(false);
  const pendingEditRef = useRef<string | null>(null);
  const hydratedRef = useRef(false);

  const onImageError = useCallback(
    (message: string) => setEditorError(message),
    [],
  );
  const onInlineCount = useCallback(
    (delta: 1 | -1) => setInlineUploading((count) => Math.max(0, count + delta)),
    [],
  );

  const editor = useEditor({
    immediatelyRender: true,
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
      EntryImage,
      Placeholder.configure({ placeholder: "Tell the story…" }),
    ],
    content: "",
    editorProps: {
      attributes: { class: "prose-entry" },
      handlePaste: (view, event) => {
        const files = Array.from(event.clipboardData?.files ?? []).filter(
          (file) => file.type.startsWith("image/"),
        );
        if (!files.length) return false;
        event.preventDefault();
        files.forEach((file) =>
          uploadInlineImage(view, file, {
            onError: onImageError,
            onCountChange: onInlineCount,
          }),
        );
        return true;
      },
      handleDrop: (view, event, _slice, moved) => {
        if (moved) return false;
        const files = Array.from(event.dataTransfer?.files ?? []).filter(
          (file) => file.type.startsWith("image/"),
        );
        if (!files.length) return false;
        event.preventDefault();
        const coords = view.posAtCoords({
          left: event.clientX,
          top: event.clientY,
        });
        files.forEach((file) =>
          uploadInlineImage(view, file, {
            insertAt: coords?.pos,
            onError: onImageError,
            onCountChange: onInlineCount,
          }),
        );
        return true;
      },
    },
  });

  useEffect(() => {
    editorRef.current = editor;
    // Create mode: once (and only once) the editor is mounted, treat the
    // pristine document as the clean baseline so an untouched editor is not
    // considered dirty (a fresh doc serializes to "<p></p>").
    if (editor && !isEdit && !baselineSetRef.current) {
      baselineSetRef.current = true;
      baselineRef.current = snapshotOf({
        name: nameRef.current.trim(),
        country: countryRef.current.trim(),
        about: getEditorHtml(editor),
        imageUrl: imageUrlRef.current,
      });
    }
  }, [editor, isEdit]);

  const ready = !isEdit || (entryLoaded && !loadError);
  const readyRef = useRef(ready);
  readyRef.current = ready;

  const getValues = useCallback((): DraftValues => {
    return {
      name: nameRef.current.trim(),
      country: countryRef.current.trim(),
      about: getEditorHtml(editorRef.current),
      imageUrl: imageUrlRef.current,
    };
  }, []);

  const isDirty = useCallback(
    () => snapshotOf(getValues()) !== baselineRef.current,
    [getValues],
  );

  const { schedule: scheduleDraft, cancel: cancelDraft } = useDraftBackup({
    key: draftKey,
    enabled: useCallback(
      () => readyRef.current && !publishedRef.current,
      [],
    ),
    isDirty,
    getValues,
  });

  // Schedule a draft write whenever form values change.
  useEffect(() => {
    scheduleDraft();
  }, [name, country, imageUrl, scheduleDraft]);

  useEffect(() => {
    if (!editor) return;
    const onUpdate = () => scheduleDraft();
    editor.on("update", onUpdate);
    return () => {
      editor.off("update", onUpdate);
    };
  }, [editor, scheduleDraft]);

  const applyDraft = useCallback(
    (draft: EditorDraft) => {
      setName(draft.name);
      setCountry(draft.country);
      setImageUrl(draft.imageUrl);
      safeSetContent(editorRef.current, sanitizeEntryHtml(draft.about));
      setDraftRecovered(true);
    },
    [],
  );

  // Create mode: offer a recovered "new entry" draft on mount.
  useEffect(() => {
    if (isEdit || !editor) return;
    const draft = readDraft(draftKey);
    if (!draft) return;
    const hasContent = Boolean(
      draft.name ||
        draft.country ||
        draft.imageUrl ||
        htmlToPlainText(draft.about),
    );
    if (!hasContent) {
      clearDraft(draftKey);
      return;
    }
    applyDraft(draft);
  }, [isEdit, editor, draftKey, applyDraft]);

  // Edit mode: load entry and verify ownership. Field values are stored in a
  // pending ref and hydrated AFTER the editor view mounts (next effect).
  useEffect(() => {
    if (!isEdit || !id || loadedRef.current) return;
    loadedRef.current = true;
    let cancelled = false;
    (async () => {
      try {
        const data = await getEntryById(id);
        if (cancelled) return;
        if (!user || data.user._id !== user._id) {
          setLoadError("forbidden");
          setEntryLoaded(true);
          return;
        }
        setEntry(data);
        setName(data.name);
        setCountry(data.country);
        setImageUrl(data.imageUrl);
        pendingEditRef.current = sanitizeEntryHtml(normalizeAbout(data.about));
        setEntryLoaded(true);
      } catch {
        if (!cancelled) {
          setLoadError("not-found");
          setEntryLoaded(true);
        }
      }
    })();
    return () => {
      cancelled = true;
      // Allow the StrictMode remount to fetch again.
      loadedRef.current = false;
    };
  }, [isEdit, id, user]);

  // Hydrate the editor once it is mounted: apply entry content, set the
  // clean baseline, then offer a newer local draft if one exists.
  useEffect(() => {
    if (!editor || !isEdit || !entryLoaded || hydratedRef.current) return;
    const pending = pendingEditRef.current;
    if (pending == null) return;
    hydratedRef.current = true;
    pendingEditRef.current = null;

    try {
      safeSetContent(editor, pending);
    } catch {
      // View not ready yet — content stays empty rather than crashing.
    }
    baselineRef.current = snapshotOf({
      name: nameRef.current,
      country: countryRef.current,
      about: getEditorHtml(editor, pending),
      imageUrl: imageUrlRef.current,
    });

    const draft = readDraft(draftKey);
    if (!draft) return;
    const entryUpdatedAt = entry?.updatedAt ? Date.parse(entry.updatedAt) : 0;
    const draftIsNewer =
      draft.savedAt > 0 &&
      draft.savedAt > (Number.isNaN(entryUpdatedAt) ? 0 : entryUpdatedAt);
    const hasContent = Boolean(
      draft.name || draft.country || draft.imageUrl || htmlToPlainText(draft.about),
    );
    if (draftIsNewer && hasContent && snapshotOf(draft) !== baselineRef.current) {
      applyDraft(draft);
    } else {
      clearDraft(draftKey);
    }
  }, [editor, isEdit, entryLoaded, entry, draftKey, applyDraft]);

  const discardDraft = useCallback(() => {
    cancelDraft();
    clearDraft(draftKey);
    setDraftRecovered(false);
    const base = entry
      ? {
          name: entry.name,
          country: entry.country,
          about: sanitizeEntryHtml(normalizeAbout(entry.about)),
          imageUrl: entry.imageUrl,
        }
      : { name: "", country: "", about: "", imageUrl: "" };
    setName(base.name);
    setCountry(base.country);
    setImageUrl(base.imageUrl);
    safeSetContent(editorRef.current, base.about);
    baselineRef.current = snapshotOf({
      ...base,
      about: getEditorHtml(editorRef.current, base.about),
    });
  }, [cancelDraft, draftKey, entry]);

  // Warn + flush the draft before a hard refresh / tab close while dirty.
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (!isDirty()) return;
      writeDraft(draftKey, getValues());
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [draftKey, isDirty, getValues]);

  const onPublish = async () => {
    if (!editor) return;
    setApiError(null);

    const html = editor.getHTML();
    const values = {
      name: name.trim(),
      country: country.trim(),
      about: html,
      imageUrl,
    };

    const parsed = entrySchema.safeParse(values);
    if (!parsed.success || editor.isEmpty) {
      const errors: FieldErrors = {};
      if (!parsed.success) {
        for (const issue of parsed.error.issues) {
          const key = String(issue.path[0]) as keyof FieldErrors;
          if (!errors[key]) errors[key] = issue.message;
        }
      }
      if (editor.isEmpty) {
        errors.about = errors.about ?? "Write something before publishing.";
      }
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});

    if (coverUploading || inlineUploading > 0) {
      setApiError("Please wait for images to finish uploading.");
      return;
    }

    setPublishing(true);
    try {
      const saved =
        isEdit && id
          ? await updateEntry(id, parsed.data)
          : await createEntry(parsed.data);
      publishedRef.current = true;
      cancelDraft();
      clearDraft(draftKey);
      navigate(`/entry/${saved._id}`);
    } catch (err: any) {
      if (err.response?.status === 403) {
        setApiError("Not your entry — you can only edit your own stories.");
      } else {
        setApiError(
          err.response?.data?.message ||
            err.message ||
            "Failed to publish. Please try again.",
        );
      }
    } finally {
      setPublishing(false);
    }
  };

  const clearFieldError = (key: keyof FieldErrors) =>
    setFieldErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));

  if (isEdit && loadError) {
    const message =
      loadError === "forbidden"
        ? "Not your entry — you can only edit your own stories."
        : "This entry does not exist (or was deleted).";
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
        <p className="text-lg text-ink-muted">{message}</p>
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

  if (isEdit && !entryLoaded) {
    return (
      <div className="mx-auto w-full max-w-[720px]" aria-busy="true">
        <div className="skeleton mb-8 h-5 w-20 rounded" />
        <div className="skeleton mb-8 aspect-[16/9] w-full rounded-xl border border-hairline" />
        <div className="skeleton mb-6 h-10 w-2/3 rounded" />
        <div className="skeleton mb-10 h-5 w-48 rounded" />
        <div className="skeleton h-48 rounded-lg" />
        <div className="mt-10 flex items-center justify-between gap-4 border-t border-hairline pt-6">
          <div className="skeleton h-3 w-48 rounded" />
          <div className="skeleton h-10 w-24 rounded-md" />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[720px]">
      <Link
        to="/"
        className="mb-8 inline-flex items-center gap-1.5 text-sm text-ink-muted transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <ArrowLeft size={15} aria-hidden />
        Journal
      </Link>

      {draftRecovered && (
        <div className="mb-8 flex items-center justify-between gap-4 rounded-lg border border-hairline bg-surface px-4 py-3 text-sm">
          <span className="text-ink-muted">
            Recovered an unsaved draft from this browser.
          </span>
          <button
            type="button"
            onClick={discardDraft}
            className="font-medium text-danger hover:underline focus-visible:outline-2 focus-visible:outline-accent"
          >
            Discard
          </button>
        </div>
      )}

      <CoverDropzone
        value={imageUrl}
        onChange={(url) => {
          setImageUrl(url);
          clearFieldError("imageUrl");
        }}
        onUploadingChange={setCoverUploading}
        requiredError={fieldErrors.imageUrl ?? null}
      />

      <div className="mb-6">
        <input
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            clearFieldError("name");
          }}
          placeholder="Name this place…"
          aria-label="Entry name"
          maxLength={80}
          className="w-full bg-transparent font-sans text-[32px] font-semibold leading-tight tracking-tight text-ink placeholder:text-ink-faint focus:outline-none"
        />
        <div className="mt-1 flex justify-end">
          {name.length > 60 && (
            <span className="text-xs text-ink-faint">{name.length}/80</span>
          )}
        </div>
        {fieldErrors.name && (
          <p className="text-xs text-danger" role="alert">
            {fieldErrors.name}
          </p>
        )}
      </div>

      <div className="mb-10">
        <div className="flex items-center gap-1.5 text-sm">
          <MapPin size={14} className="text-ink-faint" aria-hidden />
          <input
            value={country}
            onChange={(e) => {
              setCountry(e.target.value);
              clearFieldError("country");
            }}
            placeholder="Country"
            aria-label="Country"
            maxLength={50}
            className="w-44 border-b border-transparent bg-transparent py-0.5 text-ink-muted transition-colors placeholder:text-ink-faint focus:border-accent focus:text-ink focus:outline-none"
          />
        </div>
        {fieldErrors.country && (
          <p className="mt-1 text-xs text-danger" role="alert">
            {fieldErrors.country}
          </p>
        )}
      </div>

      <RichTextEditor
        editor={editor}
        onPickImage={(file) => {
          if (!editor) return;
          uploadInlineImage(editor.view, file, {
            insertAt: editor.state.selection.from,
            onError: onImageError,
            onCountChange: onInlineCount,
          });
        }}
        error={editorError ?? fieldErrors.about ?? null}
        onDismissError={() => {
          setEditorError(null);
          clearFieldError("about");
        }}
      />

      {apiError && (
        <div
          className="mt-6 rounded-md border border-danger/25 bg-danger/5 px-4 py-3 text-sm text-danger"
          role="alert"
        >
          {apiError}
        </div>
      )}

      <div className="mt-10 flex items-center justify-between gap-4 border-t border-hairline pt-6">
        <p className="text-xs text-ink-faint">
          Drafts save to this browser as you write.
        </p>
        <button
          type="button"
          onClick={onPublish}
          disabled={publishing || coverUploading || inlineUploading > 0}
          className="rounded-md bg-ink px-6 py-2.5 text-sm font-medium text-paper transition-colors hover:bg-ink/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-50"
        >
          {publishing ? "Publishing…" : "Publish"}
        </button>
      </div>
    </div>
  );
}
