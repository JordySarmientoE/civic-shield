import { describe, expect, it } from "vitest";
import { classifyTopic } from "@/lib/ingestion/classify-topic";

describe("classifyTopic", () => {
  it("detects corruption-related coverage", () => {
    expect(classifyTopic(["Fiscalía abre investigación por denuncia de corrupción"])).toBe("corrupcion");
  });

  it("falls back to general when no keywords match", () => {
    expect(classifyTopic(["Cobertura amplia de actividades públicas"])).toBe("general");
  });
});
