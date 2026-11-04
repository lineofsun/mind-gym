import { SIM_SPEC_JSON } from "@/lib/sim/spec-registry.generated";
import { parseSimSpec } from "@/lib/sim/schema";
import type { RenderSpec } from "@/components/sim/catalog";
import { RigInspector } from "./rig-inspector";

/** Development-only geometry inspection, independent of the experience engine. */
export default function Page() {
  const specs: RenderSpec[] = Object.values(SIM_SPEC_JSON).map((value) => {
    const { id, rig, avatar, muscleHighlight, mistakes, camera } =
      parseSimSpec(value);
    return { id, rig, avatar, muscleHighlight, mistakes, camera };
  });
  return <RigInspector specs={specs} />;
}
