# UI Refactor: Atlas Design System + WYSIWYG Travel Journal Editor

**Status:** implementation-ready
**Scope:** whole client app + minimal, surgical server changes. No commits (repo rule: never commit).

## Goal

Turn the travel journal into a modern, clean, minimal blog. Replace the form-based entry creation with a WYSIWYG editor where **editing feels like reading**: title, country, cover photo, and rich-text body (H1/H2/H3, bold, italic, blockquotes, lists, inline photos) all styled identically to the final reading view.

## Acceptance criteria

1. `/create` and `/entry/:id/edit` render one shared editor page (code-split): inline borderless title/country inputs, cover-photo dropzone, TipTap rich text with floating BubbleMenu toolbar, image insertion between paragraphs.
2. Reading view (`/entry/:id`) renders sanitized rich HTML with the exact same prose styles as the editor; owner sees an **Edit** button.
3. Home feed shows newest entry as a large featured story + older entries as compact rows; delete button visible only to the entry owner; delete actually deletes (fixes pre-existing server bug).
4. All pages (feed, detail, editor, 5 auth pages, navbar, 404) restyled on the Atlas token system; emoji icons replaced with Lucide line icons.
5. Server stores sanitized HTML in `about` (max 20,000 chars); `location` field removed entirely + migration script; seed updated.
6. `bun run --cwd=server type-check` and `bun run --cwd=client build` pass; manual smoke checklist (below) passes.
7. Unsaved editor work survives a page refresh via localStorage draft backup; "Publish" is the only server write.

## Locked decisions

| Decision | Choice |
|---|---|
| Editor engine | TipTap (headless, ProseMirror) + DOMPurify on client render |
| Content storage | Sanitized HTML string in existing `about` field |
| Inline photos | Yes — TipTap image node, uploads via existing `POST /uploads` (Cloudinary) |
| Server sanitization | `sanitize-html` in create/update controllers (defense in depth) |
| Edit flow | Shared page for `/create` + `/entry/:id/edit`; owner-only Edit button |
| Save behavior | Explicit Publish; debounced localStorage draft backup; beforeunload guard |
| Dark mode | Light-only now; semantic CSS variables so a future `.dark` block only overrides vars |
| Design direction | Atlas (alternatives documented below) |
| Feed layout | Featured story (newest) + compact list rows |
| Editor metadata | All inline, borderless; no Maps input |
| Maps link | **Removed entirely**: model, types, schemas, UI + `$unset` migration script |

## Pre-existing bugs to fix in passing

- `deleteEntry` controller (server/src/controllers/travelEntryController.ts:98-121) never deletes — only logs and returns OK. Fix: `TravelEntry.deleteOne({ _id: id, user: req.user?._id })`, return 404 when `deletedCount === 0`; remove the debug `console.log`s.
- Delete button shown to every authenticated user (`canEdit={isAuthenticated}` in Home.tsx). Fix: owner check `user._id === entry.user._id`.
- `name` maxlength mismatch: Mongoose 30 vs client zod 100. Align both to **80**.

---

## Design system: "Atlas"

Cool paper, ink, one petrol accent; printed-atlas/journal feel. Serif body for reading, grotesque sans for UI.

**Tokens** (Tailwind 4 `@theme` in `client/src/index.css`, as CSS variables for future dark mode):

```
--color-paper:      #FBFBF9   (page background)
--color-surface:    #FFFFFF   (cards, toolbar, modals)
--color-ink:        #181C1F   (primary text — blue-black)
--color-ink-muted:  #5C6670   (secondary text, meta)
--color-ink-faint:  #98A0A8   (placeholders, disabled)
--color-hairline:   #E7E5E0   (1px borders/dividers)
--color-accent:     #0E6E64   (petrol green — links, active states, focus)
--color-accent-ink: #0B5750   (accent hover)
--color-danger:     #A33B32   (delete/error, muted brick)
--font-sans:        Inter (UI, headings, buttons, meta)
--font-serif:       "Source Serif 4" (body prose, reading view, editor content)
```

**Type scale:** UI 14/16px; entry titles (featured) 30-36px Inter 600; reading/editor body 18-19px Source Serif 4 / line-height 1.7; H1 28px / H2 22px / H3 19px (Inter 600, in both editor and reading view via shared prose classes); blockquote: 1.5rem left hairline border, ink-muted, serif italic-off (roman, indented feel); measure 68ch max for prose column.

**Rules:** no drop shadows except the floating toolbar/modals (subtle); hairline dividers instead; buttons = ink-filled primary (Publish), quiet ghost secondary; focus rings in accent; `prefers-reduced-motion` respected; motion package used sparingly (action-responsive only: modal in/out, toolbar appear). Icons: `lucide-react` (MapPin → not used anymore; use Globe, MapPin, Trash2, PenLine, Plus, ArrowLeft, ImagePlus, Bold, Italic, Heading1/2/3, Quote, Eye...).

**Fonts:** self-hosted via @fontsource packages (Inter + Source Serif 4; prefer variable packages where available, else static 400/500/600/700). No external font CDN requests.

