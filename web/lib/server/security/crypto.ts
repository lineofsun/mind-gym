import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

export interface Encryption {
  encrypt(value: unknown, context: string): string;
  decrypt<T>(envelope: string, context: string): T;
}

/** Keys are server-only 32-byte values (hex or base64); never derive them from passwords. */
export function parseEncryptionKey(value: string | Buffer): Buffer {
  const key = Buffer.isBuffer(value)
    ? Buffer.from(value)
    : /^[a-f\d]{64}$/i.test(value)
      ? Buffer.from(value, "hex")
      : /^[A-Za-z\d+/]{43}=$/.test(value)
        ? Buffer.from(value, "base64")
        : Buffer.alloc(0);
  if (key.length !== 32) throw new Error("암호화 키는 32바이트여야 합니다.");
  return key;
}

/** The context binds ciphertext to its record/field, preventing cross-record substitution. */
export function createEncryption(value: string | Buffer, keyId = "v1"): Encryption {
  const key = parseEncryptionKey(value);
  if (!/^[A-Za-z\d_-]{1,32}$/.test(keyId)) throw new Error("잘못된 암호화 키 식별자입니다.");
  const aad = (context: string) => Buffer.from(`mg1:${keyId}:${context}`, "utf8");
  return {
    encrypt(value, context) {
      const nonce = randomBytes(12);
      const cipher = createCipheriv("aes-256-gcm", key, nonce, { authTagLength: 16 });
      cipher.setAAD(aad(context));
      const plaintext = JSON.stringify(value);
      if (plaintext === undefined) throw new Error("암호화할 값이 없습니다.");
      const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
      return ["mg1", keyId, nonce.toString("base64url"), ciphertext.toString("base64url"), cipher.getAuthTag().toString("base64url")].join(".");
    },
    decrypt<T>(envelope: string, context: string): T {
      try {
        if (envelope.length > 262_144) throw new Error();
        const parts = envelope.split(".");
        if (parts.length !== 5 || parts[0] !== "mg1" || parts[1] !== keyId || parts.slice(2).some((part) => !/^[A-Za-z\d_-]+$/.test(part))) throw new Error();
        const nonce = Buffer.from(parts[2], "base64url");
        const tag = Buffer.from(parts[4], "base64url");
        if (nonce.length !== 12 || tag.length !== 16) throw new Error();
        const decipher = createDecipheriv("aes-256-gcm", key, nonce, { authTagLength: 16 });
        decipher.setAAD(aad(context));
        decipher.setAuthTag(tag);
        const plaintext = Buffer.concat([decipher.update(Buffer.from(parts[3], "base64url")), decipher.final()]);
        return JSON.parse(plaintext.toString("utf8")) as T;
      } catch {
        // Do not leak ciphertext, plaintext, keys, or crypto implementation errors.
        throw new Error("암호화된 데이터를 확인할 수 없습니다.");
      }
    },
  };
}
