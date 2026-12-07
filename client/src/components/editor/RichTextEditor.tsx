import { useRef } from "react";
import { Editor } from "@tiptap/react";
import { EditorContent } from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";
import {
  Bold,
  Heading1,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Quote,
} from "lucide-react";

type ToolbarButtonProps = {
  label: string;
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
};

function ToolbarButton({ label, active, onClick, children }: ToolbarButtonProps) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={`rounded-md p-2 transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
        active
          ? "bg-accent/10 text-accent"
          : "text-ink-muted hover:bg-paper hover:text-ink"
      }`}
    >
      {children}
    </button>
  );
}

type RichTextEditorProps = {
  editor: Editor | null;
  onPickImage: (file: File) => void;
  error?: string | null;
  onDismissError?: () => void;
};

export default function RichTextEditor({
  editor,
  onPickImage,
  error,
  onDismissError,
}: RichTextEditorProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!editor) {
    return <div className="skeleton h-48 rounded-lg" aria-hidden />;
  }

  return (
    <div>
      <EditorContent editor={editor} />

      <BubbleMenu
        editor={editor}
        options={{ placement: "top", offset: 12 }}
        shouldShow={({ editor: current, state }) =>
          current.isFocused &&
          !state.selection.empty &&
          !current.isActive("image")
        }
      >
        <div className="bubble-in flex items-center gap-0.5 rounded-lg border border-hairline bg-surface p-1 shadow-lg shadow-ink/10">
          <ToolbarButton
            label="Bold"
            active={editor.isActive("bold")}
            onClick={() => editor.chain().focus().toggleBold().run()}
          >
            <Bold size={15} />
          </ToolbarButton>
          <ToolbarButton
            label="Italic"
            active={editor.isActive("italic")}
            onClick={() => editor.chain().focus().toggleItalic().run()}
          >
            <Italic size={15} />
          </ToolbarButton>
          <span className="mx-0.5 h-5 w-px bg-hairline" aria-hidden />
          <ToolbarButton
            label="Heading 1"
            active={editor.isActive("heading", { level: 1 })}
            onClick={() =>
              editor.chain().focus().toggleHeading({ level: 1 }).run()
            }
          >
            <Heading1 size={15} />
          </ToolbarButton>
          <ToolbarButton
            label="Heading 2"
            active={editor.isActive("heading", { level: 2 })}
            onClick={() =>
              editor.chain().focus().toggleHeading({ level: 2 }).run()
            }
          >
            <Heading2 size={15} />
          </ToolbarButton>
          <ToolbarButton
            label="Heading 3"
            active={editor.isActive("heading", { level: 3 })}
            onClick={() =>
              editor.chain().focus().toggleHeading({ level: 3 }).run()
            }
          >
            <Heading3 size={15} />
          </ToolbarButton>
          <ToolbarButton
            label="Quote"
            active={editor.isActive("blockquote")}
            onClick={() => editor.chain().focus().toggleBlockquote().run()}
          >
            <Quote size={15} />
          </ToolbarButton>
          <span className="mx-0.5 h-5 w-px bg-hairline" aria-hidden />
          <ToolbarButton
            label="Insert image"
            active={false}
            onClick={() => fileInputRef.current?.click()}
          >
            <ImagePlus size={15} />
          </ToolbarButton>
        </div>
      </BubbleMenu>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        aria-label="Insert image into story"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onPickImage(file);
          e.target.value = "";
        }}
      />

      {error && (
        <div
          className="mt-3 flex items-center justify-between gap-3 rounded-md border border-danger/25 bg-danger/5 px-3 py-2 text-sm text-danger"
          role="alert"
        >
          <span>{error}</span>
          {onDismissError && (
            <button
              type="button"
              onClick={onDismissError}
              aria-label="Dismiss error"
              className="rounded p-1 text-danger hover:bg-danger/10 focus-visible:outline-2 focus-visible:outline-accent"
            >
              ×
            </button>
          )}
        </div>
      )}
    </div>
  );
}
