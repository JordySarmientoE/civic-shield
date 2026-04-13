import type { Candidate } from "@/types/candidate";

export function buildCandidateQueries(candidate: Candidate) {
  const base = `"${candidate.fullName}"`;
  return [
    `${base} Perú elecciones`,
    `${base} presidente Perú`,
    `${base} ${candidate.party} Perú`,
    `${base} campaña Perú`
  ];
}
