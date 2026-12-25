import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Button } from './Button';
import { Surface } from './Surface';

interface ErrorBoundaryProps {
  readonly children: ReactNode;
  readonly resetKey?: string;
  readonly onReset?: () => void;
}

interface ErrorBoundaryState {
  readonly hasError: boolean;
  readonly errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected interface error occurred.',
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('NOVA PIXEL STUDIO module error:', error, info.componentStack);
  }

  public componentDidUpdate(prevProps: ErrorBoundaryProps): void {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, errorMessage: '' });
    }
  }

  private handleReset = (): void => {
    this.setState({ hasError: false, errorMessage: '' });
    this.props.onReset?.();
  };

  public render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-20">
        <Surface padding="lg">
          <p className="text-xs font-medium text-red-600 dark:text-red-400">Module error</p>
          <h2 className="mt-2 text-xl font-bold text-slate-900 dark:text-white">
            This view could not be displayed
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {this.state.errorMessage}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button onClick={this.handleReset}>Try again</Button>
            <Button
              variant="secondary"
              onClick={() => {
                window.location.hash = '#/';
                this.handleReset();
              }}
            >
              Return home
            </Button>
          </div>
        </Surface>
      </div>
    );
  }
}
