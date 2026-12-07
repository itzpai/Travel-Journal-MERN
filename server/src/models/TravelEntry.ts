import mongoose, { Schema, Document } from "mongoose";

export interface TravelEntry extends Document {
  user: mongoose.Types.ObjectId;
  name: string;
  country: string;
  about: string;
  imageUrl: string;
  createdAt: Date;
  updatedAt: Date;
}

const TravelEntrySchema: Schema = new Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User reference is required"],
    },
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      maxlength: [80, "Name cannot exceed 80 characters"],
    },
    country: {
      type: String,
      required: [true, "Country is required"],
      trim: true,
      maxlength: [100, "Country cannot exceed 100 characters"],
    },
    about: {
      type: String,
      required: [true, "About/Description is required"],
      maxlength: [20000, "About cannot exceed 20000 characters"],
    },
    imageUrl: {
      type: String,
      required: [true, "Image URL is required"],
      trim: true,
      validate: {
        validator: function (v: string) {
          return /^https?:\/\/.+/.test(v);
        },
        message: "Please provide a valid image URL",
      },
    },
  },
  { timestamps: true }
);

export default mongoose.model<TravelEntry>("TravelEntry", TravelEntrySchema);
