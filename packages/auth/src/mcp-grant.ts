// The access-token claim that names the source an MCP client was granted.
export const SOURCE_CLAIM = "openloops_source";

export const mcpResource = (baseUrl: string) => `${baseUrl}/mcp`;

export const mcpResourceMetadata = (baseUrl: string) =>
  `${baseUrl}/.well-known/oauth-protected-resource/mcp`;
