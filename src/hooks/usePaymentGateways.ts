// src/hooks/usePaymentGateways.ts
import { APP_MESSAGES } from "@/lib/app-messages";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "@/lib/notifications";
import { tenantsApi } from "@/lib/api/tenants";
import type { PaymentGatewayPayload, GatewayType } from "@/lib/types";

/**
 * Strips out masked credentials (e.g., "****1234") and empty strings
 * before sending a payload to the backend.
 *
 * WHY THIS IS CRITICAL:
 * The backend masks secrets on GET requests. If a user opens the edit modal,
 * doesn't touch a secret field, and clicks "Save", the UI would normally send
 * the masked string back, permanently corrupting the real credentials in the DB.
 * This function ensures we ONLY send fields that the user actually modified.
 */
const sanitizePayload = (payload: PaymentGatewayPayload): PaymentGatewayPayload => {
  const sanitized: PaymentGatewayPayload = {};

  for (const [key, value] of Object.entries(payload)) {
    // Skip masked credentials
    if (typeof value === "string" && value.startsWith("****")) {
      continue;
    }
    // Skip empty strings (backend usually prefers omitting the key entirely over sending empty strings)
    if (typeof value === "string" && value.trim() === "") {
      continue;
    }
    sanitized[key] = value;
  }

  return sanitized;
};

/**
 * @hook usePaymentGateways
 * @description
 * Manages the full lifecycle of payment gateway configurations for a specific tenant.
 * Works seamlessly for both Super Admins (managing any tenant) and Tenant Admins (self-service).
 */
export function usePaymentGateways(tenantId: number | string) {
  const queryClient = useQueryClient();
  const queryKey = ["payment-gateways", tenantId];

  // ─── FETCH (GET) ───────────────────────────────────────────────────────────
  const query = useQuery({
    queryKey,
    queryFn: () => tenantsApi.getPaymentGateways(tenantId),
    select: (data) => data.gateways, // Flatten the response to just return the array
    staleTime: 1000 * 60 * 5, // Keep data fresh for 5 minutes
    enabled: !!tenantId, // Only run if we have a valid tenantId
  });

  // ─── MUTATIONS (CREATE, UPDATE, DELETE, TEST) ──────────────────────────────

  const createMutation = useMutation({
    mutationFn: ({ gatewayType, payload }: { gatewayType: GatewayType | string; payload: PaymentGatewayPayload }) =>
      tenantsApi.createPaymentGateway(tenantId, gatewayType, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      toast.success(APP_MESSAGES.toastGatewayConfiguredSuccessfully);
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.detail || APP_MESSAGES.toastFailedToSaveConfiguration);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({
      gatewayType,
      configId,
      payload,
    }: {
      gatewayType: GatewayType | string;
      configId: number;
      payload: PaymentGatewayPayload;
    }) =>
      // ✅ CRITICAL: Sanitize the payload to prevent overwriting secrets with masked strings
      tenantsApi.updatePaymentGateway(tenantId, gatewayType, configId, sanitizePayload(payload)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      toast.success(APP_MESSAGES.toastGatewayUpdatedSuccessfully);
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.detail || APP_MESSAGES.toastFailedToUpdateConfiguration);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: ({ gatewayType, configId }: { gatewayType: GatewayType | string; configId: number }) =>
      tenantsApi.deletePaymentGateway(tenantId, gatewayType, configId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      toast.success(APP_MESSAGES.toastGatewayDeletedSuccessfully);
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.detail || APP_MESSAGES.toastFailedToDeleteGateway);
    },
  });

  const testMutation = useMutation({
    mutationFn: ({ gatewayType, payload }: { gatewayType: GatewayType | string; payload: PaymentGatewayPayload }) =>
      tenantsApi.testPaymentGateway(tenantId, gatewayType, payload),
    onSuccess: () => {
      toast.success(APP_MESSAGES.toastConnectionTestSuccessfulCredentialsAreValid);
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.detail || APP_MESSAGES.toastConnectionFailedPleaseCheckYourCredentials);
    },
  });

  // ─── RETURN API ────────────────────────────────────────────────────────────
  return {
    // Data
    gateways: query.data || [],
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error,

    // Actions (using mutateAsync so the UI components can await them and close modals on success)
    createGateway: createMutation.mutateAsync,
    updateGateway: updateMutation.mutateAsync,
    deleteGateway: deleteMutation.mutateAsync,
    testGateway: testMutation.mutateAsync,

    // Loading States for UI buttons
    isCreating: createMutation.isPending,
    isUpdating: updateMutation.isPending,
    isDeleting: deleteMutation.isPending,
    isTesting: testMutation.isPending,
  };
}
