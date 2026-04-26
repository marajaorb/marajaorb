import { cn } from "@/lib/utils";

interface TabsProps<T extends string> {
  value: T;
  onValueChange: (value: T) => void;
  options: { value: T; label: string }[];
  className?: string;
}

export function Tabs<T extends string>({ value, onValueChange, options, className }: TabsProps<T>) {
  return (
    <div className={cn("inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-700 dark:bg-slate-800", className)}>
      {options.map((option) => (
        <button
          className={cn(
            "rounded-lg px-3 py-1.5 text-sm transition",
            value === option.value
              ? "bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-slate-100"
              : "text-slate-500 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-100",
          )}
          key={option.value}
          onClick={() => onValueChange(option.value)}
          type="button"
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
