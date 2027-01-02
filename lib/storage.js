import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { del, put } from "@vercel/blob";
import { config } from "../config.js";
import { HttpError } from "./httpError.js";

// Where uploaded images are kept: in the uploads folder on your own computer or server,
// or in Vercel Blob when a Blob store is connected. Nothing else needs to know which.

// Saves the image and returns the address it can be seen at.
export const saveImage = async (filename, buffer, mime) => {
  if (config.useBlob) {
    const blob = await put(filename, buffer, {
      access: "public",
      contentType: mime,
      cacheControlMaxAge: 365 * 24 * 60 * 60, // names are never reused, so cache for a year
    });
    return blob.url;
  }
  // Vercel has no lasting disk, so say what is missing instead of losing the image.
  if (config.onVercel) throw new HttpError(409, "Connect a public Blob store to this project in Vercel, then redeploy");
  await mkdir(config.uploadsDir, { recursive: true });
  await writeFile(path.join(config.uploadsDir, filename), buffer);
  return `/uploads/${filename}`;
};

export const deleteImage = async ({ url, filename }) => {
  if (url.startsWith("/uploads/")) await rm(path.join(config.uploadsDir, filename), { force: true });
  else await del(url);
};
