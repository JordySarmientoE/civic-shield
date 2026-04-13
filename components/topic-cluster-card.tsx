import { TOPIC_LABELS } from "@/lib/config/topics";
import type { TopicClusterSummary } from "@/types/news";

export function TopicClusterCard({ cluster }: { cluster: TopicClusterSummary }) {
  return (
    <div className="cluster-card compact-card">
      <div className="compact-header">
        <p className="eyebrow">{TOPIC_LABELS[cluster.topicKey] ?? cluster.topicKey}</p>
        {cluster.strongestSignalLabel ? <span className="badge badge-medium">{cluster.strongestSignalLabel}</span> : null}
      </div>
      <h3 className="section-title" style={{ marginTop: 12 }}>
        {cluster.articleCount} artículos
      </h3>
      <p className="meta-text">{cluster.publisherCount} medios · {cluster.signalCount} señales</p>
      {cluster.latestHeadline ? <p className="section-copy compact-copy">{cluster.latestHeadline}</p> : null}
    </div>
  );
}
