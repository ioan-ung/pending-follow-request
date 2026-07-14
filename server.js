const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, "data");
const DATA_FILE = path.join(DATA_DIR, "names.json");
const PASSWORD = process.env.APP_PASSWORD || "";

fs.mkdirSync(DATA_DIR, { recursive: true });

// ---------- storage ----------

function load() {
  try {
    return new Set(JSON.parse(fs.readFileSync(DATA_FILE, "utf8")));
  } catch {
    return new Set();
  }
}

function save(set) {
  const tmp = DATA_FILE + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify([...set].sort(), null, 1));
  fs.renameSync(tmp, DATA_FILE); // atomic-ish: no half-written file on crash
}

let names = load();

const VALID = /^[a-z0-9._]{1,30}$/;
const norm = (u) =>
  String(u || "")
    .trim()
    .replace(/^@/, "")
    .replace(/\/+$/, "")
    .split("/")
    .pop()
    .toLowerCase();

// ---------- optional password (Basic auth) ----------

app.use((req, res, next) => {
  if (!PASSWORD) return next();
  const [scheme, cred] = (req.headers.authorization || "").split(" ");
  if (scheme === "Basic" && cred) {
    const pass = Buffer.from(cred, "base64").toString().split(":").slice(1).join(":");
    if (pass === PASSWORD) return next();
  }
  res.set("WWW-Authenticate", 'Basic realm="pending"');
  res.status(401).send("Auth required");
});

app.use(express.json({ limit: "5mb" }));

// ---------- API ----------

app.get("/api/names", (req, res) => {
  res.json([...names].sort());
});

app.get("/api/check/:u", (req, res) => {
  const u = norm(req.params.u);
  res.json({ username: u, pending: names.has(u) });
});

app.post("/api/names", (req, res) => {
  const u = norm(req.body && req.body.username);
  if (!VALID.test(u)) return res.status(400).json({ error: "invalid username" });
  const added = !names.has(u);
  if (added) {
    names.add(u);
    save(names);
  }
  res.json({ added, total: names.size });
});

app.delete("/api/names/:u", (req, res) => {
  const u = norm(req.params.u);
  const removed = names.delete(u);
  if (removed) save(names);
  res.json({ removed, total: names.size });
});

app.post("/api/import", (req, res) => {
  const list = Array.isArray(req.body && req.body.usernames) ? req.body.usernames : [];
  let added = 0;
  for (const raw of list) {
    const u = norm(raw);
    if (VALID.test(u) && !names.has(u)) {
      names.add(u);
      added++;
    }
  }
  if (added) save(names);
  res.json({ received: list.length, added, total: names.size });
});

// ---------- frontend ----------

app.use(express.static(path.join(__dirname, "public")));

app.listen(PORT, () => {
  console.log(`pending app running on http://localhost:${PORT}`);
  console.log(`data file: ${DATA_FILE}`);
  if (PASSWORD) console.log("password protection: ON");
});
