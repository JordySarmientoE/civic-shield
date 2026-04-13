export type Candidate = {
  id: number;
  slug: string;
  fullName: string;
  party: string;
  photoUrl: string | null;
  profileSourceName: string;
  profileSourceUrl: string;
  officialWebsite: string | null;
  bio: string | null;
  createdAt: string;
};

export type CandidateWithStats = Candidate & {
  articleCount: number;
  signalCount: number;
  latestPublication: string | null;
  topTopics: string[];
  documentedProposalCount: number;
  documentedBackgroundCount: number;
  cautionLevel: "low" | "medium" | "high";
  cautionLabel: string;
};
