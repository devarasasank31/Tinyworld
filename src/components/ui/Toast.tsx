/**
 * Non-intrusive toast notifications. Rendered once by the app shell.
 */

import { createContext, useCallback, useContext, useState, useMemo } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./Button";

export interface Toast {
  id: string;
  message: string;
  type: "info" | "success" | "error" | "warn";
}

interface ToastContextValue {
  toasts: Toast[];
  show: (message: string, type?: Toast["type"], durationMs?: number) => void;
  dismiss: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const show = useCallback(
    (message: string, type: Toast["type"] = "info", durationMs = 4000) => {
      const id = crypto.randomUUID();
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), durationMs);
    },
    [],
  );

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const value = useMemo(
    () => ({ toasts, show, dismiss }),
    [toasts, show, dismiss],
  );

  const styleByType: Record<Toast["type"], string> = {
    info: "bg-blue-500/90 text-white",
    success: "bg-green-500/90 text-white",
    warn: "bg-yellow-500/90 text-slate-900",
    error: "bg-red-500/90 text-white",
  };

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={cn(
              "pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-lg border shadow-xl text-sm animate-in fade-in slide-in-from-right-2 duration-300",
              styleByType[t.type],
            )}
          >
            <span className="font-medium">{t.message}</span>
            <Button variant="ghost" size="sm" onClick={() => dismiss(t.id)} className="ml-auto opacity-70 hover:opacity-100 p-0 -mr-1">
              <X className="w-4 h-4" />
            </Button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within a ToastProvider");
  return ctx;
}
