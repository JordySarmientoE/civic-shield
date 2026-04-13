export type RiskSignalKind =
  | "titular_sensacionalista"
  | "falta_contexto_temporal"
  | "falta_contexto_procesal"
  | "afirmacion_sin_atribucion_clara"
  | "mezcla_opinion_hecho"
  | "recirculacion_antigua"
  | "cobertura_unilateral"
  | "desbalance_de_fuentes"
  | "variacion_extrema_de_framing"
  | "amplificacion_subita"
  | "propuesta_sin_respaldo_documental"
  | "antecedente_sin_estado_verificable"
  | "claim_no_verificado";

export type RiskSeverity = "low" | "medium" | "high";

export type NewsArticle = {
  id: number;
  candidateId: number;
  headline: string;
  publisher: string;
  sourceUrl: string;
  googleNewsUrl: string;
  query: string;
  publishedAt: string | null;
  ingestedAt: string;
  topicKey: string;
  summary: string | null;
  author: string | null;
  articleText: string | null;
  extractionStatus: "partial" | "success" | "failed";
  extractionError: string | null;
};

export type SignalEvidence = {
  id: number;
  articleId: number;
  signalKind: RiskSignalKind;
  ruleKey: string;
  evidenceType: "headline" | "summary" | "body" | "metadata" | "cluster" | "document";
  excerpt: string;
  confidence: number;
  createdAt: string;
};

export type RiskSignal = {
  id: number;
  articleId: number;
  signalKind: RiskSignalKind;
  label: string;
  severity: RiskSeverity;
  whyShown: string;
  createdAt: string;
  evidence: SignalEvidence[];
};

export type NewsArticleWithSignals = NewsArticle & {
  signals: RiskSignal[];
};

export type TopicClusterSummary = {
  topicKey: string;
  articleCount: number;
  publisherCount: number;
  signalCount: number;
  latestHeadline: string | null;
  strongestSignalLabel: string | null;
};
