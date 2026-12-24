import type { SocialProviders } from "better-auth/social-providers";
import { SignJWT, decodeJwt, importPKCS8 } from "jose";
import { z } from "zod";

import { SOCIAL_PROVIDERS } from "./social-provider";
import type { SocialProvider } from "./social-provider";

export interface SocialConfig {
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  APPLE_CLIENT_ID?: string;
  APPLE_TEAM_ID?: string;
  APPLE_KEY_ID?: string;
  APPLE_PRIVATE_KEY?: string;
  APPLE_APP_BUNDLE_IDS?: string;
}

const APPLE_ISSUER = "https://appleid.apple.com";
const APPLE_RELAY_DOMAIN = "@privaterelay.appleid.com";
const APPLE_TIMEOUT_MS = 5000;
const APPLE_SECRET_LIFETIME_SECONDS = 60 * 60;
const RENEW_BEFORE_SECONDS = 5 * 60;

const splitList = (raw?: string) =>
  (raw ?? "")
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);

const parseGoogle = ({
  GOOGLE_CLIENT_ID: clientId,
  GOOGLE_CLIENT_SECRET: clientSecret,
}: SocialConfig) =>
  clientId && clientSecret ? { clientId, clientSecret } : null;

const parseApple = (config: SocialConfig) => {
  const {
    APPLE_CLIENT_ID: clientId,
    APPLE_TEAM_ID: teamId,
    APPLE_KEY_ID: keyId,
    APPLE_PRIVATE_KEY: privateKey,
  } = config;
  return clientId && teamId && keyId && privateKey
    ? {
        clientId,
        teamId,
        keyId,
        // A build variable holds one line, so the key's line breaks may be written "\n".
        privateKey: privateKey.replaceAll(String.raw`\n`, "\n"),
        bundleIds: splitList(config.APPLE_APP_BUNDLE_IDS),
      }
    : null;
};

type AppleConfig = NonNullable<ReturnType<typeof parseApple>>;

const PARSERS: Record<SocialProvider, (config: SocialConfig) => unknown> = {
  google: parseGoogle,
  apple: parseApple,
};

/** The providers this server has credentials for. */
export const enabledSocialProviders = (
  config: SocialConfig
): SocialProvider[] =>
  SOCIAL_PROVIDERS.filter((provider) => PARSERS[provider](config));

// Apple takes no fixed secret: it wants a token signed with the team's key. Better Auth asks for it
// on every request, session reads included, so one signature serves the isolate for an hour.
const signed = new Map<
  string,
  { privateKey: string; token: string; expiresAt: number }
>();

const appleClientSecret = async (
  apple: AppleConfig,
  clientId = apple.clientId
) => {
  const now = Math.floor(Date.now() / 1000);
  const cached = signed.get(clientId);
  if (
    cached?.privateKey === apple.privateKey &&
    cached.expiresAt - RENEW_BEFORE_SECONDS > now
  ) {
    return cached.token;
  }
  const expiresAt = now + APPLE_SECRET_LIFETIME_SECONDS;
  const token = await new SignJWT()
    .setProtectedHeader({ alg: "ES256", kid: apple.keyId })
    .setIssuer(apple.teamId)
    .setSubject(clientId)
    .setAudience(APPLE_ISSUER)
    .setIssuedAt(now)
    .setExpirationTime(expiresAt)
    .sign(await importPKCS8(apple.privateKey, "ES256"));
  signed.set(clientId, { privateKey: apple.privateKey, token, expiresAt });
  return token;
};

// Nothing shows the picture, so it is not kept.
const withoutPicture = () => ({ image: undefined });

export const socialProviders = (config: SocialConfig): SocialProviders => {
  const google = parseGoogle(config);
  const apple = parseApple(config);
  return {
    ...(google && {
      google: {
        ...google,
        prompt: "select_account",
        mapProfileToUser: withoutPicture,
      },
    }),
    ...(apple && {
      apple: async () => {
        try {
          return {
            clientId: apple.clientId,
            clientSecret: await appleClientSecret(apple),
            // The iOS app's own sign-in sheet issues tokens for its bundle, not for the website.
            audience: [apple.clientId, ...apple.bundleIds],
          };
        } catch (error) {
          // Thrown here, a key that can't be read would sign everyone out, email codes included.
          console.error("Sign in with Apple is off: unreadable key", error);
          return { clientId: apple.clientId, enabled: false };
        }
      },
    }),
  };
};

/** Whether Apple forwards the mail of this address. It stops once the person's link to the app is cut. */
export const isAppleRelayEmail = (email: string) =>
  email.toLowerCase().endsWith(APPLE_RELAY_DOMAIN);

const askApple = async (
  apple: AppleConfig,
  path: "token" | "revoke",
  clientId: string,
  fields: Record<string, string>
) => {
  const response = await fetch(`${APPLE_ISSUER}/auth/${path}`, {
    method: "POST",
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: await appleClientSecret(apple, clientId),
      ...fields,
    }),
    signal: AbortSignal.timeout(APPLE_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`Apple answered ${response.status} to ${path}`);
  }
  return response;
};

// Apple only revokes a token for the client it was made for. The app's own are kept as
// "<bundle id> <token>"; those of the website, which Better Auth stores itself, have no prefix.
const nativeToken = (bundleId: string, token: string) => `${bundleId} ${token}`;

const grantSchema = z.object({
  refresh_token: z.string().min(1),
  id_token: z.string(),
});

/**
 * Trades the code of the iOS sheet for the token that a later revocation needs. The sheet's own
 * token signs in, but revokes nothing. Null when the app or Apple is not set up here.
 */
export const redeemAppleCode = async (
  config: SocialConfig,
  { bundleId, code }: { bundleId: string; code: string }
): Promise<{ accountId: string; refreshToken: string } | null> => {
  const apple = parseApple(config);
  if (!apple?.bundleIds.includes(bundleId)) {
    return null;
  }
  const response = await askApple(apple, "token", bundleId, {
    grant_type: "authorization_code",
    code,
  });
  const grant = grantSchema.parse(await response.json());
  const { sub } = decodeJwt(grant.id_token);
  return sub
    ? {
        accountId: sub,
        refreshToken: nativeToken(bundleId, grant.refresh_token),
      }
    : null;
};

/** Takes Re:bots off the person's Apple account. The App Store asks for it when an account is deleted. */
export const revokeAppleToken = async (
  config: SocialConfig,
  storedToken: string
) => {
  const apple = parseApple(config);
  if (!apple) {
    return;
  }
  const [first = "", second] = storedToken.split(" ");
  await askApple(apple, "revoke", second ? first : apple.clientId, {
    token: second ?? first,
    token_type_hint: "refresh_token",
  });
};

/** Apple posts its answer from its own site. */
export const socialOrigins = (config: SocialConfig) =>
  parseApple(config) ? [APPLE_ISSUER] : [];
