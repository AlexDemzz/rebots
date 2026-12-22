import { queryOptions } from "@tanstack/react-query";

import { getUser } from "@/functions/get-user";

/**
 * Who is signed in, asked for once per page load. It only decides which page to show:
 * the API checks the session itself, and the router drops this copy when the API refuses it.
 */
export const userQuery = queryOptions({
  queryKey: ["user"],
  queryFn: () => getUser(),
  staleTime: "static",
});
