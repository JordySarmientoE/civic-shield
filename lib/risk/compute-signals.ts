import { SIGNAL_COPY } from "@/lib/config/risk-signals";
import { differenceInDays } from "@/lib/utils/dates";
import { jaccardSimilarity } from "@/lib/ingestion/similarity";
import type { CandidateClaim } from "@/types/document";
import type { NewsArticle, RiskSignalKind } from "@/types/news";

type Evidence = {
  signalKind: RiskSignalKind;
  ruleKey: string;
  evidenceType: "headline" | "summary" | "body" | "metadata" | "cluster" | "document";
  excerpt: string;
  confidence: number;
};

type ComputedSignal = {
  signalKind: RiskSignalKind;
  label: string;
  severity: "low" | "medium" | "high";
  whyShown: string;
  evidence: Evidence[];
};

const SENSATIONALIST_TERMS = [
  "escándalo",
  "explota",
  "todos",
  "nunca",
  "prueba definitiva",
  "demoledor",
  "brutal",
  "bomba"
];

const PROCEDURAL_TERMS = ["denuncia", "acusación", "investigación", "fiscalía", "lavado", "corrupción", "juicio"];
const STATUS_TERMS = ["archivado", "sentenciado", "apelación", "investigación preliminar", "absuelto", "condena"];
const ATTRIBUTION_TERMS = ["según", "de acuerdo con", "informó", "declaró", "sostuvo", "afirmó", "reportó"];
const OPINION_TERMS = ["opinión", "editorial", "columna", "análisis", "comentario"];
const TEMPORAL_TERMS = ["hoy", "ayer", "este", "último", "pasado", "202", "enero", "febrero", "marzo", "abril"];

