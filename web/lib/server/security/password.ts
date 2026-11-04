import * as nodeCrypto from "node:crypto";
import { randomBytes, timingSafeEqual } from "node:crypto";

const argon2 = nodeCrypto.argon2;
if (typeof argon2 !== "function") {
  throw new Error("ARGON2ID_REQUIRES_NODE_24_7: Node.js 24.7 이상이 필요합니다. 서버 런타임을 Node 24.x로 설정해 주세요.");
}

const MEMORY = 65_536;
const PASSES = 3;
const PARALLELISM = 1;
const TAG_LENGTH = 32;

function derive(value: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    argon2("argon2id", { message: value, nonce: salt, parallelism: PARALLELISM, tagLength: TAG_LENGTH, memory: MEMORY, passes: PASSES }, (error, derived) => {
      if (error) reject(new Error("비밀번호 검증을 처리할 수 없습니다."));
      else resolve(derived);
    });
  });
}

/** PHC representation; the fixed cost prevents untrusted stored parameters causing excessive work. */
export async function hashSecret(value: string): Promise<string> {
  if (value.length < 1 || value.length > 1_024) throw new Error("비밀번호 길이를 확인해 주세요.");
  const salt = randomBytes(16);
  const tag = await derive(value, salt);
  return `$argon2id$v=19$m=${MEMORY},t=${PASSES},p=${PARALLELISM}$${salt.toString("base64").replace(/=+$/, "")}$${tag.toString("base64").replace(/=+$/, "")}`;
}

export async function verifySecret(value: string, encoded: string): Promise<boolean> {
  if (value.length < 1 || value.length > 1_024) return false;
  const match = /^\$argon2id\$v=19\$m=65536,t=3,p=1\$([A-Za-z\d+/]{22})\$([A-Za-z\d+/]{43})$/.exec(encoded);
  if (!match) return false;
  const expected = Buffer.from(match[2], "base64");
  const actual = await derive(value, Buffer.from(match[1], "base64"));
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export function isValidPin(value: unknown): value is string {
  return typeof value === "string" && /^\d{4,6}$/.test(value);
}

export async function hashPin(value: string): Promise<string> {
  if (!isValidPin(value)) throw new Error("열람 비밀번호는 숫자 4~6자리여야 합니다.");
  return hashSecret(value);
}

export async function verifyPin(value: string, encoded: string): Promise<boolean> {
  return isValidPin(value) && verifySecret(value, encoded);
}
