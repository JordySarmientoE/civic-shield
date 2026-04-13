import { describe, expect, it } from "vitest";
import { computeSignalsForArticle } from "@/lib/risk/compute-signals";
import type { CandidateClaim } from "@/types/document";
import type { NewsArticle } from "@/types/news";

const baseArticle: NewsArticle = {
  id: 1,
  candidateId: 1,
  headline: "Escándalo total: candidato implicado en denuncia",
  publisher: "Medio Uno",
  sourceUrl: "https://example.com/article-1",
  googleNewsUrl: "https://news.google.com/article-1",
  query: "\"Candidato\" Perú elecciones",
  publishedAt: "2026-03-10T18:00:00.000Z",
  ingestedAt: "2026-04-01T18:00:00.000Z",
  topicKey: "corrupcion",
  summary: "La cobertura menciona una denuncia, pero no precisa el estado del caso.",
  author: null,
  articleText: "Escándalo total por denuncia. La nota omite el estado actual del caso y no explica su situación procesal.",
  extractionStatus: "success",
  extractionError: null
};

describe("computeSignalsForArticle", () => {
  it("marks sensationalist and procedural context issues", () => {
    const signals = computeSignalsForArticle({
      article: baseArticle,
      clusterArticles: [baseArticle],
      claims: []
    });

    expect(signals.some((signal) => signal.signalKind === "titular_sensacionalista")).toBe(true);
    expect(signals.some((signal) => signal.signalKind === "falta_contexto_procesal")).toBe(true);
  });

  it("marks undocumented proposal when coverage mentions one without claim backing", () => {
    const proposalArticle: NewsArticle = {
      ...baseArticle,
      id: 2,
      headline: "Candidato promete reforma económica total",
      topicKey: "economia",
      summary: "El candidato promete una reforma económica, pero la nota no cita plan de gobierno.",
      articleText: "Promete una reforma económica inmediata."
    };

    const signals = computeSignalsForArticle({
      article: proposalArticle,
      clusterArticles: [proposalArticle],
      claims: []
    });

    expect(signals.some((signal) => signal.signalKind === "propuesta_sin_respaldo_documental")).toBe(true);
  });

  it("does not mark undocumented proposal when matching claim exists", () => {
    const proposalClaim: CandidateClaim = {
      id: 1,
      candidateId: 1,
      documentSourceId: 1,
      claimType: "proposal",
      topicKey: "economia",
      title: "Reforma económica",
      summary: "Propone una reforma económica gradual.",
      sourceName: "Plan de gobierno",
      sourceUrl: "https://example.com/plan"
    };

    const proposalArticle: NewsArticle = {
      ...baseArticle,
      id: 3,
      headline: "Candidato promete reforma económica",
      topicKey: "economia",
      summary: "Promete reforma económica según entrevista.",
      articleText: "Promete una reforma económica gradual según plan."
    };

    const signals = computeSignalsForArticle({
      article: proposalArticle,
      clusterArticles: [proposalArticle],
      claims: [proposalClaim]
    });

    expect(signals.some((signal) => signal.signalKind === "propuesta_sin_respaldo_documental")).toBe(false);
  });
});
