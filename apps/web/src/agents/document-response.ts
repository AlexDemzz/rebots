/** A public document a program reads, from any origin. */
export const documentResponse = (
  body: string,
  contentType: string,
  headers: Record<string, string> = {}
) =>
  new Response(body, {
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=300",
      "Access-Control-Allow-Origin": "*",
      ...headers,
    },
  });
