import type { AnyMechanicsLab } from "../../studio/types";
import { eulerAnglesGimbalDemo } from "./euler-angles-gimbal";
import { keplerFormalismsLab } from "./kepler-formalisms";
import { liouvillePhaseFlowLab } from "./liouville-phase-flow";
import { planetaryReferenceFramesDemo } from "./planetary-reference-frames";
import { virtualVsSmallDisplacementDemo } from "./virtual-vs-small-displacement";
import { virtualWorkRheonomicLab } from "./virtual-work-rheonomic";

export const CLASSICAL_MECHANICS_LABS: ReadonlyArray<AnyMechanicsLab> = [
  planetaryReferenceFramesDemo,
  virtualVsSmallDisplacementDemo,
  eulerAnglesGimbalDemo,
  keplerFormalismsLab,
  virtualWorkRheonomicLab,
  liouvillePhaseFlowLab,
];
