import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { test } from "node:test";
import { promisify } from "node:util";

// Vercel's loader can't require() packages that only support import, although plain Node can.
// Switching that Node feature off shows here what would otherwise only crash online.
const runLikeVercel = async (code) => {
  const flags = ["--no-experimental-require-module", "--input-type=module", "--eval"];
  const { stdout } = await promisify(execFile)(process.execPath, [...flags, `${code}; process.exit();`]);
  return stdout;
};

test("the app starts without require() of import-only packages", async () => {
  await runLikeVercel('await import("./api/index.js")');
});

test("text is still cleaned there", async () => {
  const html = await runLikeVercel(`
    const { cleanContent } = await import("./lib/content.js");
    const html = '<p onclick="x()">Hi <strong>you</strong><script>x()</script><a href="javascript:x()">a</a></p>';
    const { rows } = cleanContent({ rows: [{ blocks: [{ type: "text", data: { html } }] }] });
    process.stdout.write(rows[0].blocks[0].data.html)`);
  assert.equal(html, '<p>Hi <strong>you</strong><a rel="noopener noreferrer" target="_blank">a</a></p>');
});
