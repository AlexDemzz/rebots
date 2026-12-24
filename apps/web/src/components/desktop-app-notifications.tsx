import { Button } from "@rebots/ui/components/button";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { getDesktopBridge } from "@/lib/desktop";

// A system can take a notification and still not show it, so a sent test proves nothing.
const TEST_RESULTS = {
  sent: "Test sent. If you don't see it, check your system's notification settings and Do Not Disturb.",
  refused:
    "Your system refused the test. Check its notification settings for Re:bots.",
};

export const DesktopAppNotifications = () => {
  const [result, setResult] = useState<keyof typeof TEST_RESULTS | null>(null);
  const { data: access, refetch } = useQuery({
    queryKey: ["desktop-notification-access"],
    queryFn: async () =>
      (await getDesktopBridge()?.getNotificationAccess?.()) ?? null,
  });

  // The setting changes in another window, and this one stays visible meanwhile.
  useEffect(() => {
    const onFocus = () => refetch();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [refetch]);

  const sendTest = async () => {
    const ok = await getDesktopBridge()?.notify({
      title: "Re:bots",
      body: "Native desktop notifications work.",
    });
    setResult(ok ? "sent" : "refused");
    await refetch();
  };

  if (access === "denied") {
    return (
      <div className="flex items-center gap-3">
        <p className="text-destructive text-sm">
          Turned off in your system settings.
        </p>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => getDesktopBridge()?.openNotificationSettings?.()}
        >
          Open settings
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        {access === "granted" && (
          <p className="text-success text-sm">
            Active in the Re:bots desktop app.
          </p>
        )}
        <Button variant="secondary" size="sm" onClick={sendTest}>
          Send test
        </Button>
      </div>
      <output className="text-muted-foreground text-sm empty:hidden">
        {result && TEST_RESULTS[result]}
      </output>
    </div>
  );
};
