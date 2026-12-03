import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createEntry, uploadImage } from "../utils/api";
import { entrySchema, EntryFormDataZod } from "../validations/schemas";

const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

export default function CreateEntry() {
  const navigate = useNavigate();
  const [apiError, setApiError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<EntryFormDataZod>({
    resolver: zodResolver(entrySchema),
    defaultValues: {
      name: "",
      location: "",
      country: "",
      about: "",
      imageUrl: "",
    },
  });

  const handleFile = async (file: File | undefined | null) => {
    if (!file) return;

    setApiError(null);

    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      setApiError(
        "Invalid file type. Only JPEG, PNG, and WebP images are allowed."
      );
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setApiError("File too large. Maximum size is 10 MB.");
      return;
    }

    if (previewUrl && previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl(URL.createObjectURL(file));
    setUploading(true);
    setProgress(0);

    try {
      const url = await uploadImage(file, setProgress);
      setValue("imageUrl", url, { shouldValidate: true });
      setPreviewUrl(url);
    } catch (err: any) {
      setApiError(
        err.response?.data?.message ||
          err.message ||
          "Image upload failed. Please try again."
      );
      setPreviewUrl(null);
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  const onSubmit = async (data: EntryFormDataZod) => {
    setApiError(null);
    try {
      const newEntry = await createEntry(data);
      navigate(`/entry/${newEntry._id}`);
    } catch (err: any) {
      setApiError(err.message || "Failed to create entry. Please try again.");
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <Link
        to="/"
        className="flex items-center space-x-2 text-gray-600 hover:text-gray-800 mb-6 transition-colors"
      >
        <span>←</span>
        <span>Back</span>
      </Link>

      <h1 className="text-3xl font-bold text-gray-800 mb-8">
        Create New Travel Entry
      </h1>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="bg-white rounded-lg shadow-md p-6 space-y-6"
      >
        <div>
          <label
            htmlFor="name"
            className="block text-sm font-medium text-gray-700 mb-2"
          >
            Name *
          </label>
          <input
            type="text"
            id="name"
            className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent ${
              errors.name ? "border-red-500" : "border-gray-300"
            }`}
            placeholder="e.g., Bagan"
            {...register("name")}
          />
          {errors.name && (
            <p className="mt-1 text-xs text-red-600">
              {errors.name.message as string}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="location"
            className="block text-sm font-medium text-gray-700 mb-2"
          >
            Google Maps URL *
          </label>
          <input
            type="url"
            id="location"
            className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent ${
              errors.location ? "border-red-500" : "border-gray-300"
            }`}
            placeholder="https://maps.google.com/..."
            {...register("location")}
          />
          {errors.location && (
            <p className="mt-1 text-xs text-red-600">
              {errors.location.message as string}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="country"
            className="block text-sm font-medium text-gray-700 mb-2"
          >
            Country *
          </label>
          <input
            type="text"
            id="country"
            className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent ${
              errors.country ? "border-red-500" : "border-gray-300"
            }`}
            placeholder="e.g., Myanmar"
            {...register("country")}
          />
          {errors.country && (
            <p className="mt-1 text-xs text-red-600">
              {errors.country.message as string}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="about"
            className="block text-sm font-medium text-gray-700 mb-2"
          >
            About *
          </label>
          <textarea
            id="about"
            rows={6}
            className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent ${
              errors.about ? "border-red-500" : "border-gray-300"
            }`}
            placeholder="Tell us about this place..."
            {...register("about")}
          />
          {errors.about && (
            <p className="mt-1 text-xs text-red-600">
              {errors.about.message as string}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="imageUrl"
            className="block text-sm font-medium text-gray-700 mb-2"
          >
            Cover Photo *
          </label>
          <input
            type="hidden"
            {...register("imageUrl")}
          />
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              handleFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />

          {uploading ? (
            <div className="border-2 border-gray-200 rounded-lg p-6">
              <p className="text-sm text-gray-600 mb-2">
                Uploading… {progress}%
              </p>
              <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-red-500 transition-all duration-150"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          ) : previewUrl ? (
            <div className="space-y-2">
              <img
                src={previewUrl}
                alt="Cover preview"
                className="w-full h-56 object-cover rounded-lg border border-gray-200"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="text-sm font-medium text-red-500 hover:text-red-600 transition-colors"
              >
                Replace image
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                handleFile(e.dataTransfer.files?.[0]);
              }}
              className="w-full border-2 border-dashed border-gray-300 rounded-lg p-10 text-center cursor-pointer hover:border-red-400 hover:bg-red-50 transition-colors"
            >
              <p className="text-gray-600 font-medium">
                Click to upload or drag & drop
              </p>
              <p className="text-xs text-gray-400 mt-1">
                JPEG, PNG, or WebP · up to 10 MB
              </p>
            </button>
          )}
          {errors.imageUrl && (
            <p className="mt-1 text-xs text-red-600">
              {errors.imageUrl.message as string}
            </p>
          )}
        </div>

        {apiError && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
            {apiError}
          </div>
        )}

        <div className="flex space-x-4">
          <Link
            to="/"
            className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium text-center"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={isSubmitting || uploading}
            className="flex-1 px-6 py-3 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? "Creating..." : "Create Entry"}
          </button>
        </div>
      </form>
    </div>
  );
}
