import { Group } from "@/components/ui/group";
import { GroupSwitch } from "@/components/ui/group-switch";
import { POSTHOG } from "@/lib/env";

import { answerConsent, useConsent } from "./consent";
import { COPY, PURPOSES, QUESTIONS } from "./purposes";
import type { Purpose } from "./purposes";

const ConsentSwitch = ({ purpose }: { purpose: Purpose }) => {
  const { title, body } = QUESTIONS[purpose];
  return (
    <GroupSwitch
      title={title}
      description={body}
      isOn={useConsent(purpose) === true}
      onChange={(isOn) => answerConsent(purpose, isOn)}
    />
  );
};

/** The same questions, in the settings. Nothing in a build that reports nothing. */
export const ConsentGroup = () =>
  POSTHOG ? (
    <Group title={COPY.settingsTitle} footer={COPY.settingsFooter}>
      {PURPOSES.map((purpose) => (
        <ConsentSwitch key={purpose} purpose={purpose} />
      ))}
    </Group>
  ) : null;
