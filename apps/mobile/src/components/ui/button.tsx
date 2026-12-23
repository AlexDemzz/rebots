import { Button as HeroButton } from "heroui-native/button";
import type { ButtonRootProps } from "heroui-native/button";
import { cn } from "heroui-native/utils";
import type { ReactNode } from "react";
import { useReducedMotion } from "react-native-reanimated";

type Variant = "default" | "secondary" | "ghost" | "destructive";

const HERO_VARIANT = {
  default: "primary",
  secondary: "secondary",
  ghost: "ghost",
  destructive: "danger",
} as const satisfies Record<Variant, ButtonRootProps["variant"]>;

/**
 * The app's buttons. The raised ones carry their fill, edge and ledge in global.css and go down
 * onto the page when pressed. `ghost` stays flat.
 */
export const Button = ({
  variant = "default",
  size = "md",
  className,
  children,
  ...props
}: {
  variant?: Variant;
  size?: "sm" | "md" | "lg";
  className?: string;
  children: ReactNode;
} & Pick<
  ButtonRootProps,
  | "accessibilityLabel"
  | "hitSlop"
  | "isDisabled"
  | "isIconOnly"
  | "onPress"
  | "testID"
>) => {
  const reducedMotion = useReducedMotion();
  const raised = variant !== "ghost";
  return (
    <HeroButton
      variant={HERO_VARIANT[variant]}
      size={size}
      feedbackVariant="none"
      // HeroUI's animated style sets `transform` even at rest, which would beat the class below.
      isAnimatedStyleActive={false}
      hitSlop={size === "sm" ? 4 : undefined}
      className={cn(
        raised && "overflow-visible",
        raised &&
          !reducedMotion &&
          "active:translate-y-0.5 disabled:translate-y-0.5",
        !raised && "active:bg-pressed",
        className
      )}
      {...props}
    >
      {children}
    </HeroButton>
  );
};
