import multer from "multer";
import path from "path";
import fs from "fs";
import { AppError } from "../utils/errorHandler.js";

// Create uploads directory if it doesn't exist
const uploadsDir = "public/uploads";
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadsDir);
  },
  filename: function (req, file, cb) {
    const filename = Date.now() + "-" + file.originalname;
    cb(null, filename);
  },
});

// File type validation
const fileFilter = (req, file, cb) => {
  // Only allow PDFs
  if (file.mimetype !== "application/pdf") {
    return cb(new AppError("Only PDF files are allowed", 400), false);
  }

  // Check file extension
  const ext = path.extname(file.originalname).toLowerCase();
  if (ext !== ".pdf") {
    return cb(
      new AppError("Invalid file extension. Only .pdf allowed", 400),
      false,
    );
  }

  cb(null, true);
};

export const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
});
