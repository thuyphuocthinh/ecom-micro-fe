import { useEffect, useMemo, useState } from "react";
import { readRecentlyViewedIds, subscribeRecentlyViewedIds } from "@ecom/api";

export function useGuestRecentlyViewedIds(limit = 8): string[] {
  const [ids, setIds] = useState<string[]>(() => readRecentlyViewedIds());

  useEffect(() => {
    return subscribeRecentlyViewedIds(() => setIds(readRecentlyViewedIds()));
  }, []);

  return useMemo(() => ids.slice(0, limit), [ids, limit]);
}
