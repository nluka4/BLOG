import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { draft, startBlog } from "./helpers.js";

let blog, admin, post;
before(async () => {
  blog = await startBlog("engagement");
  admin = await blog.admin();
  const { data } = await admin("POST", "/api/admin/posts");
  await admin("PUT", `/api/admin/posts/${data.post_id}`, draft({ keywords: ["JavaScript", "sets"] }));
  post = (await admin("PUT", `/api/admin/posts/${data.post_id}/status`, { status: "published" })).data;
});
after(() => blog.stop());

const url = (action) => `/api/posts/${post.post_id}/${action}`;
const stats = async () => (await admin("GET", `/api/admin/posts/${post.post_id}/analytics?days=7&tz=Europe/Belgrade`)).data;

test("views: refreshes, bots and the admin are not counted twice or at all", async () => {
  const laptop = blog.visitor("Mozilla/5.0 (Windows NT 10.0)");
  const phone = blog.visitor("Mozilla/5.0 (iPhone) Mobile");
  const first = await laptop("POST", url("view"), { referrer: "https://www.google.com/" });
  const refresh = await laptop("POST", url("view"), { referrer: "" });
  assert.equal(refresh.data.view_id, first.data.view_id);
  await phone("POST", url("view"), { referrer: "https://news.example.org/a?b=c" });
  assert.equal((await blog.visitor("Googlebot/2.1")("POST", url("view"), {})).data.view_id, null);
  assert.equal((await admin("POST", url("view"), {})).data.view_id, null);

  const progress = (who, seconds, scroll) =>
    who("POST", "/api/views/progress", { view_id: first.data.view_id, seconds, scroll });
  await progress(laptop, 20, 10);
  await progress(blog.visitor("Same laptop, other network"), 60, 80); // still the same view
  await progress(laptop, 30, 50); // late report: must not lower the numbers

  const data = await stats();
  assert.deepEqual(data.totals.views, { now: 2, before: 0 });
  assert.equal(data.totals.visitors.now, 2);
  assert.equal(data.totals.readSeconds.now, 60);
  assert.deepEqual(data.sources, [{ name: "Google", value: 1 }, { name: "news.example.org", value: 1 }]);
  assert.deepEqual(data.devices.map((d) => d.name).sort(), ["Computer", "Phone"]);
  assert.deepEqual(data.depth.map((d) => d.value), [1, 1, 1, 0]);
  assert.equal(data.daily.length, 7);
  assert.equal(data.daily.at(-1).views, 2);
  assert.deepEqual(data.keywords.map((k) => [k.name, k.views]), [["javascript", 2], ["sets", 2]]);
});

test("a reader can like once and take it back", async () => {
  const [one, two] = [blog.visitor(), blog.visitor()];
  await one("POST", url("like"));
  assert.deepEqual((await one("POST", url("like"))).data, { likes: 1, liked: true });
  assert.deepEqual((await two("POST", url("like"))).data, { likes: 2, liked: true });
  assert.equal((await one("GET", `/api/posts/${post.slug}`)).data.liked, true);
  assert.deepEqual((await one("DELETE", url("like"))).data, { likes: 1, liked: false });
  assert.equal((await stats()).totals.likes.now, 1);
});

test("comments wait for approval, and spam bots are dropped", async () => {
  const reader = blog.visitor();
  assert.equal((await reader("POST", url("comments"), { name: "Ana", text: "Super <b>post</b>" })).status, 201);
  assert.equal((await reader("POST", url("comments"), { name: "Bot", text: "Buy", website: "x" })).status, 201);
  const shown = async () => (await reader("GET", `/api/posts/${post.slug}`)).data.comments;
  assert.equal((await shown()).length, 0);
  const { data: all } = await admin("GET", "/api/admin/comments");
  assert.equal(all.length, 1);
  await admin("PUT", `/api/admin/comments/${all[0].comment_id}/status`, { status: "approved" });
  assert.equal((await shown())[0].comment_body, "Super <b>post</b>");
});

test("shares and searches are recorded", async () => {
  const reader = blog.visitor();
  assert.equal((await reader("POST", url("share"), { network: "reddit" })).status, 204);
  assert.equal((await reader("POST", url("share"), { network: "myspace" })).status, 400);
  await reader("POST", "/api/searches", { term: "JavaScript" });
  await reader("POST", "/api/searches", { term: "rust" });
  await reader("POST", "/api/searches", { term: "rust" });
  const { data } = await admin("GET", "/api/admin/analytics?days=30&tz=not-a-zone");
  assert.deepEqual(data.shareNetworks, [{ name: "reddit", value: 1 }]);
  assert.deepEqual(data.searches, [
    { name: "rust", times: 2, results: 0 },
    { name: "javascript", times: 1, results: 1 },
  ]);
  assert.equal(data.topPosts[0].shares, 1);
});

test("unknown addresses answer 404, broken JSON answers 400", async () => {
  const reader = blog.visitor();
  assert.equal((await reader("GET", "/api/nope")).status, 404);
  assert.equal((await reader("POST", "/api/posts/abc/like")).status, 404);
  assert.equal((await reader("POST", url("share"), undefined)).status, 400);
});
