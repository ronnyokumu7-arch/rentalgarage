// src/components/ui/ActionMenu.tsx
// A "⋮" button that opens the shared ContextMenu under it. The menu renders above the
// page, so cards with hidden overflow can't clip it, and it flips near screen edges.
"use client";

import { useId, useRef, useState } from "react";
import { DotsThreeVertical as MoreVertical } from "@phosphor-icons/react/ssr";
import type { Icon } from "@phosphor-icons/react";
import ContextMenu from "@/components/ui/ContextMenu";

interface ActionMenuItem {
  label: string;
  icon?: Icon;
  onClick: () => void;
  variant?: "default" | "danger";
  disabled?: boolean;
}

interface ActionMenuProps {
  items: ActionMenuItem[];
  align?: "left" | "right";
  /** Accessible name for the button and the menu. */
  label?: string;
}

export default function ActionMenu({ items, align = "right", label = "More actions" }: ActionMenuProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [point, setPoint] = useState<{ x: number; y: number } | null>(null);
  const id = useId();

  const toggle = () => {
    if (point) return setPoint(null);
    const r = buttonRef.current?.getBoundingClientRect();
    if (!r) return;
    setPoint({ x: align === "right" ? r.right : r.left, y: r.bottom + 4 });
  };

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={toggle}
        data-action-menu={id}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={!!point}
        className="w-8 h-8 rounded-ui flex items-center justify-center
          text-ink-muted hover:bg-surface-hover hover:text-ink transition-colors"
      >
        <MoreVertical size={16} weight="regular" aria-hidden="true" />
      </button>
      <ContextMenu
        point={point}
        onClose={() => setPoint(null)}
        label={label}
        align={align === "right" ? "end" : "start"}
        ignoreSelector={`[data-action-menu="${id}"]`}
        items={items.map((item) => ({
          label: item.label,
          icon: item.icon,
          onSelect: item.onClick,
          variant: item.variant,
          disabled: item.disabled,
        }))}
      />
    </>
  );
}
