import express from "express";
import { verifyJWT } from "../middleware/auth";
import { uploadMiddleware, uploadImage } from "../controllers/uploadController";

const router = express.Router();

router.post("/", verifyJWT, uploadMiddleware, uploadImage);

export default router;
