import { useQueryErrorResetBoundary } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import type { ErrorComponentProps } from "@tanstack/react-router";
import { useEffect } from "react";

export const RouteError = ({ error }: ErrorComponentProps) => {
  const router = useRouter();
  const { reset } = useQueryErrorResetBoundary();
  useEffect(() => {
    reset();
  }, [reset]);

  return (
    <div className="flex flex-col items-start gap-2 p-6 text-sm">
      <p className="font-medium">This screen failed to load.</p>
      <p className="text-muted-foreground text-xs">
        {error instanceof Error ? error.message : "Unknown error"}
      </p>
      <button
        type="button"
        className="underline underline-offset-2"
        onClick={() => router.invalidate()}
      >
        Try again
      </button>
    </div>
  );
};
