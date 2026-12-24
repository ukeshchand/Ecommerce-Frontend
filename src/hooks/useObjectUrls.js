import { useEffect, useMemo } from 'react';

/** Object URLs for local previews, revoked when files change or on unmount. */
export function useObjectUrls(files) {
  const urls = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => urls.forEach((u) => URL.revokeObjectURL(u)), [urls]);
  return urls;
}
