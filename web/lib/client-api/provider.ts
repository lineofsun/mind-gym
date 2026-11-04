import {
  createMockClientApi,
  type ClientApi,
  type MockClientApi,
} from "./index";

export type MockStorage = Pick<Storage, "getItem" | "setItem">;

export interface ConfiguredClientApiOptions<
  TLive extends ClientApi = ClientApi,
> {
  /** The host reads NEXT_PUBLIC_API_MODE; this module never reads environment values. */
  mode?: string;
  createLive: () => TLive;
  /** Evaluated only when mock mode is selected. */
  storage?: () => MockStorage;
}

export class ClientApiConfigurationError extends Error {
  readonly code = "INVALID_API_MODE";

  constructor() {
    super("API 연결 설정을 확인해 주세요. 지원하지 않는 실행 모드예요.");
    this.name = "ClientApiConfigurationError";
  }
}

export function createConfiguredClientApi<TLive extends ClientApi>(
  options: ConfiguredClientApiOptions<TLive> & { mode: "live" },
): TLive;
export function createConfiguredClientApi<TLive extends ClientApi>(
  options: ConfiguredClientApiOptions<TLive> & { mode?: "mock" | "" },
): MockClientApi;
export function createConfiguredClientApi<TLive extends ClientApi>(
  options: ConfiguredClientApiOptions<TLive>,
): TLive | MockClientApi;
export function createConfiguredClientApi<TLive extends ClientApi>(
  options: ConfiguredClientApiOptions<TLive>,
): TLive | MockClientApi {
  if (options.mode === "live") return options.createLive();
  if (
    options.mode === undefined ||
    options.mode === "" ||
    options.mode === "mock"
  ) {
    return createMockClientApi({ storage: options.storage?.() });
  }
  // Configuration mistakes must never redirect real records into a local demo.
  throw new ClientApiConfigurationError();
}
