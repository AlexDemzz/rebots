import * as Cloudflare from "@alchemy.run/cloudflare";
import * as Alchemy from "alchemy";
import { adopt } from "alchemy/AdoptPolicy";
import * as Config from "effect/Config";
import * as Effect from "effect/Effect";
import * as Redacted from "effect/Redacted";
import "varlock/auto-load";

export const APP_DOMAIN = "rebots.app";
export const SENDING_SUBDOMAIN = `mail.${APP_DOMAIN}`;
// The R2 bucket .github/workflows/desktop.yml publishes the desktop builds to.
export const DOWNLOADS_URL = `https://downloads.${APP_DOMAIN}`;
// The public token of the PostHog project that counts visits to rebots.app.
const POSTHOG_KEY = "phc_zRwymYVfsLbLSCupK9dShBscV99SzwnApocStGsE59GC";
// The public half of rebots.app's sign-in with Google and Apple. Their secrets are build variables.
const GOOGLE_CLIENT_ID =
  "391025566675-c64dfsjtchqake2taml4kv94iuecl5ea.apps.googleusercontent.com";
const APPLE = {
  clientId: "app.rebots.web",
  teamId: "SS8RFVJQ6A",
  keyId: "9KLT4NS87H",
  bundleIds: "app.rebots.mobile",
};
export const SENDER = `codes@${SENDING_SUBDOMAIN}`;

export const email = Cloudflare.Email.SendEmail("Email", {
  allowedSenderAddresses: [SENDER],
});

export const db = Cloudflare.D1.Database("database", {
  migrations: "../../packages/db/src/migrations",
});

// `pnpm dev:web:prod-db`: the dev Worker reads and writes the prod database and sends real
// emails. A reference is never migrated from here, and prod's own cron already does the
// scheduled work.
const devOnProdDb = Config.Boolean("DEV_ON_PROD_DB").pipe(
  Config.withDefault(false),
  Effect.orDie
);

// The repo's star count shown in the landing header, refreshed from GitHub in the background.
export const repoStars = Cloudflare.KV.Namespace("repo-stars");

// Calls a minute for each key, counted by Cloudflare near the caller: approximate, and free of
// database writes. A namespace holds one set of counters for the whole Cloudflare account, so
// prod keeps its own.
const LIMIT_NAMESPACE = { prod: 7300, other: 7400 };

const perMinute = (name: string, namespaceId: number, limit: number) =>
  Cloudflare.RateLimit(name, { namespaceId, simple: { limit, period: 60 } });

