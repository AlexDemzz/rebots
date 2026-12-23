import { createAuth } from "@rebots/auth";
import { verification } from "@rebots/db/schema/auth";
import { describe, expect, it } from "vitest";

import { mapSequentially } from "./sequential";
import { createTestRuntime } from "./test-support";

const OWNER = "sam@example.test";

const setUp = async () => {
  const { runtime } = await createTestRuntime();
  const { baseUrl, db } = runtime;
  const mails: { email: string; code: string }[] = [];
  const auth = createAuth(
    { BETTER_AUTH_URL: baseUrl, BETTER_AUTH_SECRET: "s".repeat(32) },
    db,
    ({ email, code }) => {
      mails.push({ email, code });
      return Promise.resolve();
    }
  );
  let machines = 0;
  /** A machine with its own address and cookies. */
  const machine = () => {
    machines += 1;
    const ip = `203.0.113.${machines}`;
    let cookie = "";
    const post = async (path: string, body: object) => {
      const response = await auth.handler(
        new Request(`${baseUrl}/api/auth${path}`, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "cf-connecting-ip": ip,
            origin: baseUrl,
            cookie,
          },
          body: JSON.stringify(body),
        })
      );
      cookie = [
        cookie,
        ...response.headers.getSetCookie().map((value) => value.split(";")[0]),
      ]
        .filter(Boolean)
        .join("; ");
      const json: unknown = await response.json();
      return { status: response.status, json };
    };
    return {
      askCode: (email = OWNER) =>
        post("/email-otp/send-verification-otp", { email, type: "sign-in" }),
      signIn: (otp = mails.at(-1)?.code) =>
        post("/sign-in/email-otp", { email: OWNER, otp }),
    };
  };
  const useUpSends = (email = OWNER) =>
    mapSequentially(Array.from({ length: 5 }, machine), (stranger) =>
      stranger.askCode(email)
    );
  return { db, mails, machine, useUpSends };
};

describe("codes sent to one address", () => {
  it("stop after five, whatever the number of machines and tags", async () => {
    const { mails, machine, useUpSends } = await setUp();
    await useUpSends();

    await expect(machine().askCode()).resolves.toMatchObject({
      status: 429,
      json: { code: "TOO_MANY_CODES" },
    });
    await expect(
      machine().askCode("sam+more@example.test")
    ).resolves.toMatchObject({ status: 429 });
    expect(mails).toHaveLength(5);
  });

  it("are counted when the address is spelled with a lookalike letter", async () => {
    const { mails, machine, useUpSends } = await setUp();
    await useUpSends("kate@example.test");

    // The Kelvin sign, which is a plain k once in lowercase.
    await expect(
      machine().askCode("\u212Aate@example.test")
    ).resolves.toMatchObject({ status: 429 });
    expect(mails).toHaveLength(5);
  });

  it("still reach a browser that has signed in to it before", async () => {
    const { mails, machine, useUpSends } = await setUp();
    const owner = machine();
    await owner.askCode();
    await owner.signIn();
    await useUpSends();
    const sent = mails.length;

    await expect(owner.askCode()).resolves.toMatchObject({ status: 200 });
    expect(mails).toHaveLength(sent + 1);
    await expect(owner.signIn()).resolves.toMatchObject({ status: 200 });
  });

  it("don't cancel the one its owner is typing", async () => {
    const { mails, machine } = await setUp();
    const owner = machine();
    await owner.askCode();
    const typing = mails.at(-1)?.code;
    await machine().askCode();

    await expect(owner.signIn(typing)).resolves.toMatchObject({ status: 200 });
  });

  it("are refused without making the wait longer", async () => {
    const { db, machine, useUpSends } = await setUp();
    await useUpSends();
    const before = await db.select().from(verification);
    await machine().askCode();

    await expect(db.select().from(verification)).resolves.toHaveLength(
      before.length
    );
  });

  it("are not readable in the database", async () => {
    const { db, mails, machine } = await setUp();
    await machine().askCode();
    const rows = await db.select().from(verification);

    expect(mails[0]?.code).toMatch(/^\d{6}$/u);
    expect(JSON.stringify(rows)).not.toContain(mails[0]?.code);
  });
});
