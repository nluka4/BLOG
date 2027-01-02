import multer from "multer";
import { HttpError } from "../lib/httpError.js";

const MAX_MB = 4; // Vercel refuses requests over 4.5 MB. The admin panel shrinks bigger photos first.

const receive = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_MB * 1024 * 1024, files: 1 },
}).single("file");

export const receiveImage = (req, res, next) =>
  receive(req, res, (err) => {
    if (err?.code === "LIMIT_FILE_SIZE") return next(new HttpError(413, `Images can be up to ${MAX_MB} MB`));
    if (err) return next(new HttpError(400, err.message));
    next();
  });

// Looks at the first bytes of the file, because a file name can lie.
// SVG is left out on purpose: an SVG can contain scripts.
export const detectImage = (buffer) => {
  const ascii = (from, to) => buffer.toString("latin1", from, to);
  if (buffer.length < 12) return null;
  if (buffer.readUInt32BE(0) === 0x89504e47) return { mime: "image/png", ext: "png" };
  if (buffer.readUIntBE(0, 3) === 0xffd8ff) return { mime: "image/jpeg", ext: "jpg" };
  if (ascii(0, 4) === "GIF8") return { mime: "image/gif", ext: "gif" };
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return { mime: "image/webp", ext: "webp" };
  if (ascii(4, 12) === "ftypavif") return { mime: "image/avif", ext: "avif" };
  return null;
};
