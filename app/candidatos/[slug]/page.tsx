import Link from "next/link";
import { notFound } from "next/navigation";
import { CandidateAvatar } from "@/components/candidate-avatar";
import { Disclaimer } from "@/components/disclaimer";
import { DocumentCard } from "@/components/document-card";
import { NewsCard } from "@/components/news-card";
import { TopicClusterCard } from "@/components/topic-cluster-card";
import { getCandidateBySlug } from "@/lib/repositories/candidates";
import { getCandidateClaims, getDocumentSources } from "@/lib/repositories/documents";
import { getNewsByCandidate, getTopicSummaries } from "@/lib/repositories/news";
import {
  buildCandidateSummary,
  computeBackgroundStatus,
  computeCautionLevel,
  deriveCoverageHighlights
} from "@/lib/view-models/candidate-insights";

export const dynamic = "force-dynamic";

export default async function CandidateDetailPage({ params }: { params: { slug: string } }) {
  const candidate = await getCandidateBySlug(params.slug);
  if (!candidate) {
    notFound();
  }

  const articles = await getNewsByCandidate(candidate.id);
  const topics = await getTopicSummaries(candidate.id);
  const proposals = await getCandidateClaims(candidate.id, "proposal");
  const backgrounds = await getCandidateClaims(candidate.id, "background");
  const profileDocs = await getDocumentSources(candidate.id, "profile");
  const coverageHighlights = deriveCoverageHighlights(articles);
  const caution = computeCautionLevel(
    articles.length,
    articles.reduce((total, article) => total + article.signals.length, 0)
  );
  const backgroundStatus = computeBackgroundStatus({
    backgroundCount: backgrounds.length,
    allegationCount: coverageHighlights.allegationMentions.length
  });
  const summary = buildCandidateSummary({
    bio: candidate.bio,
    articles,
    topics,
    proposals,
    backgrounds
  });
  const fallbackProposalArticles = coverageHighlights.proposalMentions.slice(0, 3);
  const latestArticles = articles.slice(0, 3);

  return (
    <main className="page-shell">
      <section className="hero hero-product">
        <div className="hero-grid">
          <div className="stack">
            <Link href="/" className="link">
              Volver al dashboard
            </Link>
            <div className="candidate-hero">
              <CandidateAvatar name={candidate.fullName} photoUrl={candidate.photoUrl} size="lg" />
              <div className="stack" style={{ gap: 12 }}>
                <span className="eyebrow eyebrow-dark">{candidate.party}</span>
                <h1 className="headline" style={{ fontSize: "clamp(2rem, 3vw, 3.2rem)", margin: 0 }}>
                  {candidate.fullName}
                </h1>
              </div>
            </div>
            <p className="subhead">{summary}</p>
            <div className="tag-row">
              <span className={caution.level === "high" ? "badge badge-high" : caution.level === "medium" ? "badge badge-medium" : "badge badge-low"}>
                {caution.label}
              </span>
              <span className="tag">{articles.length} artículos reales</span>
              <span className="tag">{proposals.length} propuestas documentadas</span>
              <span className="tag">{backgrounds.length} antecedentes documentados</span>
            </div>
            <p className="meta-text">
              Fuente principal del perfil:{" "}
              <a className="link" href={candidate.profileSourceUrl} target="_blank" rel="noreferrer">
                {candidate.profileSourceName}
              </a>
            </p>
            <Disclaimer />
          </div>

          <div className="panel panel-accent">
            <div className="panel-inner stack">
              <h2 className="section-title">Radar rápido</h2>
              <div className="stats">
                <div className="stat">
                  <strong>{topics.length}</strong>
                  <span className="meta-text">temas con cobertura</span>
                </div>
                <div className="stat">
                  <strong>{coverageHighlights.allegationMentions.length}</strong>
                  <span className="meta-text">notas con denuncias o procesos</span>
                </div>
                <div className="stat">
                  <strong>{coverageHighlights.proposalMentions.length}</strong>
                  <span className="meta-text">notas que mencionan propuestas</span>
                </div>
                <div className="stat">
                  <strong>{profileDocs.length + 1}</strong>
                  <span className="meta-text">fuentes base visibles</span>
                </div>
              </div>
              <div className="source-card compact-card">
                <div className="stack">
                  <div className="compact-header">
                    <p className="eyebrow eyebrow-dark">Estado documental de antecedentes</p>
                    <span
                      className={
                        backgroundStatus.tone === "high"
                          ? "badge badge-high"
                          : backgroundStatus.tone === "medium"
                            ? "badge badge-medium"
                            : "badge badge-low"
                      }
                    >
                      {backgroundStatus.label}
                    </span>
                  </div>
                  <p className="section-copy compact-copy">{backgroundStatus.summary}</p>
                </div>
              </div>
              <DocumentCard
                document={{
                  id: 0,
                  candidateId: candidate.id,
                  category: "profile",
                  title: "Ficha base del candidato",
                  sourceName: candidate.profileSourceName,
                  sourceUrl: candidate.profileSourceUrl,
                  excerpt: candidate.bio,
                  extractedText: null,
                  publishedAt: null,
                  createdAt: candidate.createdAt
                }}
              />
              {candidate.officialWebsite ? (
                <DocumentCard
                  document={{
                    id: -1,
                    candidateId: candidate.id,
                    category: "profile",
                    title: "Sitio oficial",
                    sourceName: "Página oficial",
                    sourceUrl: candidate.officialWebsite,
                    excerpt: "Fuente primaria del partido o candidatura para contrastar propuestas y posicionamientos.",
                    extractedText: null,
                    publishedAt: null,
                    createdAt: candidate.createdAt
                  }}
                />
              ) : null}
              {profileDocs.map((document) => <DocumentCard document={document} key={document.id} />)}
            </div>
          </div>
        </div>
      </section>

      <section className="content-grid">
        <div className="stack">
          <div className="panel">
            <div className="panel-inner stack">
              <h2 className="section-title">Temas que están moviendo la conversación</h2>
              {topics.length ? (
                <div className="compact-grid">
                  {topics.map((cluster) => (
                    <TopicClusterCard cluster={cluster} key={cluster.topicKey} />
                  ))}
                </div>
              ) : (
                <div className="empty-state">
                  Todavía no hay cobertura ingerida para este candidato. Cuando el job diario corra, aquí
                  aparecerán los bloques temáticos con señales y titulares recientes.
                </div>
              )}
            </div>
          </div>

          <div className="panel">
            <div className="panel-inner stack">
              <h2 className="section-title">Noticias y señales</h2>
              {articles.length ? (
                <div className="list">
                  {articles.map((article) => (
                    <NewsCard article={article} key={article.id} />
                  ))}
                </div>
              ) : (
                <div className="empty-state">No hay artículos almacenados para este candidato todavía.</div>
              )}
            </div>
          </div>
        </div>

        <aside className="stack">
          <div className="panel">
            <div className="panel-inner stack">
              <h2 className="section-title">Propuestas y líneas programáticas</h2>
              {proposals.length ? (
                <div className="compact-grid compact-grid-single">
                  {proposals.map((proposal) => <DocumentCard claim={proposal} compact key={proposal.id} />)}
                </div>
              ) : fallbackProposalArticles.length ? (
                <div className="compact-grid compact-grid-single">
                  {fallbackProposalArticles.map((article) => (
                    <DocumentCard
                      compact
                      key={article.id}
                      document={{
                        id: article.id,
                        candidateId: candidate.id,
                        category: "proposal",
                        title: article.headline,
                        sourceName: article.publisher,
                        sourceUrl: article.sourceUrl,
                        excerpt:
                          article.summary ??
                          "La plataforma detectó una mención programática en cobertura periodística, pero aún no hay documento base cargado para validarla.",
                        extractedText: null,
                        publishedAt: article.publishedAt,
                        createdAt: article.ingestedAt
                      }}
                    />
                  ))}
                </div>
              ) : (
                <div className="empty-state">
                  No hay propuestas documentadas todavía, pero esta sección ya está preparada para mezclar
                  planes de gobierno, debates y menciones programáticas detectadas en cobertura real.
                </div>
              )}
            </div>
          </div>

          <div className="panel">
            <div className="panel-inner stack">
              <h2 className="section-title">Antecedentes, denuncias y contexto</h2>
              {backgrounds.length ? (
                <div className="compact-grid compact-grid-single">
                  {backgrounds.map((background) => <DocumentCard claim={background} compact key={background.id} />)}
                </div>
              ) : coverageHighlights.allegationMentions.length ? (
                <div className="compact-grid compact-grid-single">
                  {latestArticles
                    .filter((article) =>
                      /(denuncia|investigaci|fiscal|corrupci|lavado|acusaci)/i.test(
                        [article.headline, article.summary, article.articleText].filter(Boolean).join(" ")
                      )
                    )
                    .slice(0, 3)
                    .map((article) => (
                      <DocumentCard
                        compact
                        key={`background-${article.id}`}
                        document={{
                          id: article.id,
                          candidateId: candidate.id,
                          category: "background",
                          title: article.headline,
                          sourceName: article.publisher,
                          sourceUrl: article.sourceUrl,
                          excerpt:
                            article.summary ??
                            "La cobertura menciona un proceso o denuncia; conviene contrastarlo con estado procesal y fuentes documentales antes de inferir conclusiones.",
                          extractedText: null,
                          publishedAt: article.publishedAt,
                          createdAt: article.ingestedAt
                        }}
                      />
                    ))}
                </div>
              ) : (
                <div className="empty-state">
                  No hay antecedentes documentales cargados todavía. Si aparecen menciones sensibles en la
                  cobertura, esta sección puede mostrar primero el contexto periodístico y luego la
                  documentación verificable cuando se agregue.
                </div>
              )}
            </div>
          </div>
        </aside>
      </section>
    </main>
  );
}
