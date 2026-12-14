import { BookOpen } from "lucide-react";
import { cn } from "@/lib/utils";
import { LIBRARY_INFO } from "@/lib/library-config";

export function LibraryLogo({
  className,
  subtitle = "Smart Reading Hall",
}: {
  className?: string;
  subtitle?: string;
}) {
  return (
    <div className={cn("inline-flex items-center gap-2.5", className)}>
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-700 text-white shadow-sm ring-1 ring-teal-800/10">
        <BookOpen className="h-5 w-5" />
      </div>
      <div className="flex flex-col leading-tight">
        <span className="font-serif text-lg font-bold tracking-tight text-slate-900">
          {LIBRARY_INFO.name}
        </span>
        <span className="text-[11px] font-medium uppercase tracking-wider text-teal-700">
          {subtitle}
        </span>
      </div>
    </div>
  );
}
