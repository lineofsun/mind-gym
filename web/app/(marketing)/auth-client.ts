import {
  createMockClientApi,
  type ClientApi,
  type Credentials,
  type SignupInput,
  type Visitor,
} from "@/lib/client-api";
export { validateCredentials } from "@/lib/client-api";
export type { Credentials, Gender, Visitor } from "@/lib/client-api";

/** T01b compatibility adapter; all auth behavior now belongs to ClientApi. */
export interface AuthClient {
  readonly api: ClientApi;
  signUp(input: SignupInput): Promise<Visitor>;
  signIn(input: Credentials): Promise<Visitor>;
  signOut(): Promise<void>;
}
export class MockAuthClient implements AuthClient {
  readonly api: ClientApi;
  constructor(storage: Pick<Storage, "getItem" | "setItem">) {
    this.api = createMockClientApi({ storage });
  }
  signUp(input: SignupInput) {
    return this.api.auth.signup(input);
  }
  signIn(input: Credentials) {
    return this.api.auth.login(input);
  }
  signOut() {
    return this.api.auth.logout();
  }
}
