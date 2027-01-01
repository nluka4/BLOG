import { existsSync } from "node:fs";
import express from "express";
import helmet from "helmet";
import Joi from "joi";
import { config } from "./config.js";
import * as post from "./controller/postController.js";
import { HttpError } from "./lib/httpError.js";
import { renderPage } from "./lib/page.js";
import { loadUser } from "./middleware/auth.js";
import errorHandling from "./middleware/errorHandler.js";
import { reactionLimit } from "./middleware/rateLimits.js";
import { validate } from "./middleware/validate.js";
import adminRouter from "./routes/admin.route.js";
import authRouter from "./routes/auth.route.js";
import postRouter from "./routes/post.route.js";

const progressSchema = Joi.object({
  view_id: Joi.string().uuid().required(),
  seconds: Joi.number().integer().min(0).max(3600).required(),
  scroll: Joi.number().integer().min(0).max(100).required(),
});
const searchSchema = Joi.object({ term: Joi.string().trim().min(2).max(100).required() });

export const app = express();
app.set("trust proxy", config.trustProxy);

// Order matters: a request passes through these from top to bottom.

// 1. Security headers, including which sites may supply images and videos.
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        "img-src": ["'self'", "data:", "blob:", "https:"],
        "frame-src": ["https://www.youtube-nocookie.com"],
        "upgrade-insecure-requests": null,
      },
    },
    // YouTube refuses to play embeds that don't say which site they are on.
    referrerPolicy: { policy: "strict-origin-when-cross-origin" },
  }),
);

// 2. Uploaded images. Their names never change, so browsers may cache them for good.
app.use("/uploads", express.static(config.uploadsDir, { immutable: true, maxAge: "365d", index: false }));

// 3. The API.
app.use("/api", express.json({ limit: "2mb" }), loadUser);
app.use("/api/auth", authRouter);
app.use("/api/admin", adminRouter);
app.use("/api/posts", postRouter);
app.get("/api/categories", post.getCategories);
app.post("/api/views/progress", reactionLimit, validate(progressSchema), post.reportProgress);
app.post("/api/searches", reactionLimit, validate(searchSchema), post.recordSearch);
app.use(["/api", "/uploads"], () => {
  throw new HttpError(404, "Not found");
});

// 4. The built React app. During development Vite serves it instead.
if (existsSync(config.clientDir)) {
  app.use("/assets", express.static(`${config.clientDir}/assets`, { immutable: true, maxAge: "365d" }));
  app.use(express.static(config.clientDir, { index: false }));
  app.get("/{*path}", renderPage);
}

// 5. Errors from everything above end up here.
app.use(errorHandling);
