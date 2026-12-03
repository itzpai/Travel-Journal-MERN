# Cloudinary Signed Upload (Option B) — Implementation Plan

## Goal

Replace the "paste image URL" flow with authenticated, server-signed photo uploads to Cloudinary, so real users can attach photos from their devices. Two-step flow: client uploads file to a new authenticated endpoint, gets back a Cloudinary URL, then creates the entry as JSON (existing `POST /api/entries` contract unchanged).

```mermaid
flowchart LR
    A[Create form:<br/>pick/drag image] -->|FormData, Bearer token| B[POST /api/uploads<br/>verifyJWT + multer memory]
    B -->|upload_stream, signed| C[Cloudinary<br/>folder travel-journal/&lt;userId&gt;]
    C -->|secure_url + publicId| B --> A
    A -->|imageUrl in JSON| D[POST /api/entries<br/>existing endpoint]
    D --> E[Entry detail]
```

## Decisions (agreed with user)

1. **Signed server-side upload** (Option B). Credentials already set in `server/.env` (names below — do not print values).
2. Scope: upload feature + the fixes it requires to work end-to-end. **Will NOT do**: `deleteEntry` controller bug (never deletes), `canEdit` ownership in Home/ContentCard, edit page, multi-photo gallery, URL-paste fallback UI, Cloudinary `destroy()` orphan cleanup, image display transformations (f_auto/q_auto), client-side compression.
3. Create form image field: **upload-only, single cover image**. Zod schema still accepts any https URL (API contract unchanged).
4. Upload field name: `image`. Limits: 10 MB, formats `image/jpeg|png|webp`.

## Required context (why some fixes are included)

- **Token gap (blocks the feature):** `client/src/utils/api.ts` creates its own axios instance with no `Authorization` header, but `POST /api/entries` requires it (`server/src/middleware/auth.ts:18`). Only `client/src/lib/axios.ts` carries the Bearer token (set in `AuthContext.tsx:29`) and has refresh-on-401. Current create flow 401s.
- **Model regex (blocks Cloudinary URLs):** `TravelEntry.ts:56` requires a file extension; Cloudinary URLs (especially transformed/extensionless) fail it.
- **Mass assignment:** `travelEntryController.ts:49` spreads `req.body` into `TravelEntry.create`.
- Guardrail from AGENTS.md: inspect `server/src/types/` before writing handlers. Done: `express.d.ts` already augments `Request.user?._id` (ObjectId). No new server type file needed — reuse it.

## Tasks (ordered)

### Server (run in `server/`)

1. **Install deps:** `bun add cloudinary multer` and `bun add -d @types/multer` (`@types/multer` provides `Express.Multer.File` typing).
2. **New file `server/src/config/cloudinary.ts`** — configure `v2` from env:
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (must match `server/.env` exactly; verify names exist without printing values).
3. **New file `server/src/controllers/uploadController.ts`**:
   - Multer with `memoryStorage()`, `limits: { fileSize: 10 * 1024 * 1024 }`, `fileFilter` allowing only `image/jpeg`, `image/png`, `image/webp` (callback `cb(null, true)` / `cb(new Error(...), false)`).
   - Export the multer middleware wrapped so `MulterError` (e.g. `LIMIT_FILE_SIZE`) and filter errors return `res.status(400).json(HttpStatusCodes.INVALID_ARGUMENT(message))` instead of an HTML error page.
   - `uploadImage` controller: 404→ no, use `400 INVALID_ARGUMENT("No file provided")` if `!req.file`; otherwise `cloudinary.uploader.upload_stream({ folder: "travel-journal/" + req.user?._id, resource_type: "image" }, callback)` and `stream.end(req.file.buffer)`.
   - Callback: on error → `500 UNKNOWN("Image upload failed")`; on success → `res.status(201).json(HttpStatusCodes.OK({ url: result.secure_url, publicId: result.public_id }, "Image uploaded successfully"))` (matches the existing create-entry pattern: HTTP 201 with code "200" envelope).
   - Use the `HttpStatusCodes` helper (same envelope as all other routes).
4. **New file `server/src/routes/uploadRoutes.ts`**: `router.post("/", verifyJWT, uploadMiddleware, uploadImage)` — mirrors `travelEntryRoutes.ts` structure.
5. **Edit `server/src/server.ts`**: mount at `app.use("/api/uploads", uploadRoutes);` next to the entries route.
6. **Edit `server/src/models/TravelEntry.ts`**: replace the imageUrl extension regex with `^https?:\/\/.+` (same style as `location`), message "Please provide a valid image URL". Keep `required: true`.
7. **Edit `server/src/controllers/travelEntryController.ts`**: in `createEntry`, whitelist fields — destructure `name, location, country, about, imageUrl` from `req.body` and pass only those plus `user: req.user?._id`. Touch nothing else in this file.
8. **Edit `server/.env.example`**: add the three `CLOUDINARY_*` placeholder names.

