import type { SendSignInCode } from "@openloops/auth";

import { ENV } from "./env.server";

const escapeHtml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");

export const sendSignInCode: SendSignInCode = async ({
  email,
  code,
  expiresInMinutes,
}) => {
  const text = [
    `Your OpenLoops sign-in code is ${code}.`,
    `It expires in ${expiresInMinutes} minutes.`,
    "",
    "If you didn't ask for it, you can ignore this email.",
  ].join("\n");
  const html = `<p>Your OpenLoops sign-in code is</p>
<p style="font-size:24px;font-weight:600;letter-spacing:4px;font-family:ui-monospace,Menlo,monospace">${escapeHtml(code)}</p>
<p>It expires in ${expiresInMinutes} minutes.</p>
<p style="color:#737373">If you didn't ask for it, you can ignore this email.</p>`;

  await ENV.EMAIL.send({
    from: { name: "OpenLoops", email: ENV.EMAIL_FROM },
    to: email,
    subject: `${code} is your OpenLoops code`,
    text,
    html,
  });
};
