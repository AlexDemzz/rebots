import { REBOTS_SKILL } from "@rebots/client/install";
import type { ComponentProps } from "react";

import { FoldedBlock } from "./folded-block";

/** The skill to add by hand. */
export const SkillBlock = (
  props: Pick<ComponentProps<typeof FoldedBlock>, "size" | "variant">
) => (
  <FoldedBlock
    title="SKILL.md"
    value={REBOTS_SKILL}
    copyLabel="Copy the skill"
    {...props}
  />
);
