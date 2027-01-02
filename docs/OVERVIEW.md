# How the blog works

## The path of a request

```
browser → app.js → middleware → route → controller → model → PostgreSQL
```

| Folder | Its one job |
|---|---|
| `routes/` | which address calls which function, and what input it accepts (Joi) |
| `controller/` | reads the request, decides, sends the answer |
| `models/` | all SQL, and nothing else |
| `middleware/` | steps shared by many routes: login check, validation, uploads, limits, errors |
| `lib/` | small helpers: slugs, passwords, cleaning HTML, recognising visitors |
| `data/` | creates and upgrades the tables |
| `client/src/public/` | pages for readers |
| `client/src/admin/` | pages for you; readers never download them |
| `client/src/content/` | draws a post's blocks; used by the blog **and** the editor |
| `tests/` | `npm test` |

Controllers have no `try/catch`: Express 5 passes a rejected `async` function to
`middleware/errorHandler.js` by itself. To answer with an error, `throw new HttpError(404, "...")`.

## How a post is stored

The page is a grid, saved as JSON in `posts.content`:

```json
{ "rows": [
  { "id": "r1", "blocks": [
    { "id": "b1", "type": "image", "span": 5, "data": { "url": "/uploads/..." } },
    { "id": "b2", "type": "text",  "span": 7, "data": { "html": "<p>Hi</p>" } }
  ] }
] }
```

- A row has 12 columns and 1 to 4 blocks. Their `span` values always add up to 12.
- On a phone the blocks stack, in the same order.
- `posts.text` holds the same words without formatting. Search reads that column.

`lib/content.js` checks every saved post against these rules and removes dangerous HTML.

## The editor

| File in `client/src/admin/editor/` | What it does |
|---|---|
| `grid.ts` | inserting, moving, resizing and removing blocks, as pure functions |
| `findTarget.ts` | turns the mouse position into "above row 2" or "left of this block" |
| `Canvas.tsx` | the page with its blocks, drop markers and resize lines |
| `BlockEditor.tsx` | typing inside each kind of block |
| `SettingsPanel.tsx` | the right-hand side |
| `usePostEditor.ts` | undo, redo, autosave, publishing |

Drafts save themselves 1.5 seconds after you stop. Published posts wait for **Update**,
so readers never see half-finished edits.

### Adding a new kind of block

1. `lib/content.js`: what it may contain
2. `client/src/shared/types.ts`: its type
3. `client/src/admin/editor/blocks.ts`: name, icon and empty state
4. `client/src/content/BlockView.tsx`: how readers see it
5. `client/src/admin/editor/BlockEditor.tsx`: how you edit it

TypeScript reports an error for steps 3 to 5 until they're done.

## The database

`data/createTable.js` creates the original tables and `data/migrations/` changes them from there.

| Table | Contents |
|---|---|
| `users`, `sessions` | the admin and where they're signed in |
| `posts`, `categories`, `post_categories` | posts; one post can have several categories |
| `comments` | wait as `pending` until approved |
| `media` | uploaded images (the files are in `uploads/`, or in Vercel Blob) |
| `post_views` | one row per visit: source, device, seconds, scroll depth |
| `post_likes`, `post_shares` | one like per reader; clicks on share links |
| `searches` | what readers typed in the search box |

## What the numbers mean

- **Views:** refreshing within 30 minutes isn't a new view. Your own visits (while signed in) and bots don't count.
- **Visitors:** different people *per day*. Someone who comes on Monday and Tuesday counts as two,
  because visitors are deliberately not recognised from one day to the next. No IP address is stored.
- **Reading time:** only while the tab is visible.
- **Shares:** clicks on a share link. Whether the person then really posted it can't be known.
- **Keywords:** the ones you set on posts, with the views of those posts. Google doesn't tell websites
  what people searched for; for that, connect the blog to Google Search Console.

## Security

- Passwords are stored as scrypt hashes, sessions as hashes of a random cookie that JavaScript can't read.
- Everything under `/api/admin` requires the admin (`routes/admin.route.js`).
- Sign-in, comments and likes are rate limited.
- Uploads are checked by their contents, renamed, and limited to 4 MB (the admin panel shrinks bigger photos first). SVG is refused because it can contain scripts.
- All SQL values go through `$1, $2`, and post HTML is cleaned on the server.
