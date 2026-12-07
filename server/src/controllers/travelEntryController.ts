import { Request, Response } from "express";
import sanitizeHtml from "sanitize-html";
import TravelEntry from "../models/TravelEntry";
import HttpStatusCodes from "../helpers/status_code_helper";

const sanitizeAbout = (about: unknown): string =>
  typeof about === "string"
    ? sanitizeHtml(about, {
        allowedTags: [
          "h1",
          "h2",
          "h3",
          "p",
          "strong",
          "em",
          "blockquote",
          "ul",
          "ol",
          "li",
          "img",
          "a",
        ],
        allowedAttributes: {
          img: ["src", "alt"],
          a: ["href"],
        },
      })
    : "";

export const getAllEntries = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const entries = await TravelEntry.find()
      .populate("user", "username")
      .sort({ createdAt: -1 });
    res.status(200).json(HttpStatusCodes.OK(entries));
  } catch (error) {
    res
      .status(500)
      .json(HttpStatusCodes.UNKNOWN("Server error while fetching entries"));
  }
};

export const getEntryById = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const entry = await TravelEntry.findById(req.params.id).populate(
      "user",
      "username",
    );

    if (!entry) {
      res.status(404).json(HttpStatusCodes.NOT_FOUND("Travel entry not found"));
      return;
    }

    res.status(200).json(HttpStatusCodes.OK(entry));
  } catch (error) {
    res
      .status(500)
      .json(HttpStatusCodes.UNKNOWN("Server error while fetching entry"));
  }
};

export const createEntry = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { name, country, imageUrl } = req.body;
    const about = sanitizeAbout(req.body.about);
    const entry = await TravelEntry.create({
      name,
      country,
      about,
      imageUrl,
      user: req.user?._id,
    });

    res
      .status(201)
      .json(HttpStatusCodes.OK(entry, "Entry created successfully"));
  } catch (error: any) {
    res.status(400).json(HttpStatusCodes.INVALID_ARGUMENT(error.message));
  }
};

export const updateEntry = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const update = { ...req.body };
    if (typeof update.about === "string") {
      update.about = sanitizeAbout(update.about);
    }

    const entry = await TravelEntry.findOneAndUpdate(
      {
        _id: req.params.id,
        user: req.user?._id,
      },
      update,
      { new: true, runValidators: true },
    );

    if (!entry) {
      res
        .status(403)
        .json(
          HttpStatusCodes.PERMISSION_DENIED(
            "Not authorized to update this entry or entry not found",
          ),
        );
      return;
    }

    res.status(200).json(HttpStatusCodes.OK(entry));
  } catch (error: any) {
    res.status(400).json(HttpStatusCodes.INVALID_ARGUMENT(error.message));
  }
};

export const deleteEntry = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const result = await TravelEntry.deleteOne({
      _id: req.params.id,
      user: req.user?._id,
    });

    if (result.deletedCount === 0) {
      res
        .status(404)
        .json(
          HttpStatusCodes.NOT_FOUND(
            "Travel entry not found or not authorized to delete",
          ),
        );
      return;
    }

    res
      .status(200)
      .json(HttpStatusCodes.OK({}, "Travel entry deleted successfully"));
  } catch (error) {
    res
      .status(500)
      .json(HttpStatusCodes.UNKNOWN("Server error while deleting entry"));
  }
};
