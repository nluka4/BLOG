import { randomUUID } from "node:crypto";
import { cookieOptions, readCookie } from "../lib/cookies.js";
import { HttpError } from "../lib/httpError.js";
import { respond } from "../lib/respond.js";
import { deviceOf, isBot, sourceOf, visitorHash } from "../lib/visitor.js";
import { listPublicCategories } from "../models/categoryModel.js";
import * as comments from "../models/commentModel.js";
import * as engagement from "../models/engagementModel.js";
import * as posts from "../models/postModel.js";

// What readers can do. No try/catch here: Express 5 passes a rejected
// async function to the error handler by itself.

const PAGE_SIZE = 10;
const READER_COOKIE = "reader";

const queryText = (value) => (typeof value === "string" ? value.trim().slice(0, 100) : "");

export const getPosts = async (req, res) => {
  const page = Math.min(Math.max(1, parseInt(req.query.page, 10) || 1), 10_000);
  const result = await posts.listPublished({
    search: queryText(req.query.search),
    category: queryText(req.query.category),
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
  });
  respond(res, 200, "Posts", { ...result, page, pages: Math.ceil(result.total / PAGE_SIZE) });
};

export const getPost = async (req, res) => {
  const post = await posts.findPublishedBySlug(req.params.slug);
  if (!post) throw new HttpError(404, "Post not found");
  const [approved, { liked }] = await Promise.all([
    comments.listApproved(post.post_id),
    engagement.likeState(post.post_id, readerId(req)),
  ]);
  respond(res, 200, "Post", { ...post, comments: approved, liked });
};

export const getCategories = async (req, res) =>
  respond(res, 200, "Categories", await listPublicCategories());

// Runs before every /:id route below, so drafts can't be liked or commented on.
export const requirePublished = async (req, res, next) => {
  if (!(await posts.isPublished(req.params.id))) throw new HttpError(404, "Post not found");
  next();
};

// Your own visits and search-engine bots are not counted.
export const recordView = async (req, res) => {
  if (req.user || isBot(req)) return respond(res, 200, "Not counted", { view_id: null });
  const viewId = await engagement.recordView({
    postId: req.params.id,
    visitor: visitorHash(req),
    source: sourceOf(req.body.referrer, req.get("host")),
    device: deviceOf(req),
  });
  respond(res, 201, "View recorded", { view_id: viewId });
};

export const reportProgress = async (req, res) => {
  const { view_id, seconds, scroll } = req.body;
  await engagement.updateView(view_id, visitorHash(req), seconds, scroll);
  res.status(204).end();
};

const uuid = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const readerId = (req) => {
  const value = readCookie(req, READER_COOKIE);
  return uuid.test(value) ? value : undefined;
};

// The cookie is only set when someone likes a post, so their like can be remembered and undone.
export const like = async (req, res) => {
  let reader = readerId(req);
  if (!reader) {
    reader = randomUUID();
    res.cookie(READER_COOKIE, reader, cookieOptions(req, 365));
  }
  await engagement.addLike(req.params.id, reader);
  respond(res, 200, "Liked", await engagement.likeState(req.params.id, reader));
};

export const unlike = async (req, res) => {
  const reader = readerId(req);
  if (reader) await engagement.removeLike(req.params.id, reader);
  respond(res, 200, "Like removed", await engagement.likeState(req.params.id, reader));
};

export const share = async (req, res) => {
  if (!req.user) await engagement.addShare(req.params.id, req.body.network);
  res.status(204).end();
};

export const comment = async (req, res) => {
  const { name, text, website } = req.body;
  // "website" is hidden from people. Only bots fill it in, and they get a normal answer.
  if (!website) await comments.addComment(req.params.id, name, text);
  respond(res, 201, "Thanks! Your comment will appear once it's approved.");
};

export const recordSearch = async (req, res) => {
  if (!req.user && !isBot(req)) {
    const { total } = await posts.listPublished({ search: req.body.term, limit: 1, offset: 0 });
    await engagement.addSearch(req.body.term, total);
  }
  res.status(204).end();
};
