import Joi from "joi";
import "./htmlparser.js";
import sanitizeHtml from "sanitize-html";

// A post is a grid: { rows: [ { id, blocks: [ { id, type, span, data } ] } ] }
// Each row is 12 columns wide and holds 1 to 4 blocks whose spans add up to 12.

const id = Joi.string().max(40).required();
const caption = Joi.string().allow("").max(500).default("");
const imageUrl = Joi.string()
  .max(2000)
  .pattern(/^(\/uploads\/[\w.-]+|https:\/\/\S+)$/)
  .messages({ "string.pattern.base": "Images must be uploaded or use an https:// address" });

const image = {
  url: imageUrl.allow("").required(),
  alt: Joi.string().allow("").max(300).default(""),
};

// What each kind of block is allowed to contain. To add a block type, start here.
const blockData = {
  heading: Joi.object({
    text: Joi.string().allow("").max(300).required(),
    level: Joi.number().valid(2, 3, 4).default(2),
    align: Joi.string().valid("left", "center").default("left"),
  }),
  text: Joi.object({ html: Joi.string().allow("").max(100_000).required() }),
  image: Joi.object({
    ...image,
    caption,
    size: Joi.string().valid("small", "medium", "full").default("full"),
  }),
  gallery: Joi.object({
    images: Joi.array().items(Joi.object(image)).max(30).required(),
    columns: Joi.number().valid(2, 3, 4).default(3),
  }),
  youtube: Joi.object({
    videoId: Joi.string().allow("").pattern(/^[\w-]{11}$/).required(),
    caption,
  }),
  code: Joi.object({
    code: Joi.string().allow("").max(50_000).required(),
    language: Joi.string().max(30).default("javascript"),
  }),
  quote: Joi.object({
    text: Joi.string().allow("").max(2000).required(),
    source: Joi.string().allow("").max(200).default(""),
  }),
  callout: Joi.object({
    text: Joi.string().allow("").max(2000).required(),
    tone: Joi.string().valid("note", "tip", "warning").default("note"),
  }),
  divider: Joi.object({}),
};

const types = Object.keys(blockData);

const block = Joi.object({
  id,
  type: Joi.string().valid(...types).required(),
  span: Joi.number().integer().min(3).max(12).required(),
  data: Joi.when("type", {
    switch: types.map((type) => ({ is: type, then: blockData[type].required() })),
  }),
});

const row = Joi.object({
  id,
  blocks: Joi.array()
    .items(block)
    .min(1)
    .max(4)
    .required()
    .custom((blocks, helpers) =>
      blocks.reduce((sum, b) => sum + b.span, 0) === 12 ? blocks : helpers.error("row.width"),
    )
    .messages({ "row.width": "The blocks in a row must add up to 12 columns" }),
});

export const postSchema = Joi.object({
  title: Joi.string().trim().max(250).required(),
  slug: Joi.string().trim().allow("").max(250).default(""),
  excerpt: Joi.string().trim().allow("").max(400).default(""),
  cover_image: imageUrl.allow("", null).default(null),
  cover_alt: Joi.string().allow("").max(300).default(""),
  keywords: Joi.array().items(Joi.string().trim().lowercase().max(60)).max(20).unique().default([]),
  categories: Joi.array().items(Joi.string().trim().max(100)).max(10).unique().default([]),
  content: Joi.object({ rows: Joi.array().items(row).max(300).required() }).required(),
});

// The editor only produces these tags. Anything else, such as <script>, is removed,
// so a post can never run code in a reader's browser.
const cleanHtml = (html) =>
  sanitizeHtml(html, {
    allowedTags: ["p", "br", "strong", "em", "u", "s", "code", "a", "ul", "ol", "li", "h2", "h3", "h4", "blockquote"],
    allowedAttributes: { a: ["href", "target", "rel"] },
    allowedSchemes: ["http", "https", "mailto"],
    transformTags: {
      a: sanitizeHtml.simpleTransform("a", { rel: "noopener noreferrer", target: "_blank" }),
    },
  });

export const cleanContent = (content) => ({
  rows: content.rows.map((r) => ({
    ...r,
    blocks: r.blocks.map((b) =>
      b.type === "text" ? { ...b, data: { html: cleanHtml(b.data.html) } } : b,
    ),
  })),
});

const htmlToText = (html) =>
  sanitizeHtml(html.replace(/<\/(p|li|h\d|blockquote)>|<br\s*\/?>/g, " "), {
    allowedTags: [],
    allowedAttributes: {},
  })
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&");

const blockText = ({ type, data }) => {
  switch (type) {
    case "text":
      return htmlToText(data.html);
    case "code":
      return data.code;
    case "gallery":
      return data.images.map((i) => i.alt).join(" ");
    default:
      return [data.text, data.source, data.alt, data.caption].filter(Boolean).join(" ");
  }
};

// All the words of a post as plain text, for search and reading time.
export const contentToText = (content) =>
  content.rows
    .flatMap((r) => r.blocks.map(blockText))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
