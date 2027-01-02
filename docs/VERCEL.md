# Putting the blog on Vercel

On Vercel the blog needs three things your computer gives it for free: a database, a place for
images, and a secret. You set them up once. After that, every push to the connected branch deploys.

## 1. Database

1. In your Vercel project open **Storage** and create a **Neon** (Postgres) database.
   Pick Washington, D.C. as the region: Vercel runs the server there by default, and the blog is
   fastest when both are in the same place.
2. Connect it to the blog's project. This adds `DATABASE_URL` for you.

## 2. Images

1. In **Storage**, create a **Blob** store. Choose **public** access: readers must be able to see the
   images, and it can't be changed later.
2. Connect it to the same project. This adds `BLOB_STORE_ID` for you.

## 3. Secret

Create a random value on your computer:

```
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

In **Settings > Environment Variables** add it as `APP_SECRET`. Don't reuse the one in `.env`.

Leave the build and install commands in Vercel's settings alone; `vercel.json` sets them.

## 4. Deploy

Push, or press **Redeploy** on the last deployment. New variables only apply to new deployments.
The build creates the tables by itself.

## 5. Your admin account

The hosted database starts empty. Copy its connection address from Neon (open the
database under **Storage**; Vercel itself may hide the saved value). Then run this in PowerShell, in
the project folder:

```
$env:DATABASE_URL = "paste the address here"
npm run create-admin
Remove-Item Env:DATABASE_URL
```

Don't put this address in `.env`: then `npm run dev` would change your real blog.

## If something goes wrong

| What you see | What to do |
|---|---|
| The build says `DATABASE_URL` or `APP_SECRET` is missing | Steps 1 and 3, then redeploy |
| "Connect a public Blob store..." when uploading | Step 2, then redeploy |
| "Unexpected end of form" when uploading | Add the variable `NODEJS_HELPERS` with the value `0`, then redeploy |
| "Something went wrong on the server" | The real error is in Vercel under **Logs** |

## How it differs from your computer

| | On your computer | On Vercel |
|---|---|---|
| Starts from | `server.js` | `api/index.js` |
| Database | Docker | `DATABASE_URL` |
| Images | `uploads/` | Blob store |
| React files | Express | Vercel, from `public/` |
| Tables updated | at every start | at every build (`scripts/vercelBuild.js`) |

- The two databases are separate. Posts written on your computer don't appear online.
- Preview deployments use the same database as the real blog, unless you give them their own in Neon.
- Limits on sign-in attempts and comments are counted per running copy of the app. Vercel can run
  several copies, so the limits are looser there. Use a long password.
