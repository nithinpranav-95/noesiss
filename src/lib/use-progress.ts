import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getProgressServer } from "./progress.functions";
import { getLearnerId } from "./learner";

/** Device learner's saved sessions; disabled until hydration provides the learner id. */
export function useLearnerSessions() {
  const [learnerId, setLearnerId] = useState<string | null>(null);
  useEffect(() => setLearnerId(getLearnerId()), []);
  const getProgress = useServerFn(getProgressServer);
  const q = useQuery({ queryKey: ["progress", learnerId], queryFn: () => getProgress({ data: { learnerId: learnerId! } }), enabled: !!learnerId });
  return { learnerId, ...q };
}
