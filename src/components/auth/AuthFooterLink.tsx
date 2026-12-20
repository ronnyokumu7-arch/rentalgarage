// src/components/auth/AuthFooterLink.tsx
import Link from "next/link";

export default function AuthFooterLink({ prompt, href, label }: { prompt?: string; href: string; label: string }) {
  return (
    <p>
      {prompt && <>{prompt} </>}
      <Link href={href} className="text-primary font-semibold hover:underline">
        {label}
      </Link>
    </p>
  );
}
