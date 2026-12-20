// src/components/auth/PasswordChecklist.tsx
// Live feedback against the password rules while the user types.
import { CheckCircle, Circle } from "@phosphor-icons/react";
import { PASSWORD_RULES } from "@/lib/password-rules";

export default function PasswordChecklist({ password }: { password: string }) {
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-1 mt-2" aria-label="Password requirements">
      {PASSWORD_RULES.map((rule) => {
        const met = rule.test(password);
        const RuleIcon = met ? CheckCircle : Circle;
        return (
          <li
            key={rule.id}
            className={`flex items-center gap-1.5 text-[11px] ${met ? "text-success" : "text-ink-subtle"}`}
          >
            <RuleIcon size={12} weight={met ? "fill" : "regular"} aria-hidden="true" />
            <span>{rule.label}</span>
            <span className="sr-only">{met ? "(met)" : "(not met)"}</span>
          </li>
        );
      })}
    </ul>
  );
}
