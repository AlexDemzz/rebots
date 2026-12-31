const cookies = () =>
  document.cookie.split("; ").map((cookie) => {
    const [name = "", ...value] = cookie.split("=");
    return { name, value: value.join("=") };
  });

const choiceCookie = (key: string) => `__ph_opt_in_out_${key}`;

/** When someone said no to the first version of the question, which PostHog kept itself. Null without a no. */
export const refusedBefore = (key: string): number | null => {
  const saved = new Map(cookies().map(({ name, value }) => [name, value]));
  return saved.get(choiceCookie(key)) === "0"
    ? Number(saved.get(`${choiceCookie(key)}_out_at`)) || Date.now()
    : null;
};

/** PostHog puts its cookies on the widest domain it can, so each one is tried. */
const removeCookie = (name: string) => {
  const parts = window.location.hostname.split(".");
  const domains = parts.map((_, index) => parts.slice(index).join("."));
  return Promise.allSettled(
    [null, ...domains].map((domain) => cookieStore.delete({ name, domain }))
  );
};

/** Erases all that PostHog keeps in this browser: its identifiers, and the choice it used to hold. */
export const forgetIds = async (key: string) => {
  const isPostHogs = (name: string) =>
    name.startsWith(`ph_${key}`) || name.startsWith(choiceCookie(key));
  try {
    for (const storage of [localStorage, sessionStorage]) {
      for (const name of Object.keys(storage).filter(isPostHogs)) {
        storage.removeItem(name);
      }
    }
  } catch {
    // A browser that refuses its storage has nothing of PostHog in it.
  }
  // Only over https, and in browsers since 2025. PostHog erases its own cookie when it is stopped.
  if ("cookieStore" in window) {
    const names = cookies()
      .map(({ name }) => name)
      .filter(isPostHogs);
    await Promise.all(names.map(removeCookie));
  }
};
