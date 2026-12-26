// The skill, for scripts that Node runs itself: it doesn't add ".ts" to our imports, so this does.

import { registerHooks } from "node:module";

registerHooks({
  resolve: (specifier, context, next) =>
    next(
      specifier.startsWith("./") && context.parentURL?.endsWith(".ts")
        ? `${specifier}.ts`
        : specifier,
      context
    ),
});

export const { REBOTS_SKILL, REBOTS_SKILL_WITHOUT_ROUTINE } =
  await import("../packages/api/src/inbox/skill.ts");

// rebots.app/install indents the skill inside a list.
const flat = (text) => text.replaceAll(/^ +/gmu, "").trim();

export const hasSkill = (text) => flat(text).includes(flat(REBOTS_SKILL));
