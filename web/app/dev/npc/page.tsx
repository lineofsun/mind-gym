"use client";
import { useEffect, useRef, useState } from "react";
import { WorldCanvas } from "@/components/world/world-canvas";
import { NpcServicesProvider } from "@/components/npc/npc-context";
import { createMockClientApi } from "@/lib/client-api";
import "@/components/npc/npc.css";

export default function NpcPreview() {
  const offset = useRef(0);
  const [clock] = useState(() => () => Date.now() + offset.current);
  const [api] = useState(() => {
    const data = new Map<string, string>();
    return createMockClientApi({
      storage: {
        getItem: (k) => data.get(k) ?? null,
        setItem: (k, v) => {
          data.set(k, v);
        },
      },
      latencyMs: 0,
      now: () => new Date(clock()),
    });
  });
  const [ready, setReady] = useState(false),
    [error, setError] = useState("");
  const signup = useRef<Promise<unknown> | null>(null);
  useEffect(() => {
    let live = true;
    signup.current ??= api.auth.signup({
      nickname: "NPC검증",
      password: "npc-preview-only",
      gender: "female",
      ageConfirmed: true,
    });
    void signup.current
      .then(() => {
        if (live) {
          setError("");
          setReady(true);
        }
      })
      .catch((e) => {
        if (live) setError(String(e));
      });
    return () => {
      live = false;
    };
  }, [api]);
  useEffect(() => {
    const host = window as unknown as Record<string, unknown>;
    host.__NPC_PREVIEW__ = {
      api,
      setClock: (iso: string) => {
        offset.current = Date.parse(iso) - Date.now();
      },
    };
    return () => {
      delete host.__NPC_PREVIEW__;
    };
  }, [api]);
  return (
    <main style={{ height: "100dvh", background: "#101b2a" }}>
      <h1 className="npc-sr-only">MIND GYM NPC 베타 검증</h1>
      <NpcServicesProvider api={api} clock={clock}>
        <WorldCanvas initialView="third" showControls />
      </NpcServicesProvider>
      <div
        className="npc-preview-status"
        style={{
          position: "absolute",
          left: 20,
          top: 14,
          zIndex: 40,
          padding: "7px 12px",
          borderRadius: 8,
          background: "#142338",
          color: "white",
          fontSize: 12,
        }}
        data-testid="npc-preview-ready"
      >
        {error || (ready ? "NPC 베타 · 독립 검증 계정" : "검증 계정 준비 중")}
      </div>
    </main>
  );
}
