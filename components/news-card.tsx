import { formatDate } from "@/lib/utils/dates";
import type { NewsArticleWithSignals } from "@/types/news";

function severityClass(severity: string) {
  if (severity === "high") return "badge badge-high";
  if (severity === "medium") return "badge badge-medium";
  return "badge badge-low";
}

export function NewsCard({ article }: { article: NewsArticleWithSignals }) {
  return (
    <article className="news-card stack">
      <div className="header-row">
        <div>
          <p className="meta-text" style={{ margin: 0 }}>
            {article.publisher} · {formatDate(article.publishedAt ?? article.ingestedAt)}
          </p>
          <h3 className="section-title" style={{ marginTop: 10 }}>
            <a className="link" href={article.sourceUrl} target="_blank" rel="noreferrer">
              {article.headline}
            </a>
          </h3>
        </div>
      </div>

      <p className="section-copy">
        {article.summary ??
          "No se pudo extraer un resumen visible del medio original; la clasificación se hizo con metadata disponible."}
      </p>

      <div className="meta-row">
        <span className="tag">Tema: {article.topicKey}</span>
        <span className="tag">Extracción: {article.extractionStatus}</span>
        {article.author ? <span className="tag">Autor: {article.author}</span> : null}
      </div>

      {article.signals.length ? (
        <div className="stack">
          <div className="signal-row">
            {article.signals.map((signal) => (
              <span className={severityClass(signal.severity)} key={signal.id}>
                {signal.label}
              </span>
            ))}
          </div>
          {article.signals.map((signal) => (
            <div className="signal-card" key={`${signal.id}-details`}>
              <strong>{signal.label}</strong>
              <p className="section-copy">{signal.whyShown}</p>
              <div className="list">
                {signal.evidence.map((evidence) => (
                  <div key={evidence.id}>
                    <p className="meta-text" style={{ margin: 0 }}>
                      Regla: {evidence.ruleKey} · Confianza: {(evidence.confidence * 100).toFixed(0)}%
                    </p>
                    <p className="section-copy" style={{ marginTop: 6 }}>
                      {evidence.excerpt}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          No se activaron señales visibles para este artículo con las reglas actuales y la evidencia disponible.
        </div>
      )}
    </article>
  );
}
