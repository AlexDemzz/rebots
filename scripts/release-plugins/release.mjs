// Runs the checks, says what each place needs, then releases to those that are ready. It knows
// nothing of any one place.

import { mapSequentially } from "../../packages/api/src/inbox/sequential.ts";

const MARKS = {
  current: "=",
  change: "→",
  held: "‖",
  blocked: "✗",
  skipped: "-",
};

const settle = async (work) => {
  try {
    return { value: await work() };
  } catch (error) {
    return { error };
  }
};

const inspect = async (place) => {
  const { value, error } = await settle(place.inspect);
  return {
    ...place,
    plan: error ? { state: "blocked", summary: error.message } : value,
  };
};

const isStuck = ({ plan }) => ["blocked", "held"].includes(plan.state);

/** What depends on a place that stays behind stays behind too. */
const holdDependents = (places) =>
  places.map((place) => {
    const { after, plan } = place;
    const isWaiting = places.some(
      (other) => other.name === after && isStuck(other)
    );
    return isWaiting && plan.state === "change"
      ? {
          ...place,
          plan: { ...plan, state: "held", reason: `Waits for ${after}.` },
        }
      : place;
  });

const runChecks = async (checks, log) => {
  const names = Object.keys(checks);
  const results = await Promise.all(names.map((name) => settle(checks[name])));
  for (const [index, { error }] of results.entries()) {
    log(
      error ? `  ✗ ${names[index]}: ${error.message}` : `  ✓ ${names[index]}`
    );
  }
  return results.every(({ error }) => !error);
};

const showDiffs = (places, log) => {
  for (const { title, plan } of places) {
    if (plan.diff) {
      log(`\n=== ${title}\n${plan.diff}`);
    }
    if (plan.texts) {
      const [before, after] = plan.texts.map((text) => text.trim().split("\n"));
      log(`\n=== ${title}`);
      for (const line of before.filter((old) => !after.includes(old))) {
        log(`- ${line}`);
      }
      for (const line of after.filter((added) => !before.includes(added))) {
        log(`+ ${line}`);
      }
    }
  }
};

const showPlan = (places, log) => {
  log("\nPlan");
  for (const { name, title, plan } of places) {
    log(`  ${MARKS[plan.state]} ${name.padEnd(8)} ${title}`);
    log(`             ${plan.state}: ${plan.summary}`);
    for (const note of [plan.reason, plan.warning].filter(Boolean)) {
      log(`             ${note}`);
    }
  }
};

/** A place that stays behind has nothing to finish by hand yet. */
const showByHand = (places, missed, log) => {
  const steps = places
    .filter(({ name }) => !missed.has(name))
    .map(({ byHand, plan }) => byHand?.(plan))
    .filter(Boolean);
  if (steps.length > 0) {
    log("\nBy hand");
    for (const step of steps) {
      log(`  • ${step}`);
    }
  }
};

const stuckNames = (places) =>
  new Set(places.filter(isStuck).map(({ name }) => name));

const releaseAll = async ({ places, releaseSource, log }) => {
  const missed = stuckNames(places);
  const waiting = places.filter(({ plan }) => plan.state === "change");
  log("\nRelease");
  // A new version that no place takes would only leave a number behind.
  if (waiting.length === 0) {
    log("Nothing to release.");
    return { missed, hint: "" };
  }
  const { value: source, error: sourceError } = await settle(releaseSource);
  if (sourceError) {
    log(`✗ rebots   ${sourceError.message}`);
    for (const { name } of waiting) {
      missed.add(name);
    }
    return {
      missed,
      hint: " Nothing was released: fix this, then run the same command again.",
    };
  }
  const releaseOne = async ({ name, after, release }) => {
    if (missed.has(after)) {
      missed.add(name);
      log(`‖ ${name.padEnd(8)} waits for ${after}`);
      return;
    }
    const { value, error } = await settle(() => release(source));
    if (error) {
      missed.add(name);
      log(`✗ ${name.padEnd(8)} ${error.message}`);
    } else {
      log(`✓ ${name.padEnd(8)} ${value}`);
    }
  };
  // One at a time: Hermes pins what GitHub has just received.
  await mapSequentially(waiting, releaseOne);
  return {
    missed,
    hint: " The same command without a version picks up from there.",
  };
};

/** Returns the exit code: 0 when nothing is left but the steps by hand. */
export const releasePlaces = async ({
  title,
  execute,
  places: asked,
  checks,
  releaseSource,
  log = console.log,
}) => {
  log(`Re:bots plugins, ${title}${execute ? "" : " (dry run)"}\n\nChecks`);
  const [passed, plans] = await Promise.all([
    runChecks(
      {
        ...checks,
        ...Object.fromEntries(
          asked
            .filter(({ check }) => check)
            .map(({ name, check }) => [`${name}: its own checks pass`, check])
        ),
      },
      log
    ),
    Promise.all(asked.map(inspect)),
  ]);
  const places = holdDependents(plans);
  showDiffs(places, log);
  showPlan(places, log);

  if (!execute) {
    showByHand(places, stuckNames(places), log);
    log(
      passed
        ? '\nNothing was changed. To release: the same command with --execute --changes "<what changed>".'
        : "\nNothing was changed. A release waits until every check passes."
    );
    return passed ? 0 : 1;
  }
  if (!passed) {
    log("\nNothing was changed: a check failed.");
    return 1;
  }

  const { missed, hint } = await releaseAll({ places, releaseSource, log });
  showByHand(places, missed, log);
  if (missed.size > 0) {
    log(`\nNot released: ${[...missed].join(", ")}.${hint}`);
    return 1;
  }
  return 0;
};