export function computeSignalsForArticle(input: {
  article: NewsArticle;
  clusterArticles: NewsArticle[];
  claims: CandidateClaim[];
}) {
  const { article, clusterArticles, claims } = input;
  const text = [article.headline, article.summary, article.articleText].filter(Boolean).join(" ").toLowerCase();
  const signals: ComputedSignal[] = [];

  addSignalIf(signals, "titular_sensacionalista", {
    when: SENSATIONALIST_TERMS.some((term) => article.headline.toLowerCase().includes(term)),
    evidence: [
      {
        signalKind: "titular_sensacionalista",
        ruleKey: "headline-sensationalism",
        evidenceType: "headline",
        excerpt: article.headline,
        confidence: 0.74
      }
    ]
  });

  addSignalIf(signals, "falta_contexto_procesal", {
    when:
      PROCEDURAL_TERMS.some((term) => text.includes(term)) &&
      !STATUS_TERMS.some((term) => text.includes(term)),
    evidence: [
      {
        signalKind: "falta_contexto_procesal",
        ruleKey: "procedural-context-missing",
        evidenceType: "body",
        excerpt: article.summary ?? article.headline,
        confidence: 0.7
      }
    ]
  });

  addSignalIf(signals, "falta_contexto_temporal", {
    when:
      (PROCEDURAL_TERMS.some((term) => text.includes(term)) || text.includes("propuesta")) &&
      !TEMPORAL_TERMS.some((term) => text.includes(term)),
    evidence: [
      {
        signalKind: "falta_contexto_temporal",
        ruleKey: "temporal-context-missing",
        evidenceType: "body",
        excerpt: article.summary ?? article.headline,
        confidence: 0.66
      }
    ]
  });

  addSignalIf(signals, "afirmacion_sin_atribucion_clara", {
    when:
      /(hará|promete|asegura|será|recibió|implica|vincula)/i.test(text) &&
      !ATTRIBUTION_TERMS.some((term) => text.includes(term)),
    evidence: [
      {
        signalKind: "afirmacion_sin_atribucion_clara",
        ruleKey: "attribution-missing",
        evidenceType: "summary",
        excerpt: article.summary ?? article.headline,
        confidence: 0.64
      }
    ]
  });

  addSignalIf(signals, "mezcla_opinion_hecho", {
    when:
      OPINION_TERMS.some((term) => text.includes(term)) ||
      /(vergonzoso|inadmisible|absurdo|alarmante)/i.test(text),
    evidence: [
      {
        signalKind: "mezcla_opinion_hecho",
        ruleKey: "opinion-framing",
        evidenceType: "body",
        excerpt: article.summary ?? article.headline,
        confidence: 0.61
      }
    ]
  });

  const referenceDate = article.publishedAt ? new Date(article.publishedAt) : new Date(article.ingestedAt);
  addSignalIf(signals, "recirculacion_antigua", {
    when: article.publishedAt ? differenceInDays(new Date(article.ingestedAt), referenceDate) >= 21 : false,
    evidence: [
      {
        signalKind: "recirculacion_antigua",
        ruleKey: "stale-recirculation",
        evidenceType: "metadata",
        excerpt: `Publicado: ${article.publishedAt ?? "sin fecha visible"} | Ingestado: ${article.ingestedAt}`,
        confidence: 0.71
      }
    ]
  });

  const distinctPublishers = new Set(clusterArticles.map((item) => item.publisher));
  addSignalIf(signals, "cobertura_unilateral", {
    when: clusterArticles.length >= 3 && distinctPublishers.size <= 2,
    evidence: [
      {
        signalKind: "cobertura_unilateral",
        ruleKey: "low-publisher-diversity",
        evidenceType: "cluster",
        excerpt: `${clusterArticles.length} notas en el tema desde ${distinctPublishers.size} medios.`,
        confidence: 0.69
      }
    ]
  });

  const allegationClusterCount = clusterArticles.filter((item) =>
    PROCEDURAL_TERMS.some((term) => [item.headline, item.summary, item.articleText].filter(Boolean).join(" ").toLowerCase().includes(term))
  ).length;
  const balancedSourceCount = clusterArticles.filter((item) =>
    ATTRIBUTION_TERMS.some((term) => [item.summary, item.articleText].filter(Boolean).join(" ").toLowerCase().includes(term))
  ).length;
  addSignalIf(signals, "desbalance_de_fuentes", {
    when: allegationClusterCount >= 2 && balancedSourceCount <= 1,
    evidence: [
      {
        signalKind: "desbalance_de_fuentes",
        ruleKey: "allegation-without-balance",
        evidenceType: "cluster",
        excerpt: `${allegationClusterCount} notas del tema usan narrativa sensible y ${balancedSourceCount} muestran atribución/descargo visible.`,
        confidence: 0.76
      }
    ]
  });

  const headlineSimilarities = clusterArticles
    .filter((item) => item.id !== article.id)
    .map((item) => jaccardSimilarity(article.headline, item.headline));
  const verySimilarHeadlines = headlineSimilarities.filter((score) => score >= 0.72).length;
  addSignalIf(signals, "amplificacion_subita", {
    when: clusterArticles.length >= 4 && verySimilarHeadlines >= 2,
    evidence: [
      {
        signalKind: "amplificacion_subita",
        ruleKey: "similar-headlines-burst",
        evidenceType: "cluster",
        excerpt: `${verySimilarHeadlines + 1} titulares muy parecidos dentro del mismo tema.`,
        confidence: 0.73
      }
    ]
  });

  const headlineVariance = new Set(clusterArticles.map((item) => item.headline.split(" ").slice(0, 4).join(" ").toLowerCase())).size;
  addSignalIf(signals, "variacion_extrema_de_framing", {
    when: clusterArticles.length >= 4 && headlineVariance === clusterArticles.length,
    evidence: [
      {
        signalKind: "variacion_extrema_de_framing",
        ruleKey: "headline-framing-divergence",
        evidenceType: "cluster",
        excerpt: `El tema aparece con ${headlineVariance} arranques de titular distintos en ${clusterArticles.length} notas.`,
        confidence: 0.58
      }
    ]
  });

  if (/propuest|promete|plantea|ofrece|plan de gobierno/i.test(text)) {
    const matchingClaim = claims.find((claim) =>
      [claim.title, claim.summary, claim.topicKey].join(" ").toLowerCase().includes(article.topicKey.toLowerCase())
    );

    addSignalIf(signals, "propuesta_sin_respaldo_documental", {
      when: !matchingClaim,
      evidence: [
        {
          signalKind: "propuesta_sin_respaldo_documental",
          ruleKey: "proposal-doc-mismatch",
          evidenceType: "document",
          excerpt: "No se encontró un claim documental equivalente para la propuesta detectada en la cobertura.",
          confidence: 0.62
        }
      ]
    });
  }

  addSignalIf(signals, "antecedente_sin_estado_verificable", {
    when:
      PROCEDURAL_TERMS.some((term) => text.includes(term)) &&
      !claims.some((claim) => claim.claimType === "background"),
    evidence: [
      {
        signalKind: "antecedente_sin_estado_verificable",
        ruleKey: "background-doc-gap",
        evidenceType: "document",
        excerpt: "No se encontró antecedente documental cargado con estado verificable para esta mención.",
        confidence: 0.67
      }
    ]
  });

  addSignalIf(signals, "claim_no_verificado", {
    when:
      /(según versiones|trascendió|presunto|habría|sería)/i.test(text) &&
      !claims.length,
    evidence: [
      {
        signalKind: "claim_no_verificado",
        ruleKey: "claim-without-documentation",
        evidenceType: "document",
        excerpt: "La afirmación aparece en cobertura real, pero no tiene respaldo documental cargado en el sistema.",
        confidence: 0.65
      }
    ]
  });

  return signals;
}

function addSignalIf(
  target: ComputedSignal[],
  signalKind: RiskSignalKind,
  input: { when: boolean; evidence: Evidence[] }
) {
  if (!input.when) {
    return;
  }

  const copy = SIGNAL_COPY[signalKind];
  target.push({
    signalKind,
    label: copy.label,
    severity: copy.severity,
    whyShown: copy.description,
    evidence: input.evidence
  });
}
