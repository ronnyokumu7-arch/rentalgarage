// src/components/portal/PortalErrorBoundary.tsx
"use client";

import { Component, ErrorInfo, ReactNode } from "react";
import Link from "next/link";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class PortalErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(_: Error): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Portal Error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-6">
          <div className="w-16 h-16 rounded-2xl bg-danger-bg flex items-center justify-center mb-4">
            <span className="text-2xl text-danger">!</span>
          </div>
          <h2 className="text-lg font-bold text-ink font-display mb-2">Something went wrong</h2>
          <p className="text-sm text-ink-muted mb-6 max-w-md">
            We encountered an unexpected error. Please try refreshing the page.
          </p>
          <Link href="/portal/dashboard" className="btn-primary px-4 py-2 rounded-lg text-sm font-semibold">
            Return to Dashboard
          </Link>
        </div>
      );
    }
    return this.props.children;
  }
}
