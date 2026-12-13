import { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error in Cyber0information:', error, errorInfo);
  }

  private handleReload = () => {
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div
          className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex items-center justify-center p-4"
          dir="rtl"
        >
          <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-red-300 dark:border-red-800/80 rounded-xl p-6 shadow-2xl space-y-4 text-center">
            <div className="w-12 h-12 rounded-full bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-700/60 text-red-500 dark:text-red-400 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                حدث خطأ غير متوقع في المنصة
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                تم حفظ بياناتك المحلية دون فقدان. يمكنك إعادة تحميل الصفحة لاستئناف العمل بصورة طبيعية.
              </p>
            </div>
            {this.state.error && (
              <div
                className="p-3 bg-slate-950 rounded-lg text-xs font-mono text-red-300 border border-slate-800 text-start overflow-x-auto"
                dir="ltr"
              >
                {this.state.error.message}
              </div>
            )}
            <button
              type="button"
              onClick={this.handleReload}
              className="w-full py-2.5 px-4 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-lg text-xs transition-colors flex items-center justify-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              <span>إعادة تشغيل المنصة</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
