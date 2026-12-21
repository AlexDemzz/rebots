// User-Agent Client Hints ship in Chromium browsers but not in the DOM lib TypeScript has.
// https://wicg.github.io/ua-client-hints/#navigatoruadata
interface NavigatorUAData {
  getHighEntropyValues: (
    hints: string[]
  ) => Promise<{ architecture?: string; platform?: string }>;
}

interface Navigator {
  readonly userAgentData?: NavigatorUAData;
}
