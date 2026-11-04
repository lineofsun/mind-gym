import { routines } from "./routines.generated.ts";
import type { Routine } from "./schemas.ts";

export const allRoutines: Routine[] = routines;
const catalog = new Map(allRoutines.map((routine) => [routine.id, routine]));
export const getRoutine = (id: string): Routine | undefined => catalog.get(id);
export const loadRoutine = getRoutine;
