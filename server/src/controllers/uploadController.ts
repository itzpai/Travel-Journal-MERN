import { Request, Response, NextFunction, RequestHandler } from "express";
import multer from "multer";
import HttpStatusCodes from "../helpers/status_code_helper";
import cloudinary from "../config/cloudinary";

const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE,
  },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(
        new Error(
          "Invalid file type. Only JPEG, PNG, and WebP images are allowed",
        ),
      );
    }
  },
});

export const uploadMiddleware: RequestHandler = (req, res, next) => {
  upload.single("image")(req, res, (error) => {
    if (error instanceof multer.MulterError) {
      const message =
        error.code === "LIMIT_FILE_SIZE"
          ? "File too large. Maximum size is 10 MB"
          : `Upload error: ${error.message}`;
      res.status(400).json(HttpStatusCodes.INVALID_ARGUMENT(message));
      return;
    }
    if (error) {
      res.status(400).json(HttpStatusCodes.INVALID_ARGUMENT(error.message));
      return;
    }
    next();
  });
};

export const uploadImage = async (
  req: Request,
  res: Response,
): Promise<void> => {
  if (!req.file) {
    res.status(400).json(HttpStatusCodes.INVALID_ARGUMENT("No file provided"));
    return;
  }

  const folder = `travel-journal/${req.user?._id}`;

  let stream: NodeJS.WritableStream;
  try {
    stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "image",
      },
      (error, result) => {
        if (error || !result) {
          console.error("Cloudinary upload error:", error);
          res
            .status(500)
            .json(HttpStatusCodes.UNKNOWN("Image upload failed"));
          return;
        }
        res
          .status(201)
          .json(
            HttpStatusCodes.OK(
              { url: result.secure_url, publicId: result.public_id },
              "Image uploaded successfully",
            ),
          );
      },
    );

    // A sync SDK throw here (e.g. bad config) must become a handled 500,
    // not an unhandled rejection that exits the process
    stream.end(req.file.buffer);
  } catch (error) {
    console.error("Cloudinary upload setup error:", error);
    res
      .status(500)
      .json(HttpStatusCodes.UNKNOWN("Image upload failed: bad upload configuration"));
  }
};
