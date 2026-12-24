import apiClient from "@/lib/api-client";
import type { User } from "@/lib/types";

export type ThemeChoice = "light" | "dark" | "premium" | "system";

export interface UserPreferences {
  theme: ThemeChoice;
  density: "comfortable" | "compact";
}

export const userPreferencesApi = {
  get: async (): Promise<UserPreferences> => {
    return apiClient.get<UserPreferences>("/user/preferences/").then((r) => r.data);
  },
  /** `quiet`: no toasts from the api-client, for background syncs (e.g. the theme, which has already switched). */
  update: async (payload: Partial<UserPreferences>, opts?: { quiet?: boolean }): Promise<User> => {
    return apiClient
      .patch<User>("/user/preferences/", null, { params: payload, skipToast: opts?.quiet })
      .then((r) => r.data);
  },
};
