import { recomputeAllSignals } from "@/lib/ingestion/run-ingestion";

try {
  const signalCount = recomputeAllSignals();
  console.log(`Signals recomputed: ${signalCount}`);
} catch (error) {
  console.error("Signal reprocessing failed", error);
  process.exitCode = 1;
}
