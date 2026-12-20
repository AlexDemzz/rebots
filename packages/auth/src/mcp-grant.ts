// The access-token claim that names the source an MCP client was granted.
export const SOURCE_CLAIM = "openloops_source";

// Sent on POST /api/auth/oauth2/consent to bind that authorization to one source.
export const CONSENT_SOURCE_HEADER = "x-openloops-source";

export const mcpResource = (baseUrl: string) => `${baseUrl}/mcp`;

export const mcpResourceMetadata = (baseUrl: string) =>
  `${baseUrl}/.well-known/oauth-protected-resource/mcp`;
