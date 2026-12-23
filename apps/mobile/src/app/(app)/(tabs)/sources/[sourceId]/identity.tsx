import { GroupedForm } from "@/components/ui/grouped-screen";
import { IdentityForm } from "@/sources/identity-form";
import { SourceScreen } from "@/sources/source-screen";

const IdentityScreen = () => (
  <SourceScreen>
    {(source) => (
      <GroupedForm>
        <IdentityForm source={source} />
      </GroupedForm>
    )}
  </SourceScreen>
);

export default IdentityScreen;
