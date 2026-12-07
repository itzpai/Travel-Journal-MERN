import { useCallback, useEffect, useRef } from "react";

export type EditorDraft = {
  name: string;
  country: string;
  about: string;
  imageUrl: string;
  savedAt: number;
};

export type DraftValues = Omit<EditorDraft, "savedAt">;

export const draftKeyFor = (entryId?: string | null): string =>
  entryId ? `draft:${entryId}` : "draft:new";

export function readDraft(key: string): EditorDraft | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<EditorDraft> | null;
    if (!parsed || typeof parsed !== "object") return null;
    return {
      name: typeof parsed.name === "string" ? parsed.name : "",
      country: typeof parsed.country === "string" ? parsed.country : "",
      about: typeof parsed.about === "string" ? parsed.about : "",
      imageUrl: typeof parsed.imageUrl === "string" ? parsed.imageUrl : "",
      savedAt: typeof parsed.savedAt === "number" ? parsed.savedAt : 0,
    };
  } catch {
    return null;
  }
}

export function writeDraft(key: string, values: DraftValues): void {
  try {
    localStorage.setItem(
      key,
      JSON.stringify({ ...values, savedAt: Date.now() } satisfies EditorDraft),
    );
  } catch {
    // Storage full or unavailable — draft backup is best-effort.
  }
}

export function clearDraft(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // Ignore.
  }
}

export function snapshotOf(values: Partial<DraftValues>): string {
  return JSON.stringify({
    name: (values.name ?? "").trim(),
    country: (values.country ?? "").trim(),
    about: values.about ?? "",
    imageUrl: values.imageUrl ?? "",
  });
}

/**
 * Debounced localStorage draft backup. Call `schedule()` whenever any editor
 * value changes; the snapshot is written `delay` ms later if still dirty.
 * Only writes while `enabled()` returns true (i.e. entry data is loaded and
 * the entry has not just been published).
 */
export function useDraftBackup(options: {
  key: string;
  enabled: () => boolean;
  isDirty: () => boolean;
  getValues: () => DraftValues;
  delay?: number;
}) {
  const { delay = 1500 } = options;
  const optionsRef = useRef(options);
  optionsRef.current = options;

  const timerRef = useRef<number | null>(null);

  const schedule = useCallback(() => {
    const current = optionsRef.current;
    if (!current.enabled() || !current.isDirty()) return;
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      const latest = optionsRef.current;
      if (latest.enabled() && latest.isDirty()) {
        writeDraft(latest.key, latest.getValues());
      }
    }, delay);
  }, [delay]);

  const cancel = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => cancel, [cancel]);

  return { schedule, cancel };
}
