// src/hooks/team-member/usePermissionCatalog.ts
// Every permission (grouped, with labels) and this agency's per-job permission sets.
"use client";

import { useEffect, useState } from "react";
import { roleTemplatesApi, type PermissionMatrix, type RoleTemplate } from "@/lib/api/role-templates";

export function usePermissionCatalog() {
  const [matrix, setMatrix] = useState<PermissionMatrix | null>(null);
  const [templates, setTemplates] = useState<RoleTemplate[]>([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    Promise.all([roleTemplatesApi.getMatrix(), roleTemplatesApi.list().catch(() => [] as RoleTemplate[])])
      .then(([m, t]) => {
        if (!live) return;
        setMatrix(m);
        setTemplates(t);
      })
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, []);

  const allKeys = matrix
    ? Object.values(matrix)
        .flat()
        .map((p) => p.key)
    : [];
  const templateFor = (jobTitle: string) => templates.find((t) => t.job_title === jobTitle);

  return { matrix, allKeys, templateFor, loading: !matrix && !failed, failed };
}

export type PermissionCatalog = ReturnType<typeof usePermissionCatalog>;
