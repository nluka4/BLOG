import express from "express";

const router = express.Router();

router.get("/post", getAllPorsts);
router.get("/post/:id", getPost);
router.post("/post", createPost);
router.put("/post/:id", updatePost);
router.delete("/post/:id", deletePost);
export default router;
