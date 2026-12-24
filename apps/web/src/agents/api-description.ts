import { TOOLS } from "@rebots/api/inbox/tools";
import { mcpResource, mcpResourceMetadata } from "@rebots/auth/mcp-grant";

import { PUBLISHER } from "@/lib/publisher";

import { CONTRACT_URL, OPENAPI_PATH } from "./paths";

/**
 * What a program finds the API with: an OpenAPI description, the RFC 9727 catalog that points at
 * it and the MCP server's card. They describe the one public API, the MCP server, and the
 * discovery documents its clients read first. What the app calls for itself is left out.
 */

const RESOURCE_METADATA_PATH = "/.well-known/oauth-protected-resource/mcp";

// RFC 8414 puts the issuer's own path, /api/auth, after the well-known one.
const AUTHORIZATION_METADATA_PATH =
  "/.well-known/oauth-authorization-server/api/auth";

const ref = (schema: string) => ({ $ref: `#/components/schemas/${schema}` });

const json = (schema: string, description: string) => ({
  description,
  content: { "application/json": { schema: ref(schema) } },
});

const uri = (description: string) => ({
  type: "string",
  format: "uri",
  description,
});

const strings = (description: string) => ({
  type: "array",
  items: { type: "string" },
  description,
});

const SCHEMAS = {
  JsonRpcRequest: {
    type: "object",
    description:
      "One JSON-RPC 2.0 message of the Model Context Protocol. A notification has no id.",
    required: ["jsonrpc", "method"],
    properties: {
      jsonrpc: { const: "2.0", type: "string" },
      id: {
        type: ["string", "integer"],
        description: "Chosen by the client, and repeated in the answer.",
      },
      method: {
        type: "string",
        description: "The MCP method, such as tools/list or tools/call.",
        examples: ["tools/list"],
      },
      params: {
        type: "object",
        description:
          "The method's parameters. tools/call takes the tool's name and its arguments.",
      },
    },
  },
  JsonRpcResult: {
    type: "object",
    required: ["jsonrpc", "id", "result"],
    properties: {
      jsonrpc: { const: "2.0", type: "string" },
      id: {
        type: ["string", "integer"],
        description: "The id of the request it answers.",
      },
      result: { type: "object", description: "What the method returned." },
    },
  },
  JsonRpcError: {
    type: "object",
    required: ["jsonrpc", "error"],
    properties: {
      jsonrpc: { const: "2.0", type: "string" },
      id: {
        type: ["string", "integer", "null"],
        description: "The id of the request, or null when it wasn't read.",
      },
      error: {
        type: "object",
        required: ["code", "message"],
        properties: {
          code: { type: "integer", description: "The JSON-RPC error code." },
          message: { type: "string", description: "What went wrong." },
        },
      },
    },
  },
  InboxError: {
    type: "object",
    required: ["error"],
    properties: {
      error: {
        type: "object",
        required: ["code", "message"],
        properties: {
          code: {
            type: "string",
            description: "A stable identifier to branch on.",
            examples: ["unauthorized", "rate_limited"],
          },
          message: { type: "string", description: "What went wrong." },
          hint: { type: "string", description: "What to do about it." },
        },
      },
    },
  },
  ProtectedResourceMetadata: {
    type: "object",
    description: "RFC 9728 protected resource metadata.",
    required: ["resource", "authorization_servers"],
    properties: {
      resource: uri("The resource a token is bound to."),
      authorization_servers: strings("Who issues tokens for the resource."),
      bearer_methods_supported: strings("How a token is sent."),
    },
  },
  AuthorizationServerMetadata: {
    type: "object",
    description: "RFC 8414 authorization server metadata.",
    required: ["issuer", "authorization_endpoint", "token_endpoint"],
    properties: {
      issuer: uri("The authorization server's identifier."),
      authorization_endpoint: uri("Where the person allows the agent."),
      token_endpoint: uri("Where a code is exchanged for a token."),
      registration_endpoint: uri("Where a client registers itself (RFC 7591)."),
      revocation_endpoint: uri("Where a client gives a token back (RFC 7009)."),
      scopes_supported: strings("Every scope a client may ask for."),
    },
  },
};

