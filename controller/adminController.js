import { randomUUID } from "node:crypto";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { config } from "../config.js";
import { cleanContent, contentToText } from "../lib/content.js";
import { HttpError } from "../lib/httpError.js";
import { respond } from "../lib/respond.js";
import { detectImage } from "../middleware/upload.js";
import { getAnalytics } from "../models/analyticsModel.js";
import { listCategoryNames } from "../models/categoryModel.js";
import * as comments from "../models/commentModel.js";
import * as media from "../models/mediaModel.js";
import * as posts from "../models/postModel.js";

const found = (value, what) => {
  if (!value) throw new HttpError(404, `${what} not found`);
  return value;
};

// ---- Posts ----
export const getPosts = async (req, res) => respond(res, 200, "Posts", await posts.listForAdmin());

export const getPost = async (req, res) =>
  respond(res, 200, "Post", found(await posts.findById(req.params.id), "Post"));

export const createPost = async (req, res) => {
  const id = await posts.createPost(req.user.user_id, "Untitled post");
  respond(res, 201, "Post created", await posts.findById(id));
};

export const updatePost = async (req, res) => {
  const content = cleanContent(req.body.content);
  found(
    await posts.updatePost(req.params.id, { ...req.body, content, text: contentToText(content) }),
    "Post",
  );
  respond(res, 200, "Post saved", await posts.findById(req.params.id));
};

export const setPostStatus = async (req, res) => {
  const { status } = req.body;
  const post = found(await posts.findById(req.params.id), "Post");
  if (status === "published" && post.content.rows.length === 0) {
    throw new HttpError(400, "Add at least one block before publishing");
  }
  await posts.setStatus(req.params.id, status);
  respond(res, 200, status === "published" ? "Post published" : "Post moved to drafts", await posts.findById(req.params.id));
};

export const deletePost = async (req, res) =>
  respond(res, 200, "Post deleted", found(await posts.deletePost(req.params.id), "Post"));

export const getCategories = async (req, res) => respond(res, 200, "Categories", await listCategoryNames());

// ---- Comments ----
export const getComments = async (req, res) => respond(res, 200, "Comments", await comments.listAllComments());

export const setCommentStatus = async (req, res) => {
  found(await comments.setCommentStatus(req.params.id, req.body.status), "Comment");
  respond(res, 200, "Comment updated");
};

export const deleteComment = async (req, res) => {
  found(await comments.deleteComment(req.params.id), "Comment");
  respond(res, 200, "Comment deleted");
};

// ---- Media ----
const withUrl = (item) => ({ ...item, url: `/uploads/${item.filename}` });

export const getMedia = async (req, res) =>
  respond(res, 200, "Media", (await media.listMedia()).map(withUrl));

export const uploadMedia = async (req, res) => {
  const type = req.file && detectImage(req.file.buffer);
  if (!type) throw new HttpError(400, "Choose a JPG, PNG, WebP, GIF or AVIF image");
  // The name on disk is ours, never the uploader's.
  const filename = `${randomUUID()}.${type.ext}`;
  await mkdir(config.uploadsDir, { recursive: true });
  await writeFile(path.join(config.uploadsDir, filename), req.file.buffer);
  const item = await media.addMedia({
    filename,
    // Browsers send the name as UTF-8 but multer reads it as latin1.
    originalName: Buffer.from(req.file.originalname, "latin1").toString("utf8"),
    mime: type.mime,
    size: req.file.size,
  });
  respond(res, 201, "Image uploaded", withUrl({ ...item, used_in: 0 }));
};

export const deleteMedia = async (req, res) => {
  const item = found((await media.listMedia()).find((m) => m.media_id === Number(req.params.id)), "Image");
  if (item.used_in > 0) throw new HttpError(409, "This image is used in a post. Remove it there first.");
  await media.deleteMedia(item.media_id);
  await rm(path.join(config.uploadsDir, item.filename), { force: true });
  respond(res, 200, "Image deleted");
};

// ---- Analytics ----
const validTimeZone = (value) => {
  try {
    return new Intl.DateTimeFormat("en", { timeZone: value }).resolvedOptions().timeZone;
  } catch {
    return "UTC";
  }
};

const period = (req) => ({
  days: [7, 30, 90, 365].includes(Number(req.query.days)) ? Number(req.query.days) : 30,
  timeZone: validTimeZone(String(req.query.tz ?? "UTC")),
});

export const getBlogAnalytics = async (req, res) =>
  respond(res, 200, "Analytics", await getAnalytics(period(req)));

export const getPostAnalytics = async (req, res) => {
  const { content, ...post } = found(await posts.findById(req.params.id), "Post");
  respond(res, 200, "Analytics", { post, ...(await getAnalytics({ ...period(req), postId: post.post_id })) });
};
