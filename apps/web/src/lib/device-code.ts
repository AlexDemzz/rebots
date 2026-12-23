/** The code as both the app and the browser show it, so people can compare them at a glance. */
export const spacedCode = (code: string) =>
  code.replace(/^(?<start>.{4})(?=.)/u, "$<start>-");
