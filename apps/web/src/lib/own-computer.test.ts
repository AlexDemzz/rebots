import { describe, expect, it } from "vitest";

import { isOwnComputer } from "./own-computer";

describe(isOwnComputer, () => {
  it.each([
    "http://localhost:4181",
    "http://app.localhost",
    "http://127.0.0.1:3001",
    "http://[::1]:3001",
  ])("knows %s", (origin) => {
    expect(isOwnComputer(origin)).toBeTruthy();
  });

  it.each(["https://rebots.app", "https://localhost.example.com"])(
    "leaves %s alone",
    (origin) => {
      expect(isOwnComputer(origin)).toBeFalsy();
    }
  );
});