**Documented alternatives (not chosen):**
- *Gallery* — pure white, near-black, no accent, sans-only, photography carries color. Risk: generic if photos are weak.
- *Vellum* — warm ivory + umber + rust accent, classic printed-journal. Rejected: this palette is currently the most common AI-generated editorial look; reads templated.

---

## Implementation tasks (ordered)

### Phase A — server (small, surgical)

1. `server/src/models/TravelEntry.ts`
   - Remove `location` field + its validator entirely.
   - `about`: `maxlength` 2000 → **20000**; drop `trim: true` on `about` (HTML leading/trailing whitespace is meaningful to paragraph structure — trim only via sanitizer output).
   - `name`: maxlength 30 → 80 (aligns with client).
2. `server/src/controllers/travelEntryController.ts`
   - `createEntry`: destructure `{ name, country, about, imageUrl }`; sanitize `about` with `sanitize-html` (allow tags: `h1,h2,h3,p,strong,em,blockquote,ul,ol,li,img[src alt],a[href]`; attributes: `img: src,alt`, `a: href`; no classes/styles/scripts).
   - `updateEntry`: same sanitization for `about` if present in body.
   - Fix `deleteEntry` bug (see above).
   - Remove the `location` references (there are none in the controller body beyond passthrough `req.body`, which is fine once model drops it — but the create destructure must not include it).
3. **Migration script** `server/src/scripts/unset-location.ts` (follow seed.ts pattern): `connectDB()` → `await TravelEntry.updateMany({}, { $unset: { location: 1 } })` → log count → exit. Add `"migrate:unset-location": "tsx src/scripts/unset-location.ts"` to server package.json scripts. Run it once against the dev DB during validation.
4. `server/src/scripts/seed.ts`: remove `location` from all 5 seed entries; (optional polish: seed one entry with a short HTML `about` — one heading + blockquote + bold — so the new reading/editor paths have realistic data).
5. Add `sanitize-html` + `@types/sanitize-html` to server deps. Verify: `bun run --cwd=server type-check`.

### Phase B — client foundation

6. Install client deps: `@tiptap/react`, `@tiptap/starter-kit`, `@tiptap/extension-placeholder`, `@tiptap/extension-image`, `dompurify`, `lucide-react`, `@fontsource-variable/inter` (or `@fontsource/inter`), Source Serif 4 @fontsource package. Use latest TipTap v3; if BubbleMenu is not in `@tiptap/react/menus` for the installed major, add the matching bubble-menu extension package.
7. `client/src/index.css`
   - Import fontsource CSS files.
   - `@theme` token block (above) mapping to Tailwind color/font utilities (`bg-paper`, `text-ink`, `border-hairline`, `text-accent`, `font-serif`, `font-sans`).
   - **Shared prose stylesheet** (the WYSIWYG parity core): a `.prose-entry` class styling `h1,h2,h3,p,strong,em,blockquote,ul,ol,li,img` — used by BOTH the TipTap `EditorContent` and the reading view's rendered HTML. Identical selectors ⇒ identical look.
   - Placeholder styles for the editor (`.tiptap p.is-editor-empty:first-child::before` — dimmed, serif, "Tell the story…").
   - Base: body `bg-paper text-ink font-sans antialiased`.
8. `client/src/types/index.ts`: remove `location` from `TravelEntry` + `TravelEntryFormData`.
9. `client/src/validations/schemas.ts`: `entrySchema` — remove `location`; `about`: `max(20000)`, custom "empty document" guard (empty TipTap doc yields `<p></p>` — validate on a stripped-text check in the editor, keep zod `min(1)` on raw string as backstop); `name` max 80.
10. `client/src/utils/api.ts`: types already updated via step 8. Add `sanitizeHtml` + `htmlToPlainText` (strip tags for feed excerpts, ~10 lines, no dep) helpers — or put in `src/utils/richText.ts` (preferred).

### Phase C — editor page (new files, code-split)

11. `client/src/pages/Editor.tsx` (lazy-loaded route element) + supporting components under `client/src/components/editor/`:
    - **Layout:** max-w-[720px] column. Cover dropzone (full-width, 16:9-ish quiet dashed hairline area; on drop/click → existing `uploadImage` flow with progress; once set, shows image with subtle "Replace" overlay on hover; validation requires it before Publish).
    - **Title input:** borderless, Inter 600 ~32px, placeholder "Name this place…" (the `name` field). Character budget 80 shown subtly near limit.
    - **Meta row:** borderless inline country input styled like the reading view's meta line (ink-muted 14px, underline-on-focus), placeholder "Country".
    - **RichTextEditor:** TipTap instance with StarterKit (paragraph, heading levels 1-3, bold, italic, blockquote, bullet/ordered lists, history), Placeholder, Image extensions. `content` initialized from entry's `about` (plain-text legacy entries: convert `\n\n` → `<p>` via `normalizeAbout` helper before loading).
    - **BubbleMenu toolbar:** appears on selection — Bold / Italic / H1 / H2 / H3 / Quote buttons (lucide icons), active state = accent underline/fill. Also an "insert image" button.
    - **Image upload flow:** on paste/drop/toolbar-click → validate MIME (jpeg/png/webp) + 10MB → insert image node with local `blob:` src + `uploading` attr → `uploadImage()` → update node src to Cloudinary URL, drop attr; on failure remove node + show inline error toast.
    - **Draft backup:** `useDraftBackup` hook — debounce ~1500ms, snapshot `{name, country, about, imageUrl}` to `localStorage["draft:new"]` or `["draft:"+entryId]`; on mount, if a stored draft is newer than loaded content, show a quiet banner "Recovered unsaved draft — Discard?"; clear key on successful publish.
    - **Publish flow:** validate (cover set, name non-empty, country non-empty, `!editor.isEmpty`); `createEntry` or `updateEntry`; navigate to `/entry/:id`; on 403 for edit route → "Not your entry" error state.
    - **Guards:** `beforeunload` while dirty; back-link "← Journal" top-left.
