import { formatDate } from "@/lib/utils/dates";
import type { CandidateClaim, DocumentSource } from "@/types/document";

export function DocumentCard({
  document,
  claim,
  compact = false
}: {
  document?: DocumentSource;
  claim?: CandidateClaim;
  compact?: boolean;
}) {
  const title = document?.title ?? claim?.title ?? "Documento";
  const url = document?.sourceUrl ?? claim?.sourceUrl ?? "#";
  const sourceName = document?.sourceName ?? claim?.sourceName ?? "Fuente";
  const copy = document?.excerpt ?? claim?.summary ?? "Sin extracto disponible.";

  return (
    <div className={`source-card ${compact ? "compact-card" : ""}`}>
      <div className="stack">
        <div className="meta-row">
          {claim ? <span className="tag">{claim.claimType === "proposal" ? "Propuesta" : "Antecedente"}</span> : null}
          {document?.publishedAt ? <span className="tag">{formatDate(document.publishedAt)}</span> : null}
        </div>
        <div>
          <h3 className="section-title">{title}</h3>
          <p className="meta-text">
            {sourceName} ·{" "}
            <a className="link" href={url} target="_blank" rel="noreferrer">
              abrir fuente
            </a>
          </p>
        </div>
        <p className={`section-copy ${compact ? "compact-copy" : ""}`}>{copy}</p>
      </div>
    </div>
  );
}
