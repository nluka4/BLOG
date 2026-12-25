import {
  createPostService,
  deletePostService,
  getAllPostsService,
  getPostByIdService,
  updatePostService,
} from "../models/postModel.js";

//Standardized Response function
const handleResponse = (res, status, message, data = null) => {
  res.status(status).json({
    status,
    message,
    data,
  });
};

export const createPost = async (req, res, next) => {
  const { title, author, text, category } = req.body;
  try {
    const post = await createPostService(title, author, text, category);
    handleResponse(res, 201, "User created sucessfully", post);
  } catch (err) {
    next(err);
  }
};

export const getAllPosts = async (req, res, next) => {
  try {
    const posts = await getAllPostsService();
    handleResponse(res, 200, "Get all Posts sucessfully", posts);
  } catch (err) {
    next(err);
  }
};

export const getPost = async (req, res, next) => {
  try {
    const post = await getPostByIdService(req.params.id);
    if (!post) return handleResponse(res, 404, "User not found");
    handleResponse(res, 200, "Post fetched successfully", post);
  } catch (err) {
    next(err);
  }
};

export const updatePost = async (req, res, next) => {
  const { title, author, category } = req.body;
  try {
    const post = await updatePostService(
      title,
      author,
      category,
      req.params.id,
    );
    if (!post) return handleResponse(res, 404, "User not found");
    handleResponse(res, 201, "User created successfully", post);
  } catch (err) {
    next(err);
  }
};

export const deletePost = async (req, res, next) => {
  try {
    const post = await deletePostService(req.params.id);
    if (!post) return handleResponse(res, 404, "User not found");
    handleResponse(res, 200, "User deleted successfully", deletePost);
  } catch (err) {
    next(err);
  }
};
