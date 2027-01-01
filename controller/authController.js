import { SESSION_COOKIE } from "../middleware/auth.js";
import { config } from "../config.js";
import { cookieOptions, readCookie } from "../lib/cookies.js";
import { HttpError } from "../lib/httpError.js";
import { hashPassword, verifyPassword } from "../lib/password.js";
import { respond } from "../lib/respond.js";
import { createSession, deleteSession } from "../models/sessionModel.js";
import { findAdminByEmail } from "../models/userModel.js";

const publicUser = ({ user_id, username, email }) => ({ user_id, username, email });

// Checked when the email doesn't exist, so both cases take equally long
// and the response time doesn't reveal which emails are real.
const dummyHash = hashPassword("nobody has this password");

export const login = async (req, res) => {
  const user = await findAdminByEmail(req.body.email);
  const correct = await verifyPassword(req.body.password, user?.password ?? (await dummyHash));
  if (!user || !correct) throw new HttpError(401, "Wrong email or password");
  const token = await createSession(user.user_id);
  res.cookie(SESSION_COOKIE, token, cookieOptions(req, config.sessionDays));
  respond(res, 200, "Signed in", publicUser(user));
};

export const logout = async (req, res) => {
  const token = readCookie(req, SESSION_COOKIE);
  if (token) await deleteSession(token);
  res.clearCookie(SESSION_COOKIE, { path: "/" });
  respond(res, 200, "Signed out");
};

export const me = (req, res) => respond(res, 200, "Current user", req.user ? publicUser(req.user) : null);
