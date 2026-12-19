"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

import { APP_TITLES } from "@/components/os/os-config";
import type { OSAppId } from "@/store/os-store";

interface AppErrorBoundaryProps {
  appId: OSAppId;
  children: ReactNode;
}

interface AppErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

/**
 * Per-application error boundary isolating component crashes so the
 * rest of the OS desktop, dock, and open windows keep running smoothly.
 */
export class AppErrorBoundary extends Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  state: AppErrorBoundaryState = {
    hasError: false,
    errorMessage: "",
  };

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || "Unexpected rendering error.",
    };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Error captured locally inside this application window boundary
  }

  private handleReset = () => {
    this.setState({ hasError: false, errorMessage: "" });
  };

  render() {
    if (this.state.hasError) {
      const appTitle = APP_TITLES[this.props.appId] ?? this.props.appId;
      return (
        <div
          role="alert"
          className="flex h-full min-h-[220px] flex-col items-center justify-center p-6 text-center bg-[var(--bg)] text-[var(--text)] space-y-4"
        >
          <div className="os-card flex h-12 w-12 items-center justify-center text-[var(--error)]">
            <AlertTriangle size={22} aria-hidden="true" />
          </div>
          <div className="max-w-sm space-y-1.5">
            <h2 className="text-[15px] font-semibold text-[var(--text)]">
              {appTitle} encountered a display issue
            </h2>
            <p className="text-[13px] text-[var(--text-2)] leading-relaxed">
              The rest of your desktop session is unaffected. You can reload this
              window safely below.
            </p>
            {this.state.errorMessage && (
              <p className="mt-2 rounded-[6px] border border-[var(--separator)] bg-[var(--bg-elevated)] px-3 py-1.5 text-[12px] text-[var(--error)] break-words">
                {this.state.errorMessage}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={this.handleReset}
            className="os-btn-primary os-focus-ring inline-flex min-h-[34px] items-center gap-1.5 px-3.5 py-1.5"
          >
            <RotateCcw size={13} aria-hidden="true" />
            Reload {appTitle}
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
