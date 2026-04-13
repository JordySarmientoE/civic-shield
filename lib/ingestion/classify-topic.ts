import { TOPIC_KEYWORDS } from "@/lib/config/topics";

export function classifyTopic(values: Array<string | null | undefined>) {
  const haystack = values.filter(Boolean).join(" ").toLowerCase();

  let winner = "general";
  let bestScore = 0;

  for (const [topic, keywords] of Object.entries(TOPIC_KEYWORDS)) {
    const score = keywords.reduce((total, keyword) => total + Number(haystack.includes(keyword.toLowerCase())), 0);
    if (score > bestScore) {
      winner = topic;
      bestScore = score;
    }
  }

  return winner;
}
