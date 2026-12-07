import Image from "@tiptap/extension-image";
import type { EditorView } from "@tiptap/pm/view";
import { uploadImage } from "../../utils/api";

export const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

/**
 * Image node with an `uploading` flag rendered as `data-uploading`, so the
 * shared stylesheet can dim it while its blob src is being replaced with a
 * Cloudinary URL. Publish is blocked while any such node exists.
 */
export const EntryImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      uploading: {
        default: false,
        parseHTML: (element) => element.hasAttribute("data-uploading"),
        renderHTML: (attributes) =>
          attributes.uploading ? { "data-uploading": "true" } : {},
      },
    };
  },
});

export function validateImageFile(file: File): string | null {
  if (!ALLOWED_MIME_TYPES.includes(file.type)) {
    return "Only JPEG, PNG, and WebP images are allowed.";
  }
  if (file.size > MAX_FILE_SIZE) {
    return "Image is too large. Maximum size is 10 MB.";
  }
  return null;
}

function findImageNode(
  view: EditorView,
  src: string,
): { pos: number; nodeSize: number } | null {
  let found: { pos: number; nodeSize: number } | null = null;
  view.state.doc.descendants((node, pos) => {
    if (found) return false;
    if (node.type.name === "image" && node.attrs.src === src) {
      found = { pos, nodeSize: node.nodeSize };
      return false;
    }
    return true;
  });
  return found;
}

type InlineUploadOptions = {
  insertAt?: number;
  onError: (message: string) => void;
  onCountChange: (delta: 1 | -1) => void;
};

/**
 * Insert an image node with a local blob src, upload the file, then swap the
 * node's src for the hosted URL. Removes the node and reports an error if the
 * upload fails.
 */
export async function uploadInlineImage(
  view: EditorView,
  file: File,
  opts: InlineUploadOptions,
): Promise<void> {
  const validationError = validateImageFile(file);
  if (validationError) {
    opts.onError(validationError);
    return;
  }

  const schema = view.state.schema;
  const imageType = schema.nodes.image;
  if (!imageType) return;

  const blobUrl = URL.createObjectURL(file);
  const node = imageType.create({ src: blobUrl, alt: file.name, uploading: true });

  const tr = view.state.tr;
  if (opts.insertAt != null) {
    tr.insert(opts.insertAt, node);
  } else {
    tr.replaceSelectionWith(node);
  }
  view.dispatch(tr);
  opts.onCountChange(1);

  try {
    const url = await uploadImage(file);
    if (view.isDestroyed) return;
    const found = findImageNode(view, blobUrl);
    if (found) {
      const target = view.state.doc.nodeAt(found.pos);
      if (target?.type.name === "image") {
        view.dispatch(
          view.state.tr.setNodeMarkup(found.pos, undefined, {
            ...target.attrs,
            src: url,
            uploading: false,
          }),
        );
      }
    }
  } catch (err: unknown) {
    const message =
      (err as { response?: { data?: { message?: string } } })?.response?.data
        ?.message ||
      (err instanceof Error ? err.message : "") ||
      "Image upload failed. Please try again.";
    if (!view.isDestroyed) {
      const found = findImageNode(view, blobUrl);
      if (found) {
        view.dispatch(view.state.tr.delete(found.pos, found.pos + found.nodeSize));
      }
    }
    opts.onError(message);
  } finally {
    URL.revokeObjectURL(blobUrl);
    opts.onCountChange(-1);
  }
}