12. `client/src/App.tsx`: add `/create` (replaces current route) and `/entry/:id/edit` (both `ProtectedRoute` + `React.lazy(() => import("./pages/Editor"))` in a `Suspense` fallback).

### Phase D — reading + feed

13. `client/src/pages/EntryDetail.tsx` — editorial reading layout:
    - Full-bleed (max-w-[1100px]) cover image; below, 68ch column: meta line (country in Inter 14 ink-muted, author, `createdAt` formatted), serif title, then `dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(entry.about) }}` inside `.prose-entry`.
    - Owner-only **Edit** button (PenLine icon, ghost style) linking to `/entry/:id/edit`.
    - Legacy plain-text entries render correctly via `normalizeAbout`.
    - Skeleton loading state; quiet 404 state.
14. `client/src/pages/Home.tsx` + new `client/src/components/FeaturedStory.tsx` + `EntryRow.tsx` (replaces ContentCard):
    - Featured (entries[0]): large image (aspect 3/2), overlaid/beside title block — serif-feel title (Inter 600), country meta, 2-line excerpt (`htmlToPlainText`), "Read" affordance.
    - Rows (entries[1..]): 96px thumbnail, title, one-line excerpt, country + date meta, owner-only delete (Trash2 ghost icon → keep `window.confirm`).
    - Empty state: "No entries yet. Write the first one." with link to `/create`. Skeleton loading (2-3 row placeholders). Keep existing fetch logic.

### Phase E — chrome + auth restyle (light-touch)

15. `Navbar.tsx`: Atlas tokens; wordmark ("Travel Journal", Inter 600 italic off); logged-in: ghost "Write" button (PenLine/Plus icon → `/create`), username text, quiet Logout; restyle logout modal (hairline card, danger button for confirm); remove 🌍 emoji.
16. `Login.tsx`, `Register.tsx`, `pages/auth/*.tsx` (3 files): replace gray/red classes with token classes (surface card, hairline border, ink primary button, accent focus rings). **Do not touch RHF/zod/OTP logic.**
17. `NotFound.tsx`: minimal centered (big serif 404, one line, "Back to journal" ghost link).
18. Sweep: remove all emoji icons; ensure focus-visible rings everywhere; check 320px mobile (feed stacks, editor column full-width, BubbleMenu wraps).

## Validation

1. `bun run --cwd=server type-check` — clean.
2. `bun install` in server/ (new dep) and client/ (new deps), then `bun run --cwd=client build` — clean (this is the client's typecheck).
3. Run `bun run --cwd=server migrate:unset-location` against dev DB; re-seed with `bun run --cwd=server seed`.
4. Manual smoke (dev servers up):
   - Old seeded entries render as paragraphs (legacy plain text path).
   - Create flow: type `# `, `> ` shortcuts; bold/italic via Ctrl+B/I and BubbleMenu; insert photo mid-body; publish; verify reading view matches editor styling 1:1.
   - Edit flow: owner sees Edit; edit saves; non-owner gets 403 UI.
   - XSS: `curl` a POST with `<script>alert(1)</script><img onerror=alert(1) src=x>` in `about` → reading view shows nothing executable (server sanitize + client DOMPurify).
   - Delete: owner deletes → gone from feed; refresh stays gone (server bug fixed).
   - Draft restore: type, hard-refresh, banner offers recovery; discard works; publish clears key.
   - `beforeunload` fires with unsaved changes.
   - Keyboard-only nav through feed → editor → publish; reduced-motion respected.

## Risks / mitigations

- **TipTap v3 API drift** (menus moved between packages): pin to installed major, adjust import path only.
- **WYSIWYG parity drift**: single shared `.prose-entry` stylesheet is the contract — never style editor content separately.
- **Blob-URL images in published HTML**: only replace node src after upload completes; block Publish while any `uploading` node exists.
- **Plain-text legacy normalization** edge cases: normalize only when string contains no `<` char.
- **Bundle size**: editor route lazy-loaded; fonts self-hosted with `font-display: swap`.

## Out of scope (explicit)

- Dark theme implementation (tokens only prepare for it).
- Server-side drafts / autosave to DB; publication status workflow.
- Pagination/search on feed; comments; sharing; public (unauthenticated) access — Home stays behind `ProtectedRoute`.
- Refactoring AuthContext, axios lib, or server response envelope.
- Any git commits.
