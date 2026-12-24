import { requireMcpAuth } from "@better-auth/mcp";

import type { Auth } from "./index";
import { mcpResource } from "./mcp-grant";

/** Serves a call to /mcp with the claims of its access token, or answers with the OAuth challenge. */
export const mcpAccess =
  (auth: Auth, baseUrl: string) =>
  (
    request: Request,
    serve: (claims: Record<string, unknown>) => Promise<Response>
  ): Promise<Response> =>
    requireMcpAuth(auth, (_verified, claims) => serve(claims), {
      resource: mcpResource(baseUrl),
    })(request);
