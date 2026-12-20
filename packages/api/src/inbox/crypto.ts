const encoder = new TextEncoder();
const decoder = new TextDecoder();

export const newId = (prefix: string): string =>
  `${prefix}_${crypto.randomUUID().replaceAll("-", "")}`;

export const toBase64 = (bytes: ArrayBuffer | Uint8Array): string => {
  const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let binary = "";
  for (const byte of view) {
    binary += String.fromCodePoint(byte);
  }
  return btoa(binary);
};

export const fromBase64 = (value: string): Uint8Array<ArrayBuffer> => {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.codePointAt(index) ?? 0;
  }
  return bytes;
};

const secretKey = async (masterSecret: string): Promise<CryptoKey> => {
  const material = await crypto.subtle.importKey(
    "raw",
    encoder.encode(masterSecret),
    "HKDF",
    false,
    ["deriveKey"]
  );
  return crypto.subtle.deriveKey(
    {
      name: "HKDF",
      hash: "SHA-256",
      salt: encoder.encode("openloops"),
      info: encoder.encode("reply-secret:v1"),
    },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
};

export const encryptSecret = async (
  plaintext: string,
  masterSecret: string
): Promise<string> => {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    await secretKey(masterSecret),
    encoder.encode(plaintext)
  );
  return `v1:${toBase64(iv)}:${toBase64(ciphertext)}`;
};

export const decryptSecret = async (
  sealed: string,
  masterSecret: string
): Promise<string> => {
  const [version, iv, ciphertext] = sealed.split(":");
  if (version !== "v1" || !iv || !ciphertext) {
    throw new Error("Unsupported secret format");
  }
  const plaintext = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: fromBase64(iv) },
    await secretKey(masterSecret),
    fromBase64(ciphertext)
  );
  return decoder.decode(plaintext);
};
