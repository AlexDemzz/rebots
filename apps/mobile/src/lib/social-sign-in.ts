import {
  AppleAuthenticationScope,
  signInAsync,
} from "expo-apple-authentication";
import Constants from "expo-constants";

import { authClient } from "./auth-client";

/**
 * Both providers answer in their own native sheet with a token that the server checks. Never through
 * the browser: that would bring the session back in a `rebots://` link, which another app can claim.
 */
export type SocialProvider = "google" | "apple";

const FAILED = "That sign-in didn't work. Try again, or use your email.";

const { googleWebClientId, googleIosClientId } =
  Constants.expoConfig?.extra ?? {};

const isCancel = (error: unknown) =>
  error instanceof Error &&
  "code" in error &&
  error.code === "ERR_REQUEST_CANCELED";

// Apple's own sheet exists on its devices only. Elsewhere it would need the browser.
export const SOCIAL_PROVIDERS: SocialProvider[] =
  process.env.EXPO_OS === "ios" ? ["apple", "google"] : ["google"];

export const SOCIAL_NAME: Record<SocialProvider, string> = {
  apple: "Apple",
  google: "Google",
};

/** Null when the person closed the sheet. */
const askApple = async () => {
  try {
    return await signInAsync({
      requestedScopes: [
        AppleAuthenticationScope.FULL_NAME,
        AppleAuthenticationScope.EMAIL,
      ],
    });
  } catch (error) {
    if (isCancel(error)) {
      return null;
    }
    throw error;
  }
};

/** What a provider's sheet gave. `keep` runs once the server has taken it. */
interface Proof {
  body: {
    provider: SocialProvider;
    idToken: {
      token: string;
      user?: { name: { firstName?: string; lastName?: string } };
    };
  };
  keep?: () => Promise<unknown>;
}

const askForApple = async (): Promise<Proof | null> => {
  const credential = await askApple();
  if (!credential) {
    return null;
  }
  const { identityToken, authorizationCode, fullName } = credential;
  if (!identityToken) {
    throw new Error("Apple sent no token");
  }
  return {
    body: {
      provider: "apple",
      idToken: {
        token: identityToken,
        // Apple says it once, the first time someone signs in.
        user: {
          name: {
            firstName: fullName?.givenName ?? undefined,
            lastName: fullName?.familyName ?? undefined,
          },
        },
      },
    },
    // Lets the server take Re:bots off the person's Apple account when they leave.
    keep: async () => {
      if (authorizationCode) {
        await authClient.$fetch("/apple/grant", {
          method: "POST",
          body: {
            bundleId: Constants.expoConfig?.ios?.bundleIdentifier,
            code: authorizationCode,
          },
        });
      }
    },
  };
};

const askForGoogle = async (): Promise<Proof | null> => {
  // Loaded on press: it asks for its native part at once, and the sign-in must show without it.
  const { GoogleSignin, isSuccessResponse } =
    await import("@react-native-google-signin/google-signin");
  GoogleSignin.configure({
    // The server only takes tokens made for the website's client.
    webClientId: googleWebClientId,
    iosClientId: googleIosClientId,
  });
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  const response = await GoogleSignin.signIn();
  if (!isSuccessResponse(response)) {
    return null;
  }
  // Re:bots keeps the session from here: signing in again shows the choice of accounts.
  await GoogleSignin.signOut();
  if (!response.data.idToken) {
    throw new Error("Google sent no token");
  }
  return {
    body: { provider: "google", idToken: { token: response.data.idToken } },
  };
};

const askFor = (provider: SocialProvider) =>
  provider === "apple" ? askForApple() : askForGoogle();

const keepQuietly = async ({ keep }: Proof) => {
  try {
    await keep?.();
  } catch (error) {
    // The person is signed in all the same.
    console.warn("The Apple grant was not kept", error);
  }
};

/** Signs in, or says what went wrong. Null when it worked, and when the person changed their mind. */
export const signInWith = async (
  provider: SocialProvider
): Promise<string | null> => {
  try {
    const proof = await askFor(provider);
    if (!proof) {
      return null;
    }
    const { error } = await authClient.signIn.social(proof.body);
    if (error) {
      return FAILED;
    }
    await keepQuietly(proof);
    return null;
  } catch (error) {
    console.warn(`Sign in with ${provider} failed`, error);
    return FAILED;
  }
};

/** Connects an account to the one that is signed in. Null when the person closed the sheet. */
export const connectAccount = async (provider: SocialProvider) => {
  const proof = await askFor(provider);
  if (!proof) {
    return null;
  }
  const { error } = await authClient.linkSocial(proof.body);
  if (!error) {
    await keepQuietly(proof);
  }
  return { error };
};
