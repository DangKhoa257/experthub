const windowMs = 60_000;

export function matchingRateLimit(limit: number, capacity = 1024) {
  const buckets = new Map<string, { expires: number; count: number }>();
  return (key: string, now = Date.now()) => {
    if (buckets.size >= capacity || (buckets.get(key)?.expires ?? Infinity) <= now) {
      for (const [address, record] of buckets) if (record.expires <= now) buckets.delete(address);
    }
    let bucket = buckets.get(key);
    if (!bucket) {
      if (buckets.size >= capacity) return false;
      bucket = { expires: now + windowMs, count: 0 };
      buckets.set(key, bucket);
    }
    if (bucket.count >= limit) return false;
    bucket.count++;
    return true;
  };
}
