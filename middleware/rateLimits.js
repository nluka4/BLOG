import { rateLimit } from "express-rate-limit";

const limit = (minutes, max, message, extra = {}) =>
  rateLimit({
    windowMs: minutes * 60 * 1000,
    limit: max,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { status: 429, message, data: null },
    ...extra,
  });

// Only failed sign-ins count.
export const loginLimit = limit(15, 10, "Too many attempts. Try again in 15 minutes.", {
  skipSuccessfulRequests: true,
});
export const commentLimit = limit(10, 5, "You're commenting too quickly. Try again in a few minutes.");
export const reactionLimit = limit(1, 120, "Too many requests. Try again in a minute.");
