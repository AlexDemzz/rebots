import type { CodePurpose, SendCode } from "@rebots/auth";

import { ENV } from "./env.server";

const escapeHtml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");

const COPY: Record<CodePurpose, { intro: string; unexpected: string }> = {
  "sign-in": {
    intro: "Your Re:bots sign-in code is",
    unexpected: "If you didn't ask for it, you can ignore this email.",
  },
  "current-email": {
    intro: "Your code to change the email of your Re:bots account is",
    unexpected:
      "If you didn't ask for it, someone may be signed in to your account. Don't give this code to anyone.",
  },
  "new-email": {
    intro: "Your code to use this address for your Re:bots account is",
    unexpected: "If you didn't ask for it, you can ignore this email.",
  },
};

export const sendCode: SendCode = async ({
  email,
  code,
  purpose,
  expiresInMinutes,
}) => {
  const { intro, unexpected } = COPY[purpose];
  const text = [
    `${intro} ${code}.`,
    `It expires in ${expiresInMinutes} minutes.`,
    "",
    unexpected,
  ].join("\n");
  const html = `<p>${intro}</p>
<p style="font-size:24px;font-weight:600;letter-spacing:4px;font-family:ui-monospace,Menlo,monospace">${escapeHtml(code)}</p>
<p>It expires in ${expiresInMinutes} minutes.</p>
<p style="color:#737373">${unexpected}</p>`;

  await ENV.EMAIL.send({
    from: { name: "Re:bots", email: ENV.EMAIL_FROM },
    to: email,
    subject: `${code} is your Re:bots code`,
    text,
    html,
  });
};
