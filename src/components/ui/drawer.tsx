"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface DrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  side?: "right" | "bottom";
  children: React.ReactNode;
  className?: string;
}

export function Drawer({ open, onOpenChange, title, side = "right", children, className }: DrawerProps) {
  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  if (!open) return null;

  const panelClass =
    side === "right"
      ? "ml-auto h-full w-full max-w-lg"
      : "mt-auto h-[85vh] w-full rounded-t-3xl border-t border-slate-200 dark:border-slate-700";

  return (
    <div className="fixed inset-0 z-50 flex">
      <button className="absolute inset-0 bg-slate-900/60" onClick={() => onOpenChange(false)} type="button" />
      <div
        className={cn(
          "relative z-10 flex flex-col overflow-hidden bg-white shadow-2xl dark:bg-slate-900",
          panelClass,
          className,
        )}
      >
        <div className="flex items-center justify-between border-b border-slate-200 p-4 dark:border-slate-700">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
          <Button onClick={() => onOpenChange(false)} size="icon" variant="ghost">
            <X className="h-4 w-4" />
          </Button>
        </div>
        <div className="flex-1 overflow-y-auto p-4">{children}</div>
      </div>
    </div>
  );
}
