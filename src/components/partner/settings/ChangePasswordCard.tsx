// src/components/partner/settings/ChangePasswordCard.tsx
"use client";

import PasswordCard from "@/components/my-profile/PasswordCard";
import { usePartnerChangePassword } from "@/hooks/partner/usePartnerChangePassword";

export default function ChangePasswordCard() {
  return <PasswordCard form={usePartnerChangePassword()} neverAsks="your agency" />;
}
