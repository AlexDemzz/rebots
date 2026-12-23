import { Image } from "react-native";

import apple from "@/assets/images/logos/apple.png";
import google from "@/assets/images/logos/google.png";
import type { SocialProvider } from "@/lib/social-sign-in";

/** From svgl.app. Apple's takes the color of the text; Google's keeps its own. */
export const SocialLogo = ({ provider }: { provider: SocialProvider }) => (
  <Image
    source={provider === "apple" ? apple : google}
    resizeMode="contain"
    className="size-5"
    tintColorClassName={provider === "apple" ? "accent-foreground" : undefined}
    accessibilityElementsHidden
    importantForAccessibility="no-hide-descendants"
  />
);
