import express from "express";
import Joi from "joi";
import * as post from "../controller/postController.js";
import { commentLimit, reactionLimit } from "../middleware/rateLimits.js";
import { numericId, validate } from "../middleware/validate.js";

const viewSchema = Joi.object({ referrer: Joi.string().allow("").max(2000).default("") });
const shareSchema = Joi.object({
  network: Joi.string().valid("facebook", "x", "linkedin", "reddit", "whatsapp", "email", "link").required(),
});
const commentSchema = Joi.object({
  name: Joi.string().trim().min(2).max(80).required(),
  text: Joi.string().trim().min(2).max(2000).required(),
  website: Joi.string().allow("").default(""),
});

const router = express.Router();
router.param("id", numericId);

router.get("/", post.getPosts);
router.get("/:slug", post.getPost);
router.post("/:id/view", reactionLimit, validate(viewSchema), post.requirePublished, post.recordView);
router.post("/:id/like", reactionLimit, post.requirePublished, post.like);
router.delete("/:id/like", reactionLimit, post.requirePublished, post.unlike);
router.post("/:id/share", reactionLimit, validate(shareSchema), post.requirePublished, post.share);
router.post("/:id/comments", commentLimit, validate(commentSchema), post.requirePublished, post.comment);

export default router;
