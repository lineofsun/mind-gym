import { z } from "zod";

export type Gender = "male" | "female";
export type Visitor = { id: string; nickname: string; gender: Gender };
export type Credentials = { nickname: string; password: string };
export interface AuthClient {
  signUp(input: Credentials & { gender: Gender }): Promise<Visitor>;
  signIn(input: Credentials): Promise<Visitor>;
  signOut(): Promise<void>;
}
type Account = Visitor & { salt: number[]; passwordHash: string };
const key = "mind-gym.demo.accounts.v1";
const storedAccounts = z.array(
  z.object({
    id: z.string().uuid(),
    nickname: z.string().regex(/^[가-힣a-zA-Z0-9]{2,12}$/),
    gender: z.enum(["male", "female"]),
    salt: z.array(z.number().int().min(0).max(255)).length(16),
    passwordHash: z.string().regex(/^[a-f0-9]{64}$/),
  }),
);
export function validateCredentials({ nickname, password }: Credentials) {
  if (!/^[가-힣a-zA-Z0-9]{2,12}$/.test(nickname))
    throw new Error("닉네임은 한글·영문·숫자 2~12자로 입력해 주세요.");
  if (
    ["씨발", "시발", "병신", "fuck"].some((word) =>
      nickname.toLowerCase().includes(word),
    )
  )
    throw new Error("다른 사람이 편하게 부를 수 있는 닉네임을 골라 주세요.");
  if (password.length < 8 || password.length > 128)
    throw new Error("비밀번호는 8~128자로 입력해 주세요.");
}
async function hash(password: string, salt: number[]) {
  const material = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const result = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: new Uint8Array(salt),
      iterations: 120000,
      hash: "SHA-256",
    },
    material,
    256,
  );
  return Array.from(new Uint8Array(result), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
}
export class MockAuthClient implements AuthClient {
  constructor(private storage: Pick<Storage, "getItem" | "setItem">) {}
  private read(): Account[] {
    try {
      return storedAccounts.parse(
        JSON.parse(this.storage.getItem(key) || "[]"),
      );
    } catch {
      throw new Error(
        "체험 데이터를 읽지 못했어요. 브라우저 저장소 설정을 확인해 주세요.",
      );
    }
  }
  async signUp(input: Credentials & { gender: Gender }) {
    validateCredentials(input);
    const accounts = this.read();
    if (
      accounts.some(
        (a) => a.nickname.toLowerCase() === input.nickname.toLowerCase(),
      )
    )
      throw new Error("이미 사용 중인 닉네임이에요. 다른 이름을 골라 주세요.");
    const salt = Array.from(crypto.getRandomValues(new Uint8Array(16)));
    const account: Account = {
      id: crypto.randomUUID(),
      nickname: input.nickname,
      gender: input.gender,
      salt,
      passwordHash: await hash(input.password, salt),
    };
    try {
      this.storage.setItem(key, JSON.stringify([...accounts, account]));
    } catch {
      throw new Error(
        "체험 정보를 저장하지 못했어요. 이 사이트의 브라우저 저장소를 허용해 주세요.",
      );
    }
    return {
      id: account.id,
      nickname: account.nickname,
      gender: account.gender,
    };
  }
  async signIn(input: Credentials) {
    validateCredentials(input);
    const account = this.read().find(
      (a) => a.nickname.toLowerCase() === input.nickname.toLowerCase(),
    );
    if (
      !account ||
      (await hash(input.password, account.salt)) !== account.passwordHash
    )
      throw new Error("닉네임이나 비밀번호를 다시 확인해 주세요.");
    return {
      id: account.id,
      nickname: account.nickname,
      gender: account.gender,
    };
  }
  async signOut() {
    /* 체험 세션은 메모리에만 유지합니다. */
  }
}
