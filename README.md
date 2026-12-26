# crochet.designer

A working demo of an online shop for handmade crochet clothing, live at https://the-crochet.vercel.app. Nothing is sold or shipped. React frontend, Express backend. Data lives in SQLite locally and in Vercel Blob on the live site.

## Run it

You need Node 22.13 or newer. Install once:

```bash
npm install --prefix backend && npm install --prefix frontend
```

While developing, run these in two terminals, then open http://localhost:3000:

```bash
npm run dev --prefix backend
```

```bash
npm start --prefix frontend
```

For production, build the frontend and let the backend serve everything on http://localhost:4000:

```bash
npm run build --prefix frontend && NODE_ENV=production npm start --prefix backend
```

With `NODE_ENV=production` the login cookie is only sent over HTTPS (browsers make an exception for localhost).

| Variable | Use |
| --- | --- |
| `PORT` | Backend port. Default 4000. |
| `DB_FILE` | Where the database lives. Default `backend/data/shop.db`. Put it on a persistent disk when hosting. |
| `ADMIN_PASSWORD` | Password for `/admin`, 12 characters or more. The page is off without it. |
| `SAVE_SUBMISSIONS` | Set to `true` to keep orders, messages and newsletter signups. Off by default, because the site is a demo. |
| `TRUST_PROXY` | Set to `1` when hosted behind one reverse proxy, so rate limits count visitors separately. |

## The demo

- `/` is the front page, with the **Try demo** button.
- `/demo` is the shop as a customer sees it. Checkout can fill in sample details.
- `/demo/admin` is the shop as its owner sees it. It mixes invented customers with whatever this visitor did, and explains what happened to each order.

The demo admin panel is kept in the visitor's own browser (`frontend/src/demo.js`), so nobody can read what someone else typed. The backend checks orders, messages and signups, but doesn't save them. Accounts are saved, so that login works.

To run a real shop, set `SAVE_SUBMISSIONS=true` and change the demo wording on the pages.

## Read orders and messages

No emails are sent, so check the admin page: `/admin`. With `SAVE_SUBMISSIONS` on, it lists orders, messages and newsletter signups, and lets you mark each order new, confirmed, shipped or cancelled.

It stays off until you set `ADMIN_PASSWORD` (12 characters or more). On Vercel, add it under Settings, Environment Variables, then redeploy. Locally:

```bash
ADMIN_PASSWORD='choose-a-long-one' npm run dev --prefix backend
```

A login lasts 12 hours. Changing the password logs every device out.

The same data is available in the terminal:

```bash
npm run inbox --prefix backend
```

That reads the local database. For the live site, open the Blob store under Storage in the Vercel project: every order and message is a readable JSON file. Or put the store's `BLOB_READ_WRITE_TOKEN` in your environment and run the same command.

## Deploy

The project is linked to Vercel: pushing to `main` updates the live site. `vercel.json` has the settings, `api/index.mjs` is the backend's entry point there, and `backend/src/blobStore.js` replaces `sqliteStore.js`.

## Change things

- **Products and prices:** `frontend/src/Data/catalog.json`, with photos in `frontend/src/Components/Assets`. The backend prices orders from the same file, so rebuild the frontend and restart the backend after editing it.
- **Hide a product:** add `"hidden": true` to it in `catalog.json`. It leaves the shop and can't be ordered. Products 15, 30, 36, 41, 44, 48 and 49 are hidden until they have sharper photos.
- **Stock photos:** products 50 to 77 use free photos, from Pexels (50 to 73) and Wikimedia Commons (74 to 77). Their `photoSource` in `catalog.json` links to the original, and the product page says it's a stock photo. The Commons ones also have a `photoCredit`, which their licences ask for. Remove both lines when you add your own photo.
- **Shop helper:** the chat's answers are in `frontend/src/Components/ShopHelper/answers.js`. It works from rules and the catalogue, with no AI service, and nothing a visitor types is sent anywhere.
- **Social links and currency:** `frontend/src/config.js`.
- **Colours and type:** the variables at the top of `frontend/src/index.css`.

## How it fits together

- `frontend/src/Context/ShopContext.jsx` holds the cart (saved in the browser) and the signed-in user.
- `frontend/src/api.js` and `useForm.js` are the only path from a form to the backend.
- `backend/src/app.js` has the API routes, `auth.js` passwords and sessions, `admin.js` the owner's side.
- `frontend/src/shared/validate.js` has the rules for every form. The browser runs it for quick answers, and the backend runs the same file again.
- The browser sends only product ids, sizes and quantities. The backend looks up the prices.

## Motion

- `frontend/src/motion.js` sets up smooth scrolling (Lenis) and scroll animation (GSAP).
- `Components/OneSquare` is the flower square that gets crocheted as you scroll.
- `frontend/src/pixels.js` holds every flower as a crochet chart, one letter per stitch. It also draws the background, the grass and the photo hems.
- `Components/ReactBits` holds three components from React Bits, with their licence.
- Visitors who ask their device for less motion get a still version.

## Test

```bash
npm test --prefix backend
```

```bash
CI=true npm test --prefix frontend
```
