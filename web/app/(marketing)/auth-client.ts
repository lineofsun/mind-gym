import {
  createMockClientApi,
  type ClientApi,
  type Credentials,
  type SignupInput,
  type Visitor,
} from "@/lib/client-api";
import {
  ClientApiConfigurationError,
  createConfiguredClientApi,
  type MockStorage,
} from "@/lib/client-api/provider";
export { validateCredentials } from "@/lib/client-api";
export type { Credentials, Gender, Visitor } from "@/lib/client-api";
export type RecoveryInput = {
  nickname: string;
  recoveryCode: string;
  password: string;
};
export interface RecoverableApi extends ClientApi {
  recover?: (input: RecoveryInput) => Promise<void>;
}

/** T01b compatibility adapter; all auth behavior now belongs to ClientApi. */
export interface AuthClient {
  readonly api: ClientApi;
  signUp(input: SignupInput): Promise<Visitor>;
  signIn(input: Credentials): Promise<Visitor>;
  signOut(): Promise<void>;
  recover?: (input: RecoveryInput) => Promise<void>;
}
export class ApiAuthClient implements AuthClient {
  readonly api: ClientApi;
  readonly recover?: (input: RecoveryInput) => Promise<void>;
  constructor(api: RecoverableApi) {
    this.api = api;
    this.recover = api.recover?.bind(api);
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
export class MockAuthClient extends ApiAuthClient {
  constructor(storage: Pick<Storage, "getItem" | "setItem">) {
    super(createMockClientApi({ storage }));
  }
}

export interface CreateAuthClientOptions {
  mode?: string;
  storage?: () => MockStorage;
  /** The host supplies the dynamic import; only live mode invokes it. */
  loadLive: () => Promise<RecoverableApi>;
}

export async function createAuthClient(
  options: CreateAuthClientOptions,
): Promise<AuthClient> {
  const { mode, storage } = options;
  const liveApi = mode === "live" ? await options.loadLive() : undefined;
  const api = createConfiguredClientApi({
    mode,
    storage,
    createLive: () => {
      if (!liveApi) throw new ClientApiConfigurationError();
      return liveApi;
    },
  });
  return new ApiAuthClient(api);
}
