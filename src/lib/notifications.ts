import hotToast from "react-hot-toast";
import type { ToastOptions } from "react-hot-toast";
import { claimToastMessage } from "@/lib/toast-dedupe";

/** Frontend-only notifications. API-authored responses are rendered by app-toast. */
export const appNotifications = Object.assign(
  (message: Parameters<typeof hotToast>[0], options?: ToastOptions) => {
    if (typeof message === "string" && !claimToastMessage(message, "blank")) return "";
    return hotToast(message, options);
  },
  hotToast,
  {
    success(message: Parameters<typeof hotToast.success>[0], options?: ToastOptions) {
      if (typeof message === "string" && !claimToastMessage(message, "success")) return "";
      return hotToast.success(message, options);
    },
    error(message: Parameters<typeof hotToast.error>[0], options?: ToastOptions) {
      if (typeof message === "string" && !claimToastMessage(message, "error")) return "";
      return hotToast.error(message, options);
    },
    info(message: Parameters<typeof hotToast>[0], options?: ToastOptions) {
      if (typeof message === "string" && !claimToastMessage(message, "info")) return "";
      return hotToast(message, options);
    },
  },
) as typeof hotToast;

export default appNotifications;
