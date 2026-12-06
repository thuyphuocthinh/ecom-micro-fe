import { useEffect, useMemo, useState } from "react";
import { readRecentlyViewedIds, subscribeRecentlyViewedIds } from "@ecom/api";

export function useGuestRecentlyViewedIds(
  excludeId?: string,
  limit = 8,
): string[] {
  const [ids, setIds] = useState<string[]>(() => readRecentlyViewedIds());

  useEffect(() => {
    return subscribeRecentlyViewedIds(() => setIds(readRecentlyViewedIds()));
  }, []);

  return useMemo(
    () => ids.filter((id) => id !== excludeId).slice(0, limit),
    [ids, excludeId, limit],
  );
}
