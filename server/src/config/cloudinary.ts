import { v2 as cloudinary } from "cloudinary";

const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } =
  process.env;

// Fail fast with a clear message instead of crashing per-request later:
// with missing config, cloudinary's upload_stream throws synchronously,
// which escapes async Express handlers as an unhandled rejection and
// kills the Node process (Render then serves 502s until restart).
if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
  const missing = [
    !CLOUDINARY_CLOUD_NAME && "CLOUDINARY_CLOUD_NAME",
    !CLOUDINARY_API_KEY && "CLOUDINARY_API_KEY",
    !CLOUDINARY_API_SECRET && "CLOUDINARY_API_SECRET",
  ]
    .filter(Boolean)
    .join(", ");
  throw new Error(
    `Missing Cloudinary environment variables: ${missing}. Set them before starting the server.`,
  );
}

cloudinary.config({
  cloud_name: CLOUDINARY_CLOUD_NAME,
  api_key: CLOUDINARY_API_KEY,
  api_secret: CLOUDINARY_API_SECRET,
  secure: true,
});

export default cloudinary;
