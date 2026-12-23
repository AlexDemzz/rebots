import { Alert } from "react-native";

import { signOut } from "./sign-out";

/** Better Auth wants a sign-in from the last day before it changes how an account is opened, or erases it. */
export const askToSignInAgain = (then: string) =>
  Alert.alert(
    "Sign in again first",
    `You signed in more than a day ago. Sign in again to show it's you, then come back to Settings to ${then}.`,
    [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign in again",
        onPress: () => {
          signOut();
        },
      },
    ]
  );
