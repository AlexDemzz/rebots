import { createFileRoute, redirect } from "@tanstack/react-router";

/** Gone, for the links that published plugins and older messages still hold. */
export const Route = createFileRoute("/help")({
  beforeLoad: () => {
    throw redirect({ to: "/connect", statusCode: 301 });
  },
});
