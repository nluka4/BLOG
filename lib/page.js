import { readFile } from "node:fs/promises";
import path from "node:path";
import { config } from "../config.js";
import { findPublishedBySlug } from "../models/postModel.js";

const site = JSON.parse(await readFile(new URL("../site.config.json", import.meta.url), "utf8"));

const escape = (text) =>
  text.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

// React builds the page in the browser, but Google previews, WhatsApp, LinkedIn etc.
// read the raw HTML. So the title, description and image are written into it here.
export const renderPage = async (req, res) => {
  const origin = `${req.protocol}://${req.get("host")}`;
  const slug = req.path.match(/^\/posts\/([^/]+)\/?$/)?.[1];
  const post = slug && (await findPublishedBySlug(slug));
  const knownPage = req.path === "/" || req.path.startsWith("/admin") || post;

  const title = post ? `${post.title} | ${site.title}` : site.title;
  const description = post ? post.excerpt || post.title : site.tagline;
  const image = post?.cover_image && new URL(post.cover_image, origin).href;

  const tags = [
    `<title>${escape(title)}</title>`,
    `<meta name="description" content="${escape(description)}">`,
    `<meta property="og:title" content="${escape(post?.title ?? site.title)}">`,
    `<meta property="og:description" content="${escape(description)}">`,
    `<meta property="og:type" content="${post ? "article" : "website"}">`,
    `<meta property="og:url" content="${escape(origin + req.path)}">`,
    image && `<meta property="og:image" content="${escape(image)}">`,
    image && `<meta name="twitter:card" content="summary_large_image">`,
    post?.keywords.length && `<meta name="keywords" content="${escape(post.keywords.join(", "))}">`,
  ].filter(Boolean);

  const html = await readFile(path.join(config.clientDir, "index.html"), "utf8");
  res
    .status(knownPage ? 200 : 404)
    .type("html")
    .set("Cache-Control", "no-cache")
    .send(html.replace(/<title>.*?<\/title>/, () => tags.join("\n    ")));
};
