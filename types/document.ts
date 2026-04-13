export type DocumentCategory = "proposal" | "background" | "profile";

export type DocumentSource = {
  id: number;
  candidateId: number;
  category: DocumentCategory;
  title: string;
  sourceName: string;
  sourceUrl: string;
  excerpt: string | null;
  extractedText: string | null;
  publishedAt: string | null;
  createdAt: string;
};

export type CandidateClaim = {
  id: number;
  candidateId: number;
  documentSourceId: number;
  claimType: "proposal" | "background";
  topicKey: string;
  title: string;
  summary: string;
  sourceName: string;
  sourceUrl: string;
};
