# Pending — IG follow-request tracker

Tracks Instagram profiles you sent a follow request to that never accepted. Data is stored server-side in a JSON file, so it persists and is shared across your devices.

## Run locally

```bash
npm install
npm start        # → http://localhost:3000
```

## How to use

1. Instagram → Accounts Center → Your information and permissions → Download your information → **HTML** format.
2. Drop `connections/followers_and_following/pending_follow_requests.html` onto the app. (The JSON export format works too.)
3. Type any username → instant verdict. **Enter** adds an untracked name manually, **×** removes one (e.g. when they finally accept).

## Configuration (environment variables)

| Variable       | Default   | Meaning                                                        |
| -------------- | --------- | -------------------------------------------------------------- |
| `PORT`         | `3000`    | Port to listen on                                              |
| `DATA_DIR`     | `./data`  | Where `names.json` lives — point at a persistent volume in prod |
| `APP_PASSWORD` | *(none)*  | If set, the whole app requires this password (Basic auth; any username) |

**Set `APP_PASSWORD` if you deploy this publicly** — otherwise anyone with the URL can read and edit your list.

## Deploy

Anywhere Node 18+ runs.

**Render** — New Web Service → build `npm install`, start `npm start` → add a Disk mounted at `/data` → set `DATA_DIR=/data` and `APP_PASSWORD`.

**Railway** — deploy the repo → add a Volume mounted at `/data` → set `DATA_DIR=/data` and `APP_PASSWORD`.

**Docker**

```bash
docker build -t pending .
docker run -p 3000:3000 -v pending-data:/data -e APP_PASSWORD=changeme pending
```

**Any VPS** — `npm install && APP_PASSWORD=changeme npm start` behind nginx/caddy, or with pm2.

Note: without a persistent disk/volume, the data file resets on every redeploy.

## API (also usable from curl)

```
GET    /api/names                      → ["alice", "bob", ...]
GET    /api/check/:username            → {"username":"alice","pending":true}
POST   /api/names      {"username":x}  → add
DELETE /api/names/:username            → remove
POST   /api/import     {"usernames":[...]} → bulk add
```
