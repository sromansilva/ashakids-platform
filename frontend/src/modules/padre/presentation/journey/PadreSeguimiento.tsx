import type { View } from "@/shared/domain/types/navigation";
import { MiCaminoAsha } from "./camino/MiCaminoAsha";

export function PadreSeguimiento({ go }: { go: (v: View) => void }) {
  return <MiCaminoAsha go={go} />;
}
