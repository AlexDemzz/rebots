import { Button } from "@openloops/ui/components/button";
import { CheckIcon, CopyIcon } from "lucide-react";
import { useState } from "react";
import type { ComponentProps } from "react";

import { toast } from "@/lib/toast";

export const CopyButton = ({
  value,
  label = "Copy",
  ...props
}: { value: string; label?: string } & Omit<
  ComponentProps<typeof Button>,
  "onClick" | "children"
>) => {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      variant="outline"
      size="sm"
      {...props}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
        } catch {
          toast.error("Couldn't copy. Select the text and copy it by hand.");
          return;
        }
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
    >
      {copied ? (
        <CheckIcon data-icon="inline-start" />
      ) : (
        <CopyIcon data-icon="inline-start" />
      )}
      {copied ? "Copied" : label}
    </Button>
  );
};

export const CodeBlock = ({ code, label }: { code: string; label: string }) => (
  <figure className="flex min-w-0 flex-col gap-2">
    <figcaption className="text-muted-foreground flex items-center justify-between gap-2 text-xs">
      {label}
      <CopyButton value={code} size="xs" />
    </figcaption>
    <pre className="bg-muted/40 max-h-96 overflow-auto rounded-lg border p-3 font-mono text-xs/relaxed [overflow-wrap:anywhere] whitespace-pre-wrap">
      {code}
    </pre>
  </figure>
);
