import { MARK_PATH, MARK_VIEW_BOX } from "@rebots/client/mark-path";
import type { ComponentProps } from "react";

export const Mark = ({
  label,
  ...props
}: ComponentProps<"svg"> & { label?: string }) => (
  <svg
    viewBox={MARK_VIEW_BOX}
    width="12"
    height="30"
    fill="currentColor"
    role={label ? "img" : undefined}
    aria-label={label}
    aria-hidden={label ? undefined : true}
    {...props}
  >
    <path d={MARK_PATH} />
  </svg>
);
