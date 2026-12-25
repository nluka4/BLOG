import express from "express";
import {
  createPost,
  deletePost,
  getAllPosts,
  getPost,
  updatePost,
} from "../controller/postController.js";

const router = express.Router();

router.post("/post", createPost);
router.get("/post", getAllPosts);
router.get("/post/:id", getPost);
router.put("/post/:id", updatePost);
router.delete("/post/:id", deletePost);
export default router;
