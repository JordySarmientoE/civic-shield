export const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS candidates (
    id BIGSERIAL PRIMARY KEY,
    slug TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    party TEXT NOT NULL,
    photo_url TEXT,
    profile_source_name TEXT NOT NULL,
    profile_source_url TEXT NOT NULL,
    official_website TEXT,
    bio TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `ALTER TABLE candidates ADD COLUMN IF NOT EXISTS photo_url TEXT`,
  `CREATE TABLE IF NOT EXISTS news_articles (
    id BIGSERIAL PRIMARY KEY,
    candidate_id BIGINT NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
    headline TEXT NOT NULL,
    publisher TEXT NOT NULL,
    source_url TEXT NOT NULL UNIQUE,
    google_news_url TEXT NOT NULL,
    query TEXT NOT NULL,
    published_at TIMESTAMPTZ,
    ingested_at TIMESTAMPTZ NOT NULL,
    topic_key TEXT NOT NULL,
    summary TEXT,
    author TEXT,
    article_text TEXT,
    extraction_status TEXT NOT NULL,
    extraction_error TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS risk_signals (
    id BIGSERIAL PRIMARY KEY,
    article_id BIGINT NOT NULL REFERENCES news_articles(id) ON DELETE CASCADE,
    signal_kind TEXT NOT NULL,
    label TEXT NOT NULL,
    severity TEXT NOT NULL,
    why_shown TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS signal_evidence (
    id BIGSERIAL PRIMARY KEY,
    article_id BIGINT NOT NULL REFERENCES news_articles(id) ON DELETE CASCADE,
    signal_kind TEXT NOT NULL,
    rule_key TEXT NOT NULL,
    evidence_type TEXT NOT NULL,
    excerpt TEXT NOT NULL,
    confidence DOUBLE PRECISION NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS article_fetches (
    id BIGSERIAL PRIMARY KEY,
    article_id BIGINT NOT NULL REFERENCES news_articles(id) ON DELETE CASCADE,
    fetched_at TIMESTAMPTZ NOT NULL,
    status TEXT NOT NULL,
    raw_html TEXT,
    extracted_summary TEXT,
    extracted_author TEXT,
    extracted_published_at TIMESTAMPTZ,
    extraction_error TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS document_sources (
    id BIGSERIAL PRIMARY KEY,
    candidate_id BIGINT NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
    category TEXT NOT NULL,
    title TEXT NOT NULL,
    source_name TEXT NOT NULL,
    source_url TEXT NOT NULL UNIQUE,
    excerpt TEXT,
    extracted_text TEXT,
    published_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS candidate_claims (
    id BIGSERIAL PRIMARY KEY,
    candidate_id BIGINT NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
    document_source_id BIGINT NOT NULL REFERENCES document_sources(id) ON DELETE CASCADE,
    claim_type TEXT NOT NULL,
    topic_key TEXT NOT NULL,
    title TEXT NOT NULL,
    summary TEXT NOT NULL,
    source_name TEXT NOT NULL,
    source_url TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS ingestion_runs (
    id BIGSERIAL PRIMARY KEY,
    started_at TIMESTAMPTZ NOT NULL,
    finished_at TIMESTAMPTZ,
    status TEXT NOT NULL,
    articles_fetched INTEGER NOT NULL DEFAULT 0,
    articles_inserted INTEGER NOT NULL DEFAULT 0,
    articles_updated INTEGER NOT NULL DEFAULT 0,
    signal_count INTEGER NOT NULL DEFAULT 0,
    error_count INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE INDEX IF NOT EXISTS idx_news_candidate_published ON news_articles(candidate_id, published_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_signals_article ON risk_signals(article_id)`,
  `CREATE INDEX IF NOT EXISTS idx_documents_candidate_category ON document_sources(candidate_id, category)`
] as const;
