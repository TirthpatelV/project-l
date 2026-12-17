import { BookOpen } from "lucide-react";
import { cn } from "@/lib/utils";
import { LIBRARY_INFO } from "@/lib/library-config";

export function LibraryLogo({
  className,
  name,
  subtitle = "Smart Reading Hall",
  logoUrl,
}: {
  className?: string;
  name?: string;
  subtitle?: string;
  logoUrl?: string;
}) {
  const displayName = name?.trim() || LIBRARY_INFO.name;

  return (
    <div className={cn("inline-flex items-center gap-2.5 min-w-0", className)}>
      <div className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-teal-700 text-white shadow-sm ring-1 ring-teal-800/10">
        {logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={logoUrl}
            alt={`${displayName} logo`}
            className="h-full w-full object-cover bg-white"
          />
        ) : (
          <BookOpen className="h-4 w-4 sm:h-5 sm:w-5" />
        )}
      </div>
      <div className="flex min-w-0 flex-col leading-tight">
        <span className="truncate font-serif text-base font-bold tracking-tight text-slate-900 sm:text-lg max-w-[180px] sm:max-w-none">
          {displayName}
        </span>
        <span className="truncate text-[10px] sm:text-[11px] font-medium uppercase tracking-wider text-teal-700">
          {subtitle}
        </span>
      </div>
    </div>
  );
}
