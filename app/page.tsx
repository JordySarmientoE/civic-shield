import { CandidateCard } from "@/components/candidate-card";
import { Disclaimer } from "@/components/disclaimer";
import { isDatabaseConfigured } from "@/lib/db/client";
import { getCandidates } from "@/lib/repositories/candidates";
import { getDashboardStats } from "@/lib/repositories/news";
import { formatDate } from "@/lib/utils/dates";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const candidates = await getCandidates();
  const stats = await getDashboardStats();
  const configured = isDatabaseConfigured();
  const topCaution = candidates.filter((candidate) => candidate.cautionLevel === "high").length;
  const recentlyActive = candidates
    .filter((candidate) => candidate.articleCount > 0)
    .sort((left, right) => right.articleCount - left.articleCount)
    .slice(0, 5);

  return (
    <main className="page-shell">
      <section className="hero hero-product">
        <div className="hero-grid">
          <div className="stack">
            <span className="eyebrow eyebrow-dark">CivicShield</span>
            <h1 className="headline">Radar electoral vivo, no boletín estático.</h1>
            <p className="subhead">
              Explora de una sola vez a todos los candidatos presidenciales 2026. CivicShield mezcla cobertura
              real, estado documental y señales de cautela para que el panorama se sienta más como una sala de
              control que como una pila eterna de titulares.
            </p>
            <Disclaimer />
            {!configured ? (
              <div className="notice">
                Configura `DATABASE_URL`, ejecuta `npm run seed:official-candidates` y luego `npm run ingest`
                para poblar la plataforma con toda la parrilla oficial de candidatos.
              </div>
            ) : null}
            {recentlyActive.length ? (
              <div className="signal-strip">
                {recentlyActive.map((candidate) => (
                  <span className="signal-pill" key={candidate.id}>
                    {candidate.fullName} · {candidate.articleCount} notas
                  </span>
                ))}
              </div>
            ) : null}
          </div>

          <div className="panel panel-accent">
            <div className="panel-inner stack">
              <h2 className="section-title">Control room</h2>
              <div className="stats">
                <div className="stat">
                  <strong>{stats.candidateCount}</strong>
                  <span className="meta-text">candidatos cargados</span>
                </div>
                <div className="stat">
                  <strong>{stats.articleCount}</strong>
                  <span className="meta-text">artículos reales</span>
                </div>
                <div className="stat">
                  <strong>{stats.signalCount}</strong>
                  <span className="meta-text">señales activas</span>
                </div>
                <div className="stat">
                  <strong>{formatDate(stats.lastUpdated)}</strong>
                  <span className="meta-text">última ingesta</span>
                </div>
                <div className="stat">
                  <strong>{topCaution}</strong>
                  <span className="meta-text">candidatos con cautela alta</span>
                </div>
              </div>
              <p className="section-copy">
                La carga inicial recomendada es la lista oficial de RPP/JNE con cobertura diaria desde Google
                News y documentos trazables por candidato.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="content-grid content-grid-single">
        <div className="panel">
          <div className="panel-inner stack">
            <div className="header-row">
              <div>
                <h2 className="section-title">Feed de candidatos</h2>
              </div>
            </div>

            {candidates.length ? (
              <div className="candidate-grid">
                {candidates.map((candidate) => (
                  <CandidateCard candidate={candidate} key={candidate.id} />
                ))}
              </div>
            ) : (
              <div className="empty-state">
                No hay candidatos cargados todavía. Agrega candidatos con fuentes reales y luego corre la
                ingesta.
              </div>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
