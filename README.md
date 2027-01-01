<div align="center">

<img src="apps/web/public/favicon.svg" width="80" alt="">

# Re:bots

**One inbox for everything your bots are waiting on.**

[Website](https://rebots.app) · [Download](https://rebots.app/download) · [Bot contract](docs/contract.md) · [License](LICENSE)

<img src="docs/images/apps.png" width="100%" alt="The Re:bots inbox in the desktop app and on an iPhone, both open on a bot’s question: “Publish the comparison post?”">

</div>

Agents on any platform with MCP (OpenBot, Grok Bot, Claude Code, Codex, claude.ai, ChatGPT) file their questions, decisions, approvals and to-dos as separate items. You answer with a button, a key or a sentence, and the answer goes back to the bot that asked.

It exists because a bot that sends "1. … 2. … 3. …" in a chat gets two answers and loses the third. Here every point is its own item with a status, and it stays in front of you until it is answered, expired, withdrawn or resolved.

## How it plugs in

- No adapter per platform. A platform is a **source**, named by the owner when its agents first connect.
- **MCP in:** agents connect to the remote MCP server at `/mcp` with OAuth (Better Auth's MCP plugin). Its tools file, list and close items, and its instructions carry the rules. Bundled asks come back as an error that tells the agent to split them.
- **Webhook out:** answers go back as a signed webhook (Standard Webhooks, Bearer or a secret URL), retried for about three days. Agents without a webhook pick them up with `list_answers`.
- Deadlines with a default action close loops on their own.
- **Found by agents:** `/llms.txt` says when to use Re:bots and how to connect, and so does the home page for a client that asks for `text/markdown`. `/install` is what a bot reads to connect itself; [llms-install.md](llms-install.md) is the same for Cline, whose marketplace reads it from this repo. `/openapi.json`, `/.well-known/api-catalog` and `/.well-known/mcp/server-card.json` describe the MCP server. They are built in `apps/web/src/agents` for the address they are read from, so change them with the contract. An unknown path answers JSON to `Accept: */*`. is-agentic.com scores production: after a change to the 404s, the home page or the MCP discovery, press "Rescan" on [its page for rebots.app](https://is-agentic.com/scan/rebots.app) once it is live.

The full contract is in [docs/contract.md](docs/contract.md). The product research behind it is in [docs/benchmark](docs/benchmark/README.md).

## Stack

TanStack Start, tRPC and TanStack Query, TanStack Form, TanStack Hotkeys, zod, Drizzle on Cloudflare D1, Better Auth (Google, Apple or an email code, no passwords), shadcn on ui-sdk (`ui-sdk-rhea`), Ultracite (Oxlint + Oxfmt). It deploys to Cloudflare Workers with Alchemy, and a per-minute cron runs retries and deadlines. `apps/desktop` is an Electron window around the web app.

```
apps/web        TanStack Start app, MCP server at /mcp, OAuth consent page, cron entry in src/server.ts
apps/desktop    Electron wrapper (dock badge, notifications, ⌘⇧O to show)
apps/mobile     Expo app for iOS and Android (Expo Router, HeroUI Native)
packages/client What the web and mobile apps share: triage, formats, snooze choices, wordmark
packages/api    tRPC routers and the inbox domain (filing, answers, deliveries, signing)
packages/db     Drizzle schema and migrations
packages/ui     shadcn components (ui-sdk base)
packages/infra  Alchemy stack: D1 database, Worker, cron
plugins         What the plugin directories get, and how to release it (plugins/README.md)
```

## Develop

```sh
pnpm install
pnpm dev:web                         # Alchemy dev: Worker + local D1 on http://localhost:3001
pnpm dev:web:prod-db                 # same, on the prod database and with real emails: answers are real
pnpm --filter @rebots/api test    # domain tests on an in-memory SQLite
pnpm exec ultracite check            # lint and format check
```

Alchemy needs a Cloudflare profile (`npx alchemy profile edit --add Cloudflare`, run from `packages/infra`). State lives in a dedicated `rebots-state` store on the account.

After a schema change: `pnpm db:generate`. Alchemy applies migrations on dev and deploy. Dropping a column takes two deploys: stop reading it in one, drop it in the next. Applied migrations stay in the folder, or the next deploy fails.

## Deploy

Every push to `main` deploys the `prod` stage through Cloudflare Workers Builds, connected to the `rebots-web-prod-…` Worker. Its deploy command is `cd packages/infra && CI=true CLOUDFLARE_API_TOKEN=$REBOTS_CF_TOKEN pnpm exec alchemy deploy --stage prod --yes`, and its build variables are `NODE_ENV`, `NODE_VERSION`, `CLOUDFLARE_ACCOUNT_ID`, plus the secrets `BETTER_AUTH_SECRET`, `REBOTS_ENCRYPTION_KEY`, `GOOGLE_CLIENT_SECRET`, `APPLE_PRIVATE_KEY` and `REBOTS_CF_TOKEN` (the "rebots deploy" API token). To deploy by hand:

```sh
cd packages/infra && NODE_ENV=production npx alchemy deploy --stage prod --yes
```

The deploy token can't edit zone rules or DNS, so a deploy that works with your own login can fail in CI. Keep such behavior in the Worker.

`REBOTS_ENCRYPTION_KEY` (32+ characters, `openssl rand -base64 32`) encrypts the reply secrets stored in D1. Keep it stable: rotating it makes saved webhook secrets unreadable. `BETTER_AUTH_SECRET` only signs sessions, so rotating it just logs everyone out. For private self-hosted deployments, set `ALLOWED_EMAILS` to a comma-separated list of emails allowed to sign in. `DOWNLOADS_URL` is where the desktop builds are published; `prod` defaults to `https://downloads.rebots.app` (see [Desktop](#desktop)). `/download/<os>/latest` (`macos`, `windows` or `linux`, with `?arch=x64` for an Intel Mac) redirects to the build’s file under it, or to `/download` while it is unset. `REBOTS_GITHUB_TOKEN` (optional, a fine-grained token with read access to the repo) lets the landing header read the repo’s star count; without it the count uses GitHub’s anonymous limit, and a private repo shows the GitHub link without a count.

## Sign-in

There are no passwords. People continue with Google or Apple, or enter their email, get a 6-digit code (valid 10 minutes, 5 tries) and are signed in; a first sign-in creates the account. An address gets at most 5 codes in 15 minutes, whoever asks; a browser that has signed in to it before has a count of its own. When the email can't be sent, the page says so and proposes another address, Google or Apple. Codes are sent with Cloudflare Email Sending from `codes@mail.rebots.app`; the sending subdomain is provisioned by the `prod` stage only. Under `alchemy dev`, emails are not sent: the dev log prints the subject (which contains the code) and the message lands in `packages/infra/.alchemy/local/email`.

**Google and Apple** each show up on the sign-in page once their credentials are set (`apps/web/.env.schema` lists them). A sign-in whose verified email already has an account opens that account. Settings connects and disconnects them, whatever their address, within a day of signing in. Disconnecting Apple or deleting the account also revokes Apple's token. The iOS app signs in with Apple's own sheet, so it sends the sheet's code to `/api/auth/apple/grant` for the server to have a token to revoke; `APPLE_APP_BUNDLE_IDS` lists the apps it is taken from. The one link that has to stay is Apple's when it forwards the account's mail. On rebots.app the public ids are in `packages/infra/alchemy.run.ts`, and `GOOGLE_CLIENT_SECRET` and `APPLE_PRIVATE_KEY` are build secrets. The Google client also accepts `http://localhost:3001`; Apple refuses localhost, so test it on a public address. Apple asks for a secret signed with the key, which the server makes itself: nothing expires. For people who hide their email, `mail.rebots.app` and `cf-bounce.mail.rebots.app`, the envelope sender whose SPF Apple checks, are registered with Apple's private relay. Google refuses to sign anyone in inside an app's window, so the desktop app opens `/desktop-sign-in` in the browser, which goes straight to the one that was picked, even if it is already signed in to Re:bots. Once the person allows it there, the browser shows a code to type in the app, which then gets the session (OAuth's device flow, `components/desktop-sign-in.tsx`). Anyone can start a request and send its link around: the code, which only the browser that allowed it shows, is what keeps them out. It needs nothing from the Electron side but opening links in the browser. Connecting an account from the desktop app's Settings opens those of the browser.

Phones sign in with native ID tokens only, because on Android another app can claim `rebots://`. The `google-site-verification` TXT record of the apex domain stays: Google's brand verification depends on it.

Reviewers sign in to an account that has no mailbox. The app stores get `REVIEW_EMAIL`, which signs in with the fixed code of `REVIEW_CODE` (6 digits). OpenAI's form only takes a password: `MCP_REVIEW_EMAIL` signs in with `MCP_REVIEW_PASSWORD` (16 characters or more), which the sign-in page asks for once that address is typed. Neither gets an email. Leave them unset otherwise, and keep only sample data in both accounts. `node scripts/seed-mcp-review.mjs` puts some in OpenAI's, with something for each MCP tool to act on.

## Phone notifications

New items, wakes, applied defaults, expiries and failed deliveries reach the owner through the [Expo push service](https://docs.expo.dev/push-notifications/sending-notifications/) on every phone the mobile app registered with `devices.register`. The desktop app raises the system's own notifications from the inbox it polls, for as long as it runs. Its Settings say when macOS or Windows has them turned off, and open the system's page for it; Linux has no such setting to read. The per-minute job reads Expo's receipts and forgets phones that are gone. A push that fails is not sent again. It leaves a line that starts with `Push` in the server's log, with the kind of failure and the number of phones, but never the notification or a phone's token. There is nothing to configure: sending through Expo needs no access token unless "enhanced push security" is turned on for the Expo project, which this server does not support yet.

In a fresh worktree, `check-types` needs `expo-env.d.ts` and `uniwind-types.d.ts`, which git ignores: copy them from another checkout.

The app signs in with its URL scheme as its origin: `rebots://` is trusted everywhere, `rebots-dev://` (the development build) only by a server on `localhost`.

## Desktop

```sh
pnpm --filter @rebots/desktop start   # opens https://rebots.app
pnpm --filter @rebots/desktop dist    # packages the app for the system you are on
```

Packaging on a Mac needs Xcode 26 or later, which compiles the app's icon with its dark, tinted and clear versions (`resources/icon.icon`) and builds the small native module that reads the notification setting (`native/notification-access.m`).

"Change server…", in the menu and the tray, points the app at a self-hosted deployment. The window shows that server and nothing else: links and redirects to other sites open in the browser, and addresses that are not web pages open nothing.

The app looks for a new version when it starts and every 4 hours, and downloads it in the background. "Restart to update" then appears at the foot of the sidebar and in the tray; quitting installs it too. Versions before 0.3.0 have to be updated by hand.

To publish a version, set it in `apps/desktop/package.json`, merge, then push the matching tag:

```sh
git tag -m "Desktop 0.3.0" desktop-v0.3.0 && git push origin desktop-v0.3.0
```

Release tags are signed, so they need a message. When no macOS runner comes, `gh run rerun <id> --failed` keeps the other builds.

Test an update before publishing it: serve the new files on port 4443 and run the last published app against them with `--host-resolver-rules="MAP downloads.rebots.app:443 127.0.0.1:4443" --ignore-certificate-errors --user-data-dir=<temp>`.

`.github/workflows/desktop.yml` builds on macOS, Windows and Linux, checks that each packaged app starts, uploads the files to the `rebots-downloads` R2 bucket (served at `downloads.rebots.app`) and keeps a copy in the repo’s releases. The `latest*.yml` files uploaded last are what installed apps read to find the new version. The secrets below are in the `desktop-release` environment of the repo, which only a `desktop-v*` tag can read. The upload needs `R2_ACCESS_KEY_ID` and `R2_SECRET_ACCESS_KEY`, from an R2 API token with Object Read & Write on that bucket. The Windows build is not signed, so SmartScreen warns on the first launch; the install steps on `/download/windows` say how to go on.

The macOS build is signed with a Developer ID certificate and notarized: macOS refuses an update from another signer. A tag needs `MAC_CERTIFICATE` (the certificate and its key as a base64 `.p12`), `MAC_CERTIFICATE_PASSWORD`, and an App Store Connect API key in `APPLE_API_KEY` (the text of the `.p8`), `APPLE_API_KEY_ID` and `APPLE_API_ISSUER`. A manual run has none of them and builds an unsigned app.

`REBOTS_URL=http://localhost:3001` opens a local server during development.

## Crash reports

Failures of the site and the desktop app go to PostHog's error tracking, unless the person turns "Crash reports" off in Settings or says no to the cookie question. A server without a `POSTHOG_KEY` reports nothing.

- **The site**, also when the desktop app shows it: `posthog-js` with `capture_exceptions` (`apps/web/src/analytics/crash-reports.ts`), for what nobody caught, a screen that fails to render and a call from an open page that breaks the server. What breaks while the server renders a page is only in the Worker's log. `errors.ts` beside it keeps the kind of the error and its place in the code, never its message. The build publishes its source maps, which PostHog reads to name the file and the line.
- **The desktop app around the page:** `posthog-node` with `enableExceptionAutocapture` (`apps/desktop/src/errors.ts`), from an installed app on rebots.app only. `REBOTS_POSTHOG_HOST` names a stand-in for PostHog to test it from the sources. A native crash of the app itself is not reported.

What a report holds is described in `apps/web/src/routes/privacy.tsx`: change both together.

## Mobile

`apps/mobile` talks to the same API as the web app, and opens on the inbox as a list or as a pile of cards. The choice is made after the first sign-in and changed in Settings, where the theme is too: system, light or dark.

```sh
cd apps/mobile
APP_VARIANT=development pnpm exec expo prebuild   # writes ios/ and android/, which git ignores
APP_VARIANT=development pnpm exec expo run:ios    # or run:android
pnpm --filter @rebots/mobile test
```

The development variant is an app of its own, `app.rebots.mobile.dev`, so it installs beside the released one. An Android build that has to receive notifications needs `GOOGLE_SERVICES_JSON`, the path of the Firebase file, which is not in the repo. An iPhone Duo simulator needs a runtime of its own on top of the usual one: `xcodebuild -downloadPlatform iOS -buildVersion 24B91016s` with Xcode 27.2.

#### What the mobile app reports

With a yes to each question, the released app sends usage statistics and crash reports to PostHog. `apps/mobile/src/analytics` holds all of it: the events (`events.ts`), what is left of an error (`errors.ts`), and the words of the questions (`purposes.ts`). An event or a value that is not in those files does not leave the phone, and a change there needs the same change in `apps/web/src/routes/privacy.tsx`, `ios.privacyManifests` and the forms of both stores.

A build reports only with these variables, set for the builds on Expo's servers:

- `EXPO_PUBLIC_POSTHOG_KEY`, the public token of the PostHog project. Without it the app asks nothing and sends nothing. A build for another server than rebots.app ignores it, unless `EXPO_PUBLIC_POSTHOG_HOST` names a stand-in to test with.
- `HOG_PERSONAL_API_KEY`, a secret with the scope `error_tracking:write`, with `HOG_PROJECT_ID` and `HOG_HOST=https://eu.posthog.com`. The build then sends its source maps to PostHog, so that a crash report names a file and a line. It does so with `hog`, PostHog's command line: Android looks for it in `apps/mobile`, iOS at the root, so both declare it.

PostHog keeps a fatal error in memory only, so `holdFatalErrors` keeps the app open until its report has left, for two seconds at most.

### Publish the mobile app

From `apps/mobile`, one command per step and per store:

```sh
pnpm beta:ios         # builds on Expo's servers, then sends it to TestFlight
pnpm listing:ios      # sends the texts and screenshots of fastlane/metadata
pnpm release:ios      # asks Apple to review the last TestFlight build, live once approved
```

`beta:android` sends to the internal track of Google Play, and `release:android` promotes that build to production. Google opens production, and the public test link, only after a closed test with at least 12 testers for 14 days in a row. `version` in `app.config.ts` is the version people see; Expo counts the build numbers. The builds need nothing but `pnpm eas login`: Expo keeps the certificates, the store keys and `GOOGLE_SERVICES_JSON`.

The other two use fastlane, because Expo's own store tool has no Google Play and no screenshots. Run `bundle install` once, with the Ruby of `.tool-versions`. The keys are read from `~/.config/rebots-store` (or `REBOTS_STORE_KEYS`): `app-store-connect.json`, `google-play.json`, and `review.json`, the contact and the review account Apple asks for.

The images of both store pages, and the video of the App Store, come from one command at the root:

```sh
pnpm store:images --ios Rebots.app --android rebots.apk   # captures every screen, then draws
pnpm store:images                                         # draws again from the last screens
SIMULATOR_HOST=user@mac pnpm store:images …               # when the simulators are on another machine
```

It starts a throwaway server with invented asks, visits the app in the simulators and the emulator, and puts each screen in its device under its headline. `scripts/store-images/config.mjs` holds the devices, the screens and the headlines. It also films the iPhone app and renders the App Store's preview: the upright cut of the launch film (`apps/web/video`), with the filmed app on an iPhone. The two apps are release builds with `APP_VARIANT=development` and `EXPO_PUBLIC_API_URL=http://localhost:3100`. fastlane sends the images of `fastlane/`; `store-preview/iphone.mp4` goes up by hand in App Store Connect. If Apple refuses it for showing more than the app (guideline 2.3.4), `iphone-app-only.mp4`, beside it, keeps the app full screen throughout. `node scripts/brand-assets.mjs play` draws the icon and the banner of Google Play.

## License

Re:bots is free and open source under the [MIT License](LICENSE).

The license covers the code, not the brand. The Re:bots name, logo, wordmark, app icons, social images and illustrations (`apps/web/illustrations`, `apps/web/public/illustrations` and the brand images in `apps/web/public` and `apps/desktop`) are all rights reserved: a fork needs its own name and artwork. The logos in `apps/web/public/logos` belong to their owners, and third-party code, such as the shadcn components in `packages/ui` and the installed skills in `.agents/skills`, keeps its own license (see [NOTICE](NOTICE)).
