import express from "express";
import Joi from "joi";
import * as admin from "../controller/adminController.js";
import { postSchema } from "../lib/content.js";
import { requireAdmin } from "../middleware/auth.js";
import { receiveImage } from "../middleware/upload.js";
import { numericId, validate } from "../middleware/validate.js";

const oneOf = (...values) => Joi.object({ status: Joi.string().valid(...values).required() });

const router = express.Router();
router.param("id", numericId);

// Everything below this line needs a signed-in admin.
router.use(requireAdmin);

router.get("/posts", admin.getPosts);
router.post("/posts", admin.createPost);
router.get("/posts/:id", admin.getPost);
router.put("/posts/:id", validate(postSchema), admin.updatePost);
router.put("/posts/:id/status", validate(oneOf("draft", "published")), admin.setPostStatus);
router.delete("/posts/:id", admin.deletePost);
router.get("/posts/:id/analytics", admin.getPostAnalytics);

router.get("/categories", admin.getCategories);

router.get("/comments", admin.getComments);
router.put("/comments/:id/status", validate(oneOf("pending", "approved", "spam")), admin.setCommentStatus);
router.delete("/comments/:id", admin.deleteComment);

router.get("/media", admin.getMedia);
router.post("/media", receiveImage, admin.uploadMedia);
router.delete("/media/:id", admin.deleteMedia);

router.get("/analytics", admin.getBlogAnalytics);

export default router;
