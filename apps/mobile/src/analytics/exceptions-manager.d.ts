// React Native's own reporter of errors, without types of its own. PostHog wraps it too.
declare module "react-native/Libraries/Core/ExceptionsManager" {
  const ExceptionsManager: {
    handleException: (error: unknown, isFatal: boolean) => void;
  };
  export default ExceptionsManager;
}
