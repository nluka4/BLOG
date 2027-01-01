import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { draft, row, startBlog, textBlock } from "./helpers.js";

let blog, admin, reader;
before(async () => {
  blog = await startBlog("posts");
  admin = await blog.admin();
  reader = blog.visitor();
});
after(() => blog.stop());

const create = async (changes, publish = true) => {
  const { data } = await admin("POST", "/api/admin/posts");
  const saved = await admin("PUT", `/api/admin/posts/${data.post_id}`, draft(changes));
  assert.equal(saved.status, 200, saved.message);
  if (publish) await admin("PUT", `/api/admin/posts/${data.post_id}/status`, { status: "published" });
  return saved.data;
};

test("the admin API is closed to visitors", async () => {
  for (const [method, url] of [
    ["GET", "/api/admin/posts"],
    ["POST", "/api/admin/posts"],
    ["DELETE", "/api/admin/posts/1"],
    ["POST", "/api/admin/media"],
    ["GET", "/api/admin/analytics"],
  ]) {
    assert.equal((await reader(method, url)).status, 401, `${method} ${url}`);
  }
});

test("signing in checks the password, and signing out ends the session", async () => {
  const request = blog.visitor();
  const login = (password, email = "admin@example.test") => request("POST", "/api/auth/login", { email, password });
  assert.equal((await login("wrong")).status, 401);
  assert.equal((await login("test-password-1", "nobody@example.test")).status, 401);
  const ok = await login("test-password-1");
  assert.equal(ok.status, 200);
  assert.match(ok.headers.getSetCookie()[0], /HttpOnly; SameSite=Strict/);
  assert.equal(ok.data.password, undefined);
  assert.equal((await request("GET", "/api/admin/posts")).status, 200);
  await request("POST", "/api/auth/logout");
  assert.equal((await request("GET", "/api/admin/posts")).status, 401);
});

test("drafts stay private until they are published", async () => {
  const post = await create({ title: "Šta je Đavolski dobar JS?" }, false);
  assert.equal(post.slug, "sta-je-djavolski-dobar-js");
  assert.equal((await reader("GET", `/api/posts/${post.slug}`)).status, 404);
  assert.equal((await reader("POST", `/api/posts/${post.post_id}/like`)).status, 404);
  await admin("PUT", `/api/admin/posts/${post.post_id}/status`, { status: "published" });
  assert.equal((await reader("GET", `/api/posts/${post.slug}`)).status, 200);
  await admin("PUT", `/api/admin/posts/${post.post_id}/status`, { status: "draft" });
  assert.equal((await reader("GET", `/api/posts/${post.slug}`)).status, 404);
});

test("an empty post can't be published", async () => {
  const { data } = await admin("POST", "/api/admin/posts");
  assert.equal((await admin("PUT", `/api/admin/posts/${data.post_id}/status`, { status: "published" })).status, 400);
});

test("two posts with the same title get different addresses", async () => {
  const [a, b] = [await create({ title: "Same" }), await create({ title: "Same" })];
  assert.equal(a.slug, "same");
  assert.equal(b.slug, "same-2");
});

test("dangerous HTML is removed from text blocks", async () => {
  const html = '<p onclick="x()">Hi <strong>you</strong><script>alert(1)</script><a href="javascript:x()">a</a></p>';
  const post = await create({ title: "Unsafe", content: { rows: [row(textBlock(html))] } });
  const saved = post.content.rows[0].blocks[0].data.html;
  assert.doesNotMatch(saved, /script|onclick/);
  assert.match(saved, /<strong>you<\/strong>/);
});

test("invalid grids are refused", async () => {
  const { data } = await admin("POST", "/api/admin/posts");
  const save = (rows) => admin("PUT", `/api/admin/posts/${data.post_id}`, draft({ content: { rows } }));
  const block = (type, blockData) => ({ id: "x", type, span: 12, data: blockData });
  assert.equal((await save([row(textBlock("a", 6))])).status, 400);
  assert.equal((await save([row(block("iframe", {}))])).status, 400);
  assert.equal((await save([row(block("youtube", { videoId: "https://evil" }))])).status, 400);
  assert.equal((await save([row(block("image", { url: "javascript:alert(1)" }))])).status, 400);
  assert.equal((await save([row(textBlock("a", 4), textBlock("b", 8))])).status, 200);
});

test("search and categories find the right posts", async () => {
  await create({ title: "Postgres tips", categories: ["Database"], content: { rows: [row(textBlock("<p>Indexes are 100% great</p>"))] } });
  await create({ title: "Grid tips", categories: ["CSS"], keywords: ["layout"] });
  const titles = async (query) => (await reader("GET", `/api/posts?${query}`)).data.posts.map((p) => p.title);
  assert.deepEqual(await titles("search=indexes"), ["Postgres tips"]);
  assert.deepEqual(await titles("search=100%25"), ["Postgres tips"]);
  assert.deepEqual(await titles("search=layout"), ["Grid tips"]);
  assert.deepEqual(await titles("category=CSS"), ["Grid tips"]);
  assert.deepEqual(await titles("search=nothing-matches"), []);
  const { data } = await reader("GET", "/api/categories");
  assert.deepEqual(data.find((c) => c.name === "CSS"), { name: "CSS", posts: 1 });
});

test("images are checked by content, and can't be deleted while in use", async () => {
  const upload = (bytes, name) => {
    const form = new FormData();
    form.append("file", new Blob([bytes]), name);
    return admin("POST", "/api/admin/media", form);
  };
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
  assert.equal((await upload("<script>alert(1)</script>", "photo.png")).status, 400);
  const { status, data } = await upload(png, "../../šuma.html");
  assert.equal(status, 201);
  assert.match(data.url, /^\/uploads\/[\w-]+\.png$/);
  assert.equal((await reader("GET", data.url)).headers.get("content-type"), "image/png");

  const post = await create({ title: "With image", cover_image: data.url });
  assert.equal((await admin("DELETE", `/api/admin/media/${data.media_id}`)).status, 409);
  await admin("DELETE", `/api/admin/posts/${post.post_id}`);
  assert.equal((await admin("DELETE", `/api/admin/media/${data.media_id}`)).status, 200);
  assert.equal((await reader("GET", data.url)).status, 404);
});
