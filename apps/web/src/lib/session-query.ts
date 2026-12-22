import { queryOptions } from "@tanstack/react-query";

import { getUser } from "@/functions/get-user";

/**
 * The signed-in session, asked for once per page load. It only decides which page to show:
 * the API checks the session itself, and the router drops this copy when the API refuses it.
 */
export const sessionQuery = queryOptions({
  queryKey: ["session"],
  queryFn: () => getUser(),
  staleTime: "static",
  gcTime: Number.POSITIVE_INFINITY,
});