export const openApi = (origin: string) => ({
  openapi: "3.1.0",
  info: {
    title: "Re:bots API",
    version: "1.0.0",
    description:
      "The public API of Re:bots is a remote MCP server: one endpoint that takes JSON-RPC over HTTP, behind OAuth. Agents use it to file questions, approvals and to-dos in the inbox of the person they work for, and to read the answers.",
    termsOfService: `${origin}/terms`,
    contact: {
      name: "Re:bots",
      email: PUBLISHER.email,
      url: `${origin}/contact`,
    },
    license: { name: "MIT", identifier: "MIT" },
  },
  externalDocs: {
    description: "Every field, limit, error and webhook event",
    url: CONTRACT_URL,
  },
  servers: [{ url: origin }],
  tags: [
    { name: "MCP", description: "The remote MCP server." },
    {
      name: "Discovery",
      description: "The OAuth documents a client reads first.",
    },
  ],
  paths: {
    "/mcp": {
      post: {
        operationId: "callMcp",
        tags: ["MCP"],
        summary: "Call the MCP server",
        description: `Sends one MCP message. The server keeps no session. The Accept header has to list both application/json and text/event-stream. tools/call takes ${Object.values(TOOLS).join(", ")}, and tools/list returns the input schema of each. A tool that refuses a call answers 200, with isError in its result.`,
        security: [{ rebotsOAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: ref("JsonRpcRequest"),
              example: { jsonrpc: "2.0", id: 1, method: "tools/list" },
            },
          },
        },
        responses: {
          "200": {
            description: "The method's answer, or the error it ended in.",
            content: {
              "application/json": {
                schema: { oneOf: [ref("JsonRpcResult"), ref("JsonRpcError")] },
              },
              "text/event-stream": {
                schema: {
                  type: "string",
                  description: "The same message, as a server-sent event.",
                },
              },
            },
          },
          "202": { description: "A notification was taken. It has no answer." },
          "401": {
            description:
              "No token, one that isn't valid, or an agent the person has disconnected.",
            headers: {
              "WWW-Authenticate": {
                description: "Points at the resource metadata.",
                schema: { type: "string" },
              },
            },
            content: {
              "application/json": {
                schema: { oneOf: [ref("JsonRpcError"), ref("InboxError")] },
              },
            },
          },
          "406": json(
            "JsonRpcError",
            "The Accept header doesn't list both application/json and text/event-stream."
          ),
          "429": {
            ...json(
              "InboxError",
              "More than 120 calls in a minute from one platform."
            ),
            headers: {
              "Retry-After": {
                description: "How many seconds to wait.",
                schema: { type: "integer" },
              },
            },
          },
          default: json("JsonRpcError", "The message was refused."),
        },
      },
    },
    [RESOURCE_METADATA_PATH]: {
      get: {
        operationId: "getMcpResourceMetadata",
        tags: ["Discovery"],
        summary: "Find who issues tokens for the MCP server",
        security: [],
        responses: {
          "200": json("ProtectedResourceMetadata", "The metadata."),
        },
      },
    },
    [AUTHORIZATION_METADATA_PATH]: {
      get: {
        operationId: "getAuthorizationServerMetadata",
        tags: ["Discovery"],
        summary: "Find the OAuth endpoints",
        security: [],
        responses: {
          "200": json("AuthorizationServerMetadata", "The metadata."),
        },
      },
    },
  },
  components: {
    securitySchemes: {
      rebotsOAuth: {
        type: "oauth2",
        description:
          "OAuth 2.1 with PKCE. A client registers itself or names its metadata document, and the person picks the platform the agent acts for. Every token is bound to the MCP server and to that one platform: this is what limits an agent, and no scope widens it.",
        flows: {
          authorizationCode: {
            authorizationUrl: `${origin}/api/auth/oauth2/authorize`,
            tokenUrl: `${origin}/api/auth/oauth2/token`,
            refreshUrl: `${origin}/api/auth/oauth2/token`,
            scopes: {
              openid: "Tell the client which account allowed it.",
              offline_access:
                "Get a refresh token, so the person allows the agent once.",
            },
          },
        },
      },
    },
    schemas: SCHEMAS,
  },
});

export const apiCatalog = (origin: string) => ({
  linkset: [
    {
      anchor: mcpResource(origin),
      "service-desc": [
        {
          href: `${origin}${OPENAPI_PATH}`,
          type: "application/vnd.oai.openapi+json;version=3.1",
        },
      ],
      "service-doc": [
        { href: `${origin}/connect`, type: "text/html" },
        { href: CONTRACT_URL, type: "text/html" },
      ],
      "service-meta": [
        { href: mcpResourceMetadata(origin), type: "application/json" },
      ],
    },
  ],
});

export const mcpServerCard = (origin: string) => ({
  $schema:
    "https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json",
  name: "app.rebots/rebots",
  title: "Re:bots inbox",
  description:
    "The inbox where agents file questions, approvals and to-dos, and read the answers.",
  version: "1.0.0",
  websiteUrl: `${origin}/connect`,
  icons: [
    {
      src: `${origin}/icon-512.png`,
      mimeType: "image/png",
      sizes: ["512x512"],
    },
  ],
  remotes: [{ type: "streamable-http", url: mcpResource(origin) }],
});
