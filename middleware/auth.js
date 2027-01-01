import { readCookie } from "../lib/cookies.js";
import { HttpError } from "../lib/httpError.js";
import { findSessionUser } from "../models/sessionModel.js";

export const SESSION_COOKIE = "session";

// Puts the signed-in admin on req.user, or leaves it empty.
export const loadUser = async (req, res, next) => {
  const token = readCookie(req, SESSION_COOKIE);
  if (token) req.user = await findSessionUser(token);
  next();
};

export const requireAdmin = (req, res, next) => {
  if (req.user?.user_role !== "admin") throw new HttpError(401, "Please sign in");
  next();
};