### Client (run in `client/`)

9. **Edit `client/src/utils/api.ts`**:
   - Remove the local `axios.create` instance; `import api from "../lib/axios"` and use it for all existing functions. Exports stay identical so pages don't change. This closes the token gap for create/update/delete and gives them refresh-on-401.
   - Add:
     ```ts
     export const uploadImage = async (
       file: File,
       onProgress?: (percent: number) => void
     ): Promise<string> => {
       const form = new FormData();
       form.append("image", file);
       const response = await api.post("/uploads", form, {
         onUploadProgress: (e) =>
           onProgress?.(Math.round((e.loaded / (e.total ?? 1)) * 100)),
       });
       return response.data.data.url;
     };
     ```
   - **Do NOT set a `Content-Type` header** for this request — axios must let the browser set `multipart/form-data; boundary=...`. (The old instance's global JSON header was the reason for this gotcha.)
   - Note: `lib/axios` baseURL (`http://localhost:3000/api`, overridable via `VITE_API_BASE_URL`) resolves through the Vite dev proxy (`/api` → `localhost:5000`); multipart bodies stream through it fine.
10. **Edit `client/src/pages/CreateEntry.tsx`** — replace the imageUrl text input with an upload zone; keep everything else as-is:
    - Local state: `uploading`, `progress`, `previewUrl`.
    - Client-side pre-checks for instant feedback: MIME type in accept list, size ≤ 10 MB.
    - File input (`accept="image/jpeg,image/png,image/webp"`, hidden) + clickable/drag-drop dashed zone (`onDragOver` preventDefault, `onDrop` → same handler).
    - On file select: local preview via `URL.createObjectURL(file)` (revoke on replace), call `uploadImage(file, setProgress)`; on success `setValue("imageUrl", url, { shouldValidate: true })`, keep `previewUrl` as the uploaded URL, clear progress.
    - Register `imageUrl` as a hidden input (keeps zod validation + `errors.imageUrl` message displayed as "Upload a photo to continue").
    - While uploading: progress bar, "Uploading… X%", disable submit button. Upload errors surface in the existing `apiError` area with a retry (re-pick file).
    - Show thumbnail preview once uploaded, with a "Replace image" action.

### Workflow & verification (per `.agents/skills/project-delivery/SKILL.md`)

11. Follow the skill's phases: write Phase 0 acceptance criteria + will-not-do list (the Decisions section above is the source), minimal edits, then:
    - `bun run --cwd=server type-check` (must pass; run before tests).
    - `bun run --cwd=client build` (client has no typecheck script; build covers TS).
    - No test files exist in the repo (`server/**/*.test.ts` → none). Validation is typecheck + build + manual smoke test:
      1. Start server and client (`bun run --cwd=server dev`, `bun run --cwd=client dev`), log in.
      2. Create an entry with a real photo → entry detail renders the image; Cloudinary Media Library shows it under `travel-journal/<userId>`.
      3. Negative: file > 10 MB → 400 "File too large"-style message in the form (no HTML error page); non-image file → 400; `POST /api/uploads` without a token (curl) → 401 envelope.
      4. Confirm this also fixes the pre-existing 401 on entry creation.
    - Append one run-log row to `.learnings/run-log.md` (create file if missing) per the skill schema.

## Risks / gotchas

- **Env var name mismatch** would surface as upload 500s or SDK config errors — the smoke test is the verification (reading `.env` contents is permission-blocked; only check key names exist).
- **Never expose `CLOUDINARY_API_SECRET` to the client.** No client env vars are needed for Option B.
- Multer `fileFilter` callback signature is `cb(error | null, boolean)` — passing a boolean as the first arg is a common TS mistake.
- `cloudinary.uploader.upload_stream` returns a stream; result/error arrive in the callback — the HTTP response must be sent from there, not after `stream.end()`.
- Multer runs before `express.json()` in the chain — no conflict (JSON parser ignores multipart), but the upload route must be registered normally (it is; no body-parser changes).
- `motion` and other unused deps: do not add new client dependencies for this task (toast/animation polish is out of scope).

## Open questions

None — scope, UX, and limits are decided. Deferred items are listed in Decisions §2.
