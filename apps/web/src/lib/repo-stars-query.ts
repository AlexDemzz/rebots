import { queryOptions } from "@tanstack/react-query";

import { getRepoStars } from "@/functions/get-repo-stars";

export const repoStarsQuery = queryOptions({
  queryKey: ["repo-stars"],
  queryFn: () => getRepoStars(),
  staleTime: "static",
});
