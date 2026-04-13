import { NextResponse } from "next/server";
import { recomputeAllSignals } from "@/lib/ingestion/run-ingestion";

export async function POST() {
  try {
    const signalCount = recomputeAllSignals();
    return NextResponse.json({ ok: true, signalCount });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Unknown reprocess error" },
      { status: 500 }
    );
  }
}
