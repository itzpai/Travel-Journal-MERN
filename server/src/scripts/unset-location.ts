import dotenv from "dotenv";
import TravelEntry from "../models/TravelEntry";
import connectDB from "../config/database";

dotenv.config();

const unsetLocation = async () => {
  try {
    await connectDB();

    const result = await TravelEntry.updateMany(
      { location: { $exists: true } },
      { $unset: { location: 1 } },
    );
    console.log(
      `Removed location field from ${result.modifiedCount} travel entries`,
    );

    process.exit(0);
  } catch (error) {
    console.error("Error removing location field:", error);
    process.exit(1);
  }
};

unsetLocation();
