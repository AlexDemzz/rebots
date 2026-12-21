import * as Cloudflare from "@alchemy.run/cloudflare";
import * as Alchemy from "alchemy";
import { adopt } from "alchemy/AdoptPolicy";
import * as Config from "effect/Config";
import * as Effect from "effect/Effect";
import "varlock/auto-load";

export const SENDING_ZONE = "alexandrejoly.me";
export const SENDING_SUBDOMAIN = `mail.${SENDING_ZONE}`;
export const SENDER = `codes@${SENDING_SUBDOMAIN}`;

export const email = Cloudflare.Email.SendEmail("Email", {
  allowedSenderAddresses: [SENDER],
});

export const db = Cloudflare.D1.Database("database", {
  migrations: "../../packages/db/src/migrations",
});

export const web = Cloudflare.Website.Vite("web", {
  rootDir: "../../apps/web",
  main: "src/server.ts",
  crons: ["* * * * *"],
  compatibility: {
    flags: ["nodejs_compat", "global_fetch_strictly_public"],
  },
  env: {
    DB: db,
    EMAIL: email,
    EMAIL_FROM: SENDER,
    BETTER_AUTH_SECRET: Config.Redacted("BETTER_AUTH_SECRET"),
    BETTER_AUTH_URL: Cloudflare.Worker.URL,
    OPENLOOPS_ENCRYPTION_KEY: Config.Redacted("OPENLOOPS_ENCRYPTION_KEY"),
    ALLOWED_EMAILS: Config.withDefault(Config.String("ALLOWED_EMAILS"), ""),
  },
  dev: {
    port: 3001,
  },
});

export type WebEnv = Cloudflare.InferEnv<typeof web>;

export default Alchemy.Stack(
  "openloops",
  {
    providers: Cloudflare.providers(),
    state: Cloudflare.state({ workerName: "openloops-state" }),
  },
  Effect.gen(function* provisionStack() {
    const stage = yield* Alchemy.Stage;
    if (stage === "prod") {
      const zone = Cloudflare.Zone.Zone.lookup({ name: SENDING_ZONE });
      yield* Cloudflare.Email.SendingSubdomain("Mail", {
        zoneId: zone.zoneId,
        name: SENDING_SUBDOMAIN,
        previewEnabled: false,
      }).pipe(adopt(true));
    }
    const webWorker = yield* web;

    return {
      web: webWorker.url,
    };
  })
);
