export interface Refusal {
  code?: string;
  message?: string;
}

/** What the server finds wrong with the new address, and not with the code just typed. */
const ADDRESS_REFUSALS = new Set([
  "CODE_NOT_SENT",
  "TOO_MANY_CODES",
  "sign_in_restricted",
]);

export const isAddressRefusal = ({ code = "" }: Refusal) =>
  ADDRESS_REFUSALS.has(code);

export const refusalMessage = ({ message }: Refusal) =>
  message ?? "Something went wrong. Try again.";

/** Why a code was refused, and `wayOut` once it can't be tried again. */
export const codeRefusalMessage = (error: Refusal, wayOut: string) => {
  switch (error.code) {
    case "TOO_MANY_ATTEMPTS": {
      return `Too many tries. ${wayOut}.`;
    }
    case "OTP_EXPIRED": {
      return `That code has expired. ${wayOut}.`;
    }
    case "INVALID_OTP": {
      return "That code doesn't match. Check the latest email.";
    }
    default: {
      return refusalMessage(error);
    }
  }
};
