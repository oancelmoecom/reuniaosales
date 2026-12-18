import { CheckCircle2, Info, XCircle } from 'lucide-react';

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'error' | 'info';
}

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  if (!toast) return null;

  const Icon =
    toast.tone === 'success' ? CheckCircle2 : toast.tone === 'error' ? XCircle : Info;
  const color =
    toast.tone === 'success'
      ? 'text-[#2FF383] border-[#22E574]/40 shadow-[0_0_24px_rgba(34,229,116,0.28)]'
      : toast.tone === 'error'
      ? 'text-[#FF5F6E] border-[#FF4D5E]/40 shadow-[0_0_24px_rgba(255,77,94,0.28)]'
      : 'text-[#F4D88D] border-[#E2BD6B]/40 shadow-[0_0_24px_rgba(200,164,93,0.28)]';

  return (
    <div className="fixed bottom-20 right-4 z-50 lg:bottom-6 lg:right-6">
      <button
        type="button"
        onClick={onDismiss}
        className={`animate-fade-in flex items-center gap-2.5 rounded-full border bg-[#0c0c10]/95 px-5 py-3 text-sm text-white backdrop-blur-xl ${color}`}
      >
        <Icon className="h-4 w-4 shrink-0" />
        <span className="text-left text-xs font-semibold text-white">{toast.text}</span>
      </button>
    </div>
  );
}