export const web = Cloudflare.Website.Vite(
  "web",
  Effect.gen(function* webProps() {
    const stage = yield* Alchemy.Stage;
    const onProdDb = stage !== "prod" && (yield* devOnProdDb);
    const limits =
      stage === "prod" ? LIMIT_NAMESPACE.prod : LIMIT_NAMESPACE.other;
    return {
      rootDir: "../../apps/web",
      main: "src/server.ts",
      crons: onProdDb ? [] : ["* * * * *"],
      compatibility: {
        flags: ["nodejs_compat", "global_fetch_strictly_public"],
      },
      // Only prod owns the public hostname; it also becomes Worker.URL there.
      // www is an alias the Worker redirects itself: a zone redirect rule would
      // need a permission the deploy token does not have.
      ...(stage === "prod"
        ? { domain: { name: APP_DOMAIN, aliases: [`www.${APP_DOMAIN}`] } }
        : {}),
      env: {
        DB: onProdDb
          ? Cloudflare.D1.Database.ref("database", { stage: "prod" })
          : db,
        EMAIL: email.pipe(Alchemy.remote(onProdDb)),
        REPO_STARS: repoStars,
        MCP_LIMIT: perMinute("MCP_LIMIT", limits + 1, 120),
        API_LIMIT: perMinute("API_LIMIT", limits + 2, 300),
        OUTBOUND_LIMIT: perMinute("OUTBOUND_LIMIT", limits + 3, 10),
        EMAIL_FROM: SENDER,
        BETTER_AUTH_SECRET: Config.Redacted("BETTER_AUTH_SECRET"),
        BETTER_AUTH_URL: Cloudflare.Worker.URL,
        REBOTS_ENCRYPTION_KEY: Config.Redacted("REBOTS_ENCRYPTION_KEY"),
        ALLOWED_EMAILS: Config.withDefault(Config.String("ALLOWED_EMAILS"), ""),
        REVIEW_EMAIL: Config.withDefault(Config.String("REVIEW_EMAIL"), ""),
        REVIEW_CODE: Config.Redacted("REVIEW_CODE").pipe(
          Config.withDefault(Redacted.make(""))
        ),
        MCP_REVIEW_EMAIL: Config.withDefault(
          Config.String("MCP_REVIEW_EMAIL"),
          ""
        ),
        MCP_REVIEW_PASSWORD: Config.Redacted("MCP_REVIEW_PASSWORD").pipe(
          Config.withDefault(Redacted.make(""))
        ),
        GOOGLE_CLIENT_ID: Config.withDefault(
          Config.String("GOOGLE_CLIENT_ID"),
          stage === "prod" ? GOOGLE_CLIENT_ID : ""
        ),
        GOOGLE_CLIENT_SECRET: Config.Redacted("GOOGLE_CLIENT_SECRET").pipe(
          Config.withDefault(Redacted.make(""))
        ),
        APPLE_CLIENT_ID: Config.withDefault(
          Config.String("APPLE_CLIENT_ID"),
          stage === "prod" ? APPLE.clientId : ""
        ),
        APPLE_TEAM_ID: Config.withDefault(
          Config.String("APPLE_TEAM_ID"),
          stage === "prod" ? APPLE.teamId : ""
        ),
        APPLE_KEY_ID: Config.withDefault(
          Config.String("APPLE_KEY_ID"),
          stage === "prod" ? APPLE.keyId : ""
        ),
        APPLE_PRIVATE_KEY: Config.Redacted("APPLE_PRIVATE_KEY").pipe(
          Config.withDefault(Redacted.make(""))
        ),
        APPLE_APP_BUNDLE_IDS: Config.withDefault(
          Config.String("APPLE_APP_BUNDLE_IDS"),
          stage === "prod" ? APPLE.bundleIds : ""
        ),
        DOWNLOADS_URL: Config.withDefault(
          Config.String("DOWNLOADS_URL"),
          stage === "prod" ? DOWNLOADS_URL : ""
        ),
        POSTHOG_KEY: Config.withDefault(
          Config.String("POSTHOG_KEY"),
          stage === "prod" ? POSTHOG_KEY : ""
        ),
        REBOTS_GITHUB_TOKEN: Config.Redacted("REBOTS_GITHUB_TOKEN").pipe(
          Config.withDefault(Redacted.make(""))
        ),
      },
      dev: {
        port: 3001,
      },
    };
  })
);

export type WebEnv = Cloudflare.InferEnv<typeof web>;

export default Alchemy.Stack(
  "rebots",
  {
    providers: Cloudflare.providers(),
    state: Cloudflare.state({ workerName: "rebots-state" }),
  },
  Effect.gen(function* provisionStack() {
    const stage = yield* Alchemy.Stage;
    if (stage === "prod") {
      const zone = Cloudflare.Zone.Zone.lookup({ name: APP_DOMAIN });
      yield* Cloudflare.Email.SendingSubdomain("Mail", {
        zoneId: zone.zoneId,
        name: SENDING_SUBDOMAIN,
        previewEnabled: false,
      }).pipe(adopt(true));
    }
    // Declared even when unused, or `dev:web:prod-db` would delete the local database.
    yield* db;
    const webWorker = yield* web;

    return {
      web: webWorker.url,
    };
  })
);
