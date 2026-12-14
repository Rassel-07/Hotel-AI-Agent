'use client';

import React, { Component, ErrorInfo, ReactNode } from 'react';
import { reportError } from '@/lib/api';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export default class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    reportError('Unhandled React Rendering Exception', {
      message: error.message,
      stack: error.stack,
      componentStack: errorInfo.componentStack,
    });
  }

  private handleReload = () => {
    this.setState({ hasError: false, error: null });
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '60vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
          }}
        >
          <div
            className="card-panel"
            style={{
              maxWidth: '520px',
              width: '100%',
              textAlign: 'center',
              padding: '40px 24px',
              borderColor: 'var(--negative-border)',
            }}
          >
            <AlertTriangle
              size={38}
              color="var(--negative)"
              strokeWidth={1.75}
              style={{ marginBottom: 16 }}
            />
            <h3 className="title-1" style={{ marginBottom: 10 }}>
              Something went wrong
            </h3>
            <p
              className="body-6"
              style={{
                color: 'var(--text-secondary)',
                marginBottom: 24,
              }}
            >
              An unexpected interface error occurred during execution. Diagnostic telemetry has been
              recorded.
            </p>
            {this.state.error?.message && (
              <pre
                className="code-block"
                style={{
                  color: 'var(--negative)',
                  textAlign: 'left',
                  marginBottom: 24,
                }}
              >
                {this.state.error.message}
              </pre>
            )}
            <button
              type="button"
              className="btn-primary"
              onClick={this.handleReload}
            >
              <RefreshCw size={16} strokeWidth={1.75} />
              <span>Reload Application</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
