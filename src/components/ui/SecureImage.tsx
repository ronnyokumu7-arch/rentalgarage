// src/components/ui/SecureImage.tsx
"use client";

import { useEffect, useState, type ReactNode } from "react";
import { fetchSignedUrl } from "@/lib/api/files";

interface SecureImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  fallback?: ReactNode;
}

export default function SecureImage({ src, alt, className, fallback = null }: SecureImageProps) {
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setSignedUrl(null);
    setFailed(false);
    if (!src) return;

    fetchSignedUrl(src).then((url) => {
      if (!cancelled) {
        if (url) setSignedUrl(url);
        else setFailed(true);
      }
    });

    return () => {
      cancelled = true;
    };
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
