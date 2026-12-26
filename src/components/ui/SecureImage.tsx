// src/components/ui/SecureImage.tsx
"use client";

import { useEffect, useState, type ReactNode } from "react";
import { fetchSignedUrl } from "@/lib/api/files";

interface SecureImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  fallback?: ReactNode;
  /** How to get the viewable link. Default: the staff file signing. The client portal
   *  passes its own, as the staff route refuses a client's pass. */
  sign?: (src: string) => Promise<string | null>;
}

export default function SecureImage({ src, alt, className, fallback = null, sign = fetchSignedUrl }: SecureImageProps) {
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setSignedUrl(null);
    setFailed(false);
    if (!src) return;

    sign(src).then((url) => {
      if (!cancelled) {
        if (url) setSignedUrl(url);
        else setFailed(true);
      }
    });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `sign` is fixed per use; only a new src reloads
  }, [src]);

  if (!src || failed || !signedUrl) return <>{fallback}</>;

  return (
    <img
      src={signedUrl}
      alt={alt}
      className={className}
      onError={() => setFailed(true)}
      draggable={false}
      referrerPolicy="no-referrer" // ✅ ADD THIS LINE
    />
  );
}
