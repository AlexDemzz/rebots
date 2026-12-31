import { useRouter } from "expo-router";

import { GroupedForm } from "@/components/ui/grouped-screen";
import { authClient } from "@/lib/auth-client";
import { toast } from "@/lib/toast";
import { ChangeEmailForm } from "@/settings/change-email-form";

const ChangeEmailScreen = () => {
  const { data } = authClient.useSession();
  const router = useRouter();
  return (
    <GroupedForm>
      {data ? (
        <ChangeEmailForm
          email={data.user.email}
          onChanged={() => {
            // The session in memory still has the old address.
            authClient.$store.notify("$sessionSignal");
            router.back();
            toast.info({ title: "Email changed" });
          }}
        />
      ) : null}
    </GroupedForm>
  );
};

export default ChangeEmailScreen;
