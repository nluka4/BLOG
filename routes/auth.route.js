import express from "express";
import Joi from "joi";
import { login, logout, me } from "../controller/authController.js";
import { loginLimit } from "../middleware/rateLimits.js";
import { validate } from "../middleware/validate.js";

const loginSchema = Joi.object({
  email: Joi.string().max(150).required(),
  password: Joi.string().max(200).required(),
});

const router = express.Router();

router.post("/login", loginLimit, validate(loginSchema), login);
router.post("/logout", logout);
router.get("/me", me);

export default router;
