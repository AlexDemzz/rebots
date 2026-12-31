import { Button as HeroButton } from "heroui-native/button";
import type { ButtonRootProps } from "heroui-native/button";
import { cn } from "heroui-native/utils";
import type { ReactNode } from "react";
import { useReducedMotion } from "react-native-reanimated";

import { Icon } from "./icon";

type Variant =
  | "default"
  | "secondary"
  | "ghost"
  | "ghost-muted"
  | "destructive";

const HERO_VARIANT = {
  default: "primary",
  secondary: "secondary",
  ghost: "ghost",
  "ghost-muted": "tertiary",
  destructive: "danger",
} as const satisfies Record<Variant, ButtonRootProps["variant"]>;

/**
 * The app's buttons. The raised ones carry their fill, edge and ledge in global.css and go down
 * onto the page when pressed. `ghost` stays flat, and `ghost-muted` is the same in gray, beside what matters more.
 */
const Root = ({
  variant = "default",
  size = "md",
  isPicked,
  isPill = false,
  className,
  children,
  ...props
}: {
  variant?: Variant;
  size?: "sm" | "md" | "lg";
  /** One of a few answers of equal weight, and whether it is the one given. */
  isPicked?: boolean;
  /** Fully round, inside a notice. */
  isPill?: boolean;
  className?: string;
  children: ReactNode;
} & Pick<
  ButtonRootProps,
  | "accessibilityLabel"
  | "accessibilityRole"
  | "hitSlop"
  | "isDisabled"
  | "isIconOnly"
  | "onPress"
  | "onPressIn"
  | "testID"
>) => {
  const reducedMotion = useReducedMotion();
  const raised = variant !== "ghost" && variant !== "ghost-muted";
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
        isPicked && "border-foreground",
        isPill && "rounded-full px-4",
        raised &&
          !reducedMotion &&
          "active:translate-y-0.5 disabled:translate-y-0.5",
        !raised && "active:bg-pressed bg-transparent",
        // Its height follows its label, and an icon has none.
        props.isIconOnly && "size-11 px-0 py-0",
        className
      )}
      accessibilityState={
        isPicked === undefined ? undefined : { selected: isPicked }
      }
      {...props}
    >
      {isPicked ? (
        <>
          <Icon name="check" size={15} />
          {/* Beside an icon, plain text would not be drawn. */}
          <HeroButton.Label>{children}</HeroButton.Label>
        </>
      ) : (
        children
      )}
    </HeroButton>
  );
};

/** `Button.Label` is for a button that also holds a logo: plain text needs none. */
export const Button = Object.assign(Root, { Label: HeroButton.Label });
