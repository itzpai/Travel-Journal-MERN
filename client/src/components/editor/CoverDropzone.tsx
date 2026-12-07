import { useRef, useState } from "react";
import { ImagePlus } from "lucide-react";
import { uploadImage } from "../../utils/api";
import {
  ALLOWED_MIME_TYPES,
  MAX_FILE_SIZE,
} from "./imageUpload";

type CoverDropzoneProps = {
  value: string;
  onChange: (url: string) => void;
  onUploadingChange?: (uploading: boolean) => void;
  requiredError?: string | null;
};

export default function CoverDropzone({
  value,
  onChange,
  onUploadingChange,
  requiredError,
}: CoverDropzoneProps) {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewUrlRef = useRef<string | null>(null);

  const handleFile = async (file: File | undefined | null) => {
    if (!file) return;

    setError(null);

    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      setError("Only JPEG, PNG, and WebP images are allowed.");
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setError("Image is too large. Maximum size is 10 MB.");
      return;
    }

    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
    }
    const previewUrl = URL.createObjectURL(file);
    previewUrlRef.current = previewUrl;
    setUploading(true);
    setProgress(0);
    onUploadingChange?.(true);

    try {
      const url = await uploadImage(file, setProgress);
      previewUrlRef.current = null;
      URL.revokeObjectURL(previewUrl);
      onChange(url);
    } catch (err: any) {
      URL.revokeObjectURL(previewUrl);
      previewUrlRef.current = null;
      setError(
        err.response?.data?.message ||
          err.message ||
          "Image upload failed. Please try again.",
      );
    } finally {
      setUploading(false);
      setProgress(0);
      onUploadingChange?.(false);
    }
  };

  const shownError = error ?? (value ? null : requiredError);

  return (
    <div className="mb-8">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        aria-label="Upload cover photo"
        onChange={(e) => {
          handleFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      {uploading ? (
        <div className="rounded-lg border border-hairline bg-surface p-6">
          <p className="text-sm text-ink-muted">Uploading cover… {progress}%</p>
          <div
            className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-hairline"
            role="progressbar"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full rounded-full bg-accent transition-all duration-150"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      ) : value ? (
        <div className="group relative overflow-hidden rounded-xl border border-hairline">
          <img
            src={value}
            alt="Cover"
            className="aspect-[16/9] w-full object-cover"
          />
          <div className="absolute inset-0 flex items-center justify-center bg-ink/0 transition-colors group-hover:bg-ink/30">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="rounded-md bg-surface px-4 py-2 text-sm font-medium text-ink opacity-0 transition-opacity focus-visible:opacity-100 group-hover:opacity-100"
            >
              Replace cover
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            handleFile(e.dataTransfer.files?.[0]);
          }}
          className={`flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed px-6 py-14 text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
            dragOver
              ? "border-accent bg-accent/5"
              : "border-hairline bg-surface hover:border-ink-faint"
          }`}
        >
          <ImagePlus size={22} className="text-ink-faint" aria-hidden />
          <span className="text-sm font-medium text-ink">
            Add a cover photo
          </span>
          <span className="text-xs text-ink-faint">
            Drag & drop or click · JPEG, PNG, WebP · up to 10 MB
          </span>
        </button>
      )}

      {shownError && (
        <p className="mt-2 text-xs text-danger" role="alert">
          {shownError}
        </p>
      )}
    </div>
  );
}
