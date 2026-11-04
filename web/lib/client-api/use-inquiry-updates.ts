"use client";
import { useEffect, useRef, useState } from "react";
import type { ClientApi, InquirySummary } from "./index";

type InquiryUpdate = { revision: number; summary: InquirySummary };
type SubscribableApi = ClientApi & {
  subscribeToInquiryUpdates?: (
    callback: (summary: InquirySummary) => void,
  ) => Promise<() => void>;
};
type UpdateSnapshot = {
  api: ClientApi;
  onChanged: () => void;
  updates: readonly InquiryUpdate[];
};
const NO_UPDATES: readonly InquiryUpdate[] = [];

function release(unsubscribe: () => void) {
  try {
    unsubscribe();
  } catch {
    // A disconnected transport must not interrupt the rest of React cleanup.
  }
}

export function useInquiryUpdates(
  api: ClientApi,
  onChanged: () => void,
): readonly { revision: number; summary: InquirySummary }[] {
  const revision = useRef(0);
  const [snapshot, setSnapshot] = useState<UpdateSnapshot | null>(null);

  useEffect(() => {
    const subscribe = (api as SubscribableApi).subscribeToInquiryUpdates;
    if (api.demo || typeof subscribe !== "function") return;

    let disposed = false;
    let unsubscribe: (() => void) | undefined;
    const latest = new Map<string, InquiryUpdate>();
    async function connect() {
      try {
        const disconnect = await subscribe!.call(api, (summary) => {
          if (disposed) return;
          revision.current += 1;
          latest.set(summary.code, { revision: revision.current, summary });
          // Copy the whole map: batched events for different codes all survive.
          setSnapshot({ api, onChanged, updates: [...latest.values()] });
          onChanged();
        });
        if (disposed) release(disconnect);
        else unsubscribe = disconnect;
      } catch {
        // Live updates are optional; normal list/open requests remain available.
      }
    }
    void connect();
    return () => {
      disposed = true;
      if (unsubscribe) release(unsubscribe);
    };
  }, [api, onChanged]);

  // Never show the previous account's events while a new effect connects.
  return snapshot?.api === api && snapshot.onChanged === onChanged
    ? snapshot.updates
    : NO_UPDATES;
}
