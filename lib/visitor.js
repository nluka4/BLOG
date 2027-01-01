import { createHmac } from "node:crypto";
import { config } from "../config.js";

// Recognises a reader within one day without storing their IP address.
// The day is part of the hash, so nobody can be followed from one day to the next.
export const visitorHash = (req) => {
  const day = new Date().toISOString().slice(0, 10);
  return createHmac("sha256", config.secret)
    .update(`${day}|${req.ip}|${req.get("user-agent") ?? ""}`)
    .digest("hex");
};

export const isBot = (req) =>
  /bot|crawl|spider|slurp|preview|headlesschrome|lighthouse|facebookexternalhit|curl|wget/i.test(
    req.get("user-agent") || "bot",
  );

export const deviceOf = (req) => {
  const ua = req.get("user-agent") ?? "";
  if (/ipad|tablet|android(?!.*mobile)/i.test(ua)) return "Tablet";
  if (/mobi|iphone/i.test(ua)) return "Phone";
  return "Computer";
};

const known = [
  [/(^|\.)google\./, "Google"],
  [/(^|\.)bing\.com$/, "Bing"],
  [/(^|\.)duckduckgo\.com$/, "DuckDuckGo"],
  [/(^|\.)(facebook\.com|fb\.com)$/, "Facebook"],
  [/(^|\.)instagram\.com$/, "Instagram"],
  [/(^|\.)(t\.co|twitter\.com|x\.com)$/, "X"],
  [/(^|\.)(linkedin\.com|lnkd\.in)$/, "LinkedIn"],
  [/(^|\.)reddit\.com$/, "Reddit"],
  [/(^|\.)youtube\.com$/, "YouTube"],
  [/(^|\.)github\.com$/, "GitHub"],
];

// Turns the address a reader came from into a readable name.
export const sourceOf = (referrer, ownHost) => {
  let url;
  try {
    url = new URL(referrer);
  } catch {
    return "Direct";
  }
  if (url.host === ownHost) return "Direct";
  const host = url.hostname.replace(/^www\./, "");
  return known.find(([pattern]) => pattern.test(host))?.[1] ?? host.slice(0, 255);
};
