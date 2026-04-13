import { TOPIC_LABELS } from "@/lib/config/topics";
import type { CandidateClaim } from "@/types/document";
import type { NewsArticleWithSignals, TopicClusterSummary } from "@/types/news";

export function computeCautionLevel(articleCount: number, signalCount: number) {
  const density = articleCount ? signalCount / articleCount : 0;

  if (density >= 1.1) {
    return { level: "high" as const, label: "Cautela alta" };
  }

  if (density >= 0.45) {
    return { level: "medium" as const, label: "Cautela media" };
  }

  return { level: "low" as const, label: "Cautela baja" };
}

export function buildCandidateSummary(input: {
  bio: string | null;
  articles: NewsArticleWithSignals[];
  topics: TopicClusterSummary[];
  proposals: CandidateClaim[];
  backgrounds: CandidateClaim[];
}) {
  const { bio, articles, topics, proposals, backgrounds } = input;
  const topTopic = topics[0] ? TOPIC_LABELS[topics[0].topicKey] ?? topics[0].topicKey : null;
  const recentPublisher = articles[0]?.publisher ?? null;

  if (bio && topTopic) {
    return `${bio} En la cobertura reciente, el tema más visible es ${topTopic.toLowerCase()}.`;
  }

  if (bio) {
    return bio;
  }

  const summaryParts = [];
  if (topTopic) {
    summaryParts.push(`La cobertura reciente se concentra en ${topTopic.toLowerCase()}`);
  }
  if (recentPublisher) {
    summaryParts.push(`con actividad reciente detectada en ${recentPublisher}`);
  }
  if (proposals.length) {
    summaryParts.push(`y ${proposals.length} propuesta${proposals.length === 1 ? "" : "s"} documentada${proposals.length === 1 ? "" : "s"}`);
  }
  if (backgrounds.length) {
    summaryParts.push(`además de ${backgrounds.length} antecedente${backgrounds.length === 1 ? "" : "s"} trazable${backgrounds.length === 1 ? "" : "s"}`);
  }

  return summaryParts.length
    ? `${summaryParts.join(" ")}.`
    : "Todavía no hay suficiente cobertura o documentación cargada para resumir a este candidato.";
}

export function deriveCoverageHighlights(articles: NewsArticleWithSignals[]) {
  const proposalMentions = articles.filter((article) =>
    /(propone|promete|plantea|plan de gobierno|ofrece)/i.test(
      [article.headline, article.summary, article.articleText].filter(Boolean).join(" ")
    )
  );

  const allegationMentions = articles.filter((article) =>
    /(denuncia|investigaci|fiscal|corrupci|lavado|acusaci)/i.test(
      [article.headline, article.summary, article.articleText].filter(Boolean).join(" ")
    )
  );

  return {
    proposalMentions,
    allegationMentions
  };
}

export function computeBackgroundStatus(input: {
  backgroundCount: number;
  allegationCount: number;
}) {
  const { backgroundCount, allegationCount } = input;

  if (backgroundCount >= 2) {
    return {
      tone: "high" as const,
      label: "Antecedentes documentados",
      summary:
        "Existen varios registros trazables cargados. Conviene leer estado, fecha y fuente antes de sacar conclusiones."
    };
  }

  if (backgroundCount === 1) {
    return {
      tone: "medium" as const,
      label: "Hallazgo documentado",
      summary:
        "Existe al menos un antecedente o controversia con soporte documental visible dentro de la ficha."
    };
  }

  if (allegationCount > 0) {
    return {
      tone: "medium" as const,
      label: "Menciones sin confirmar",
      summary:
        "La cobertura menciona denuncias, procesos o controversias, pero todavía no hay documentación base suficiente cargada para calificarlas como antecedentes verificados."
    };
  }

  return {
    tone: "low" as const,
    label: "Sin hallazgos documentados",
    summary:
      "Al corte actual no se cargaron antecedentes verificables en la ficha. Eso no equivale a una absolución, solo a ausencia de hallazgos documentales visibles en la plataforma."
  };
}
