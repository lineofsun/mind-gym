"use client";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/kit";

export function usePanelQuery<T>(load: () => Promise<T>) {
  const [version, setVersion] = useState(0);
  const [state, setState] = useState<{
    owner?: typeof load;
    data?: T;
    error: string;
    loading: boolean;
  }>({ error: "", loading: true });
  useEffect(() => {
    let active = true;
    load()
      .then((data) => {
        if (active) setState({ owner: load, data, error: "", loading: false });
      })
      .catch((error) => {
        if (active)
          setState({
            owner: load,
            error:
              error instanceof Error ? error.message : "불러오지 못했어요.",
            loading: false,
          });
      });
    return () => {
      active = false;
    };
  }, [load, version]);
  function reload() {
    setState((previous) => ({ ...previous, error: "", loading: true }));
    setVersion((v) => v + 1);
  }
  const current = state.owner === load;
  return {
    data: current ? state.data : undefined,
    error: current ? state.error : "",
    loading: !current || state.loading,
    reload,
  };
}

export function usePanelTask() {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function run(action: () => Promise<void>) {
    if (busy) return false;
    setBusy(true);
    setError("");
    try {
      await action();
      return true;
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "저장하지 못했어요. 다시 시도해 주세요.",
      );
      return false;
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, run };
}
export function PanelFeedback({
  error,
  loading,
  retry,
}: {
  error?: string;
  loading?: boolean;
  retry?: () => void;
}) {
  return (
    <>
      {loading && (
        <p role="status" className="text-sm text-[var(--mg-muted)]">
          기록을 불러오고 있어요…
        </p>
      )}
      {error && (
        <div
          role="alert"
          className="grid gap-2 rounded-xl border border-red-300/40 bg-red-300/10 p-3 text-sm text-red-200"
        >
          <p>{error}</p>
          {retry && (
            <Button variant="secondary" onClick={retry}>
              다시 불러오기
            </Button>
          )}
        </div>
      )}
    </>
  );
}
export function SummaryStat({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="min-w-0 rounded-xl bg-white/5 p-3">
      <p className="text-xs text-[var(--mg-muted)]">{label}</p>
      <strong className="mt-1 block text-xl font-semibold tabular-nums">
        {value}
      </strong>
    </div>
  );
}
export function numberValue(data: FormData, name: string) {
  return Number(data.get(name));
}
export const fieldClass = "mg-input w-full min-h-11";
export const sectionClass =
  "grid gap-4 rounded-2xl border border-white/15 bg-white/5 p-4";
