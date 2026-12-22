import type { ReactNode } from "react";

/** An icon in the room of a source's logo, so the names below each other start on one edge. */
export const NavIcon = ({ children }: { children: ReactNode }) => (
  <span aria-hidden className="grid size-4.5 flex-none place-items-center">
    {children}
  </span>
);
