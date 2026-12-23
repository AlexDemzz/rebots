// The real Re:bots server on localhost, with a database in memory and invented asks: what the
// app talks to while its screens are captured. index.mjs forks it, because it waits for the
// simulators without answering anything itself.

import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { pathToFileURL } from "node:url";

import { fileAsks } from "./asks.mjs";
import { ACCOUNT, PORT } from "./config.mjs";

const root = path.resolve(import.meta.dirname, "../..");
const web = path.join(root, "apps/web");

const ORIGIN = `http://localhost:${PORT}`;

const toSqlite = (value) => {
  if (value === undefined) {
    return null;
  }
  return typeof value === "boolean" ? Number(value) : value;
};

/** The part of Cloudflare D1 the server uses, over node:sqlite. */
const statement = (sqlite, text, params = []) => {
  const rows = (asArrays) => {
    const query = sqlite.prepare(text);
    query.setReturnArrays(asArrays);
    return query.all(...params);
  };
  const execute = () => {
    const results = rows(false);
    const { changes, id } = sqlite
      .prepare("select changes() as changes, last_insert_rowid() as id")
      .get();
    return { success: true, results, meta: { changes, last_row_id: id } };
  };
  const all = () => Promise.resolve(execute());
  return {
    bind: (...values) => statement(sqlite, text, values.map(toSqlite)),
    execute,
    all,
    run: all,
    raw: () => Promise.resolve(rows(true)),
    first: (column) => {
      const [row] = rows(false);
      return Promise.resolve((column ? row?.[column] : row) ?? null);
    },
  };
};

const openDatabase = () => {
  const sqlite = new DatabaseSync(":memory:");
  const migrations = path.join(root, "packages/db/src/migrations");
  for (const entry of readdirSync(migrations, { withFileTypes: true })
    .filter((candidate) => candidate.isDirectory())
    .toSorted((a, b) => a.name.localeCompare(b.name))) {
    sqlite.exec(
      readFileSync(path.join(migrations, entry.name, "migration.sql"), "utf-8")
    );
  }
  return {
    prepare: (text) => statement(sqlite, text),
    // Never waits between two statements, so nothing else slips into the transaction.
    batch: (statements) => {
      sqlite.exec("begin");
      try {
        const results = statements.map((each) => each.execute());
        sqlite.exec("commit");
        return Promise.resolve(results);
      } catch (error) {
        sqlite.exec("rollback");
        return Promise.reject(error);
      }
    },
  };
};

const post = async (route, body) => {
  const response = await fetch(`${ORIGIN}/api/auth/${route}`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: ORIGIN },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    throw new Error(`${route}: ${response.status} ${await response.text()}`);
  }
};

const start = async () => {
  process.env.NODE_ENV = "development";
  const unlimited = { limit: () => Promise.resolve({ success: true }) };
  const env = {
    DB: openDatabase(),
    EMAIL: { send: () => Promise.resolve() },
    MCP_LIMIT: unlimited,
    API_LIMIT: unlimited,
    OUTBOUND_LIMIT: unlimited,
    REPO_STARS: {
      get: () => Promise.resolve(null),
      put: () => Promise.resolve(),
    },
    EMAIL_FROM: "codes@rebots.test",
    BETTER_AUTH_URL: ORIGIN,
    BETTER_AUTH_SECRET: "the-throwaway-secret-of-the-store-images",
    REBOTS_ENCRYPTION_KEY: "the-throwaway-key-of-the-store-images",
    REVIEW_EMAIL: ACCOUNT.email,
    REVIEW_CODE: ACCOUNT.code,
    ALLOWED_EMAILS: "",
    DOWNLOADS_URL: "",
    POSTHOG_KEY: "",
    REBOTS_GITHUB_TOKEN: "",
  };
  globalThis.storeImagesWorker = {
    env,
    waitUntil: async (promise) => {
      try {
        await promise;
      } catch (error) {
        console.error(error);
      }
    },
  };

  const { createServer } = await import(
    pathToFileURL(createRequire(path.join(web, "package.json")).resolve("vite"))
      .href
  );
  const server = await createServer({
    root: web,
    configFile: path.join(web, "vite.config.ts"),
    logLevel: "error",
    server: { host: "127.0.0.1", port: PORT, strictPort: true },
    resolve: {
      alias: {
        "cloudflare:workers": path.join(import.meta.dirname, "worker-env.mjs"),
      },
    },
  });
  await server.listen();

  await post("email-otp/send-verification-otp", {
    email: ACCOUNT.email,
    type: "sign-in",
  });
  await post("sign-in/email-otp", { email: ACCOUNT.email, otp: ACCOUNT.code });

  const load = (file) =>
    server.environments.ssr.runner.import(path.join(root, file));
  const { createInboxRuntime } = await load("apps/web/src/inbox-runtime.ts");
  const sql = (text, ...values) =>
    env.DB.prepare(text)
      .bind(...values)
      .all();
  const { results } = await sql(
    "select id from user where email = ?",
    ACCOUNT.email
  );
  await fileAsks({
    load,
    db: createInboxRuntime().db,
    sql,
    userId: results[0].id,
  });
};

await start();
process.send?.("ready");
process.once("disconnect", () => process.exit());
