import Link from "next/link";
import { CandidateAvatar } from "@/components/candidate-avatar";
import { TOPIC_LABELS } from "@/lib/config/topics";
import { computeBackgroundStatus } from "@/lib/view-models/candidate-insights";
import { formatDate } from "@/lib/utils/dates";
import type { CandidateWithStats } from "@/types/candidate";

export function CandidateCard({ candidate }: { candidate: CandidateWithStats }) {
  const cautionClass =
    candidate.cautionLevel === "high"
      ? "badge badge-high"
      : candidate.cautionLevel === "medium"
        ? "badge badge-medium"
        : "badge badge-low";
  const backgroundStatus = computeBackgroundStatus({
    backgroundCount: candidate.documentedBackgroundCount,
    allegationCount: candidate.documentedBackgroundCount > 0 ? 0 : candidate.signalCount > 0 ? 1 : 0
  });
  const backgroundBadgeClass =
    backgroundStatus.tone === "high"
      ? "badge badge-high"
      : backgroundStatus.tone === "medium"
        ? "badge badge-medium"
        : "badge badge-low";

  return (
    <Link href={`/candidatos/${candidate.slug}`} className="candidate-card candidate-feed-card">
      <div className="stack">
        <div className="header-row">
          <div className="candidate-identity">
            <CandidateAvatar name={candidate.fullName} photoUrl={candidate.photoUrl} size="sm" />
            <div>
              <div className="eyebrow eyebrow-dark">{candidate.party}</div>
              <h3 className="section-title" style={{ marginTop: 14 }}>
                {candidate.fullName}
              </h3>
            </div>
          </div>
          <span className={cautionClass}>{candidate.cautionLabel}</span>
        </div>

        <p className="section-copy">{candidate.bio ?? "Perfil pendiente de fuentes documentales adicionales."}</p>

        <div className="meta-row">
          <span className={backgroundBadgeClass}>{backgroundStatus.label}</span>
        </div>

        <div className="stats">
          <div className="stat">
            <strong>{candidate.articleCount}</strong>
            <span className="meta-text">artículos reales</span>
          </div>
          <div className="stat">
            <strong>{candidate.signalCount}</strong>
            <span className="meta-text">señales activas</span>
          </div>
        </div>

        <div className="stats">
          <div className="stat">
            <strong>{candidate.documentedProposalCount}</strong>
            <span className="meta-text">propuestas documentadas</span>
          </div>
          <div className="stat">
            <strong>{candidate.documentedBackgroundCount}</strong>
            <span className="meta-text">antecedentes documentados</span>
          </div>
        </div>

        <div className="tag-row">
          {candidate.topTopics.length ? (
            candidate.topTopics.map((topic) => (
              <span className="tag" key={topic}>
                {TOPIC_LABELS[topic] ?? topic}
              </span>
            ))
          ) : (
            <span className="tag">Sin temas detectados aún</span>
          )}
        </div>

        <p className="meta-text">Última cobertura detectada: {formatDate(candidate.latestPublication)}</p>
      </div>
    </Link>
  );
}
