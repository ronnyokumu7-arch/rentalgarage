"use client";

import { APP_MESSAGES } from "@/lib/app-messages";
import { useState, useEffect, useCallback, useRef } from "react";
import { contractsApi } from "@/lib/api/contracts";
import type { PublicContractView } from "@/lib/types";
import toast from "@/lib/notifications";
import { useLiveRefresh } from "@/hooks/useLiveRefresh";

export interface UsePublicContractReturn {
  contract: PublicContractView | null;
  loading: boolean;
  error: string | null;
  isSigning: boolean;
  signContract: (signatureData: string) => Promise<boolean>;
  submitHandover: (checklist: Record<string, boolean>, signature: string) => Promise<boolean>; // ✅ ADDED
  downloadPdf: () => Promise<void>;
  signed: boolean;
  signingError: string | null;
  isDownloadingPdf: boolean;
  refetch: () => Promise<void>;
}

export function usePublicContract(token: string): UsePublicContractReturn {
  const [contractState, setContractState] = useState<{
    token: string;
    contract: PublicContractView;
  } | null>(null);
  const contract = contractState?.token === token ? contractState.contract : null;
  const [requestState, setRequestState] = useState<{
    token: string;
    loading: boolean;
    error: string | null;
  }>({ token, loading: true, error: null });
  const loading = requestState.token !== token || requestState.loading;
  const error = requestState.token === token ? requestState.error : null;
  const requestId = useRef(0);
  const [isSigning, setIsSigning] = useState(false);
  const [signingError, setSigningError] = useState<string | null>(null);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  const fetchContract = useCallback(async () => {
    const currentRequestId = ++requestId.current;
    setRequestState({ token, loading: true, error: null });
    try {
      const data = await contractsApi.publicView(token, { skipToast: true });
      if (currentRequestId !== requestId.current) return;
      setContractState({ token, contract: data });
      setRequestState({ token, loading: false, error: null });
    } catch (err: unknown) {
      if (currentRequestId !== requestId.current) return;
      const apiErr = err as { response?: { status?: number; data?: { detail?: string } } };
      const msg = apiErr.response?.data?.detail || "This contract link is invalid or has expired.";
      setRequestState({ token, loading: false, error: msg });
    }
  }, [token]);

  const signContract = async (signatureData: string): Promise<boolean> => {
    if (!contract) {
      setSigningError("No contract found");
      toast.error(APP_MESSAGES.contractNotFound);
      return false;
    }
    
    if (contract.signed_by_client) {
      setSigningError("Contract already signed");
      toast.error(APP_MESSAGES.toastThisContractHasAlreadyBeenSigned);
      return false;
    }
    
    if (!signatureData || signatureData.trim() === "") {
      setSigningError("Please provide a valid signature");
      toast.error(APP_MESSAGES.toastSignatureIsRequired);
      return false;
    }
    
    if (signatureData === "data:image/png;base64," || signatureData.length < 100) {
      setSigningError("Please draw your signature before submitting");
      toast.error(APP_MESSAGES.toastSignatureCannotBeEmpty);
      return false;
    }
    
    setIsSigning(true);
    setSigningError(null);
    
    try {
      await contractsApi.publicSign(token, signatureData);
      
      setContractState((prev) =>
        prev?.token === token
          ? {
              token,
              contract: {
                ...prev.contract,
                signed_by_client: true,
                status: "signed",
              },
            }
          : prev
      );
      
      return true;
    } catch (err: unknown) {
      const apiErr = err as { 
        response?: { 
          status?: number; 
          data?: { 
            detail?: string; 
            errors?: Array<{ msg: string; loc: string[] }>;
          } 
        } 
      };
      
      const status = apiErr.response?.status;
      const responseData = apiErr.response?.data;
      
      if (status === 422) {
        if (responseData?.errors) {
          const errorMessages = responseData.errors
            .map(err => `${err.loc.join('.')}: ${err.msg}`)
            .join(', ');
          setSigningError(errorMessages);
          toast.error(errorMessages);
        } else {
          const detail = responseData?.detail || "Validation error. Please check your input.";
          setSigningError(detail);
          toast.error(detail);
        }
      } else {
        const detail = responseData?.detail || "Failed to sign contract. Please try again.";
        setSigningError(detail);
        toast.error(detail);
      }
      
      return false;
    } finally {
      setIsSigning(false);
    }
  };

  // ✅ NEW: Submit handover checklist + second signature
  const submitHandover = async (
    checklist: Record<string, boolean>,
    signature: string
  ): Promise<boolean> => {
    if (!contract) {
      toast.error(APP_MESSAGES.contractNotFound);
      return false;
    }
    if (contract.handover_signed_at) {
      toast.error(APP_MESSAGES.handoverAlreadySigned);
      return false;
    }
    if (!signature || signature.trim() === "" || signature.length < 100) {
      toast.error(APP_MESSAGES.handoverSignatureRequired);
      return false;
    }

    setIsSigning(true);
    setSigningError(null);

    try {
      await contractsApi.publicSubmitHandover(token, { checklist, signature });
      
      setContractState((prev) =>
        prev?.token === token
          ? {
              token,
              contract: {
                ...prev.contract,
                handover_checklist: checklist,
                handover_signed_at: new Date().toISOString(),
              },
            }
          : prev
      );
      
      return true;
    } catch (err: unknown) {
      const apiErr = err as {
        response?: {
          status?: number;
          data?: { detail?: string; errors?: Array<{ msg: string; loc: string[] }> };
        };
      };
      
      const status = apiErr.response?.status;
      const responseData = apiErr.response?.data;
      
      if (status === 422 && responseData?.errors) {
        const errorMessages = responseData.errors
          .map(e => `${e.loc.join('.')}: ${e.msg}`)
          .join(', ');
        toast.error(errorMessages);
      } else {
        const detail = responseData?.detail || "Failed to submit handover. Please try again.";
        toast.error(detail);
      }
      
      return false;
    } finally {
      setIsSigning(false);
    }
  };

  const downloadPdf = async () => {
    if (!contract || isDownloadingPdf) return;
    
    setIsDownloadingPdf(true);
    
    try {
      const res = await contractsApi.publicDownloadPdf(token);
      const blob = res.data instanceof Blob ? res.data : new Blob([res.data]);
      
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `contract-${contract.contract_number || "document"}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      setTimeout(() => {
        window.URL.revokeObjectURL(url);
      }, 100);
      
      toast.success(APP_MESSAGES.toastPdfDownloadedSuccessfully);
    } catch (error) {
      console.error("PDF download error:", error);
      toast.error(APP_MESSAGES.toastFailedToDownloadPdfPleaseTryAgain);
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchContract();
    }
  }, [token, fetchContract]);

  // This is the hook used by /contracts/view/[token]. Keep it current when
  // the client or agency signs in another tab or from another portal.
  useLiveRefresh(fetchContract, Boolean(token), 30_000);

  return {
    contract,
    loading,
    error,
    isSigning,
    signContract,
    submitHandover, // ✅ ADDED
    downloadPdf,
    signed: contract?.signed_by_client ?? false,
    signingError,
    isDownloadingPdf,
    refetch: fetchContract
  };
}
