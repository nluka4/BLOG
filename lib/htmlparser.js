import { createRequire } from "node:module";
import * as htmlparser2 from "htmlparser2";

// sanitize-html loads htmlparser2 with require(), but htmlparser2 only supports import.
// Plain Node allows that mix; Vercel doesn't. So it is imported here and put in require()'s
// cache, where sanitize-html finds it. Import this file before sanitize-html.
const require = createRequire(createRequire(import.meta.url).resolve("sanitize-html"));
const filename = require.resolve("htmlparser2");

require.cache[filename] ??= { id: filename, filename, loaded: true, children: [], exports: htmlparser2 };
