import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function EmptyState({
  title,
  description,
  ctaHref,
  ctaLabel,
  icon,
  className,
}: {
  title: string;
  description: string;
  ctaHref?: string;
  ctaLabel?: string;
  icon?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center border border-dashed rounded-lg py-16 px-6 bg-white",
        className,
      )}
    >
      {icon && <div className="mb-3 text-slate-400">{icon}</div>}
      <h3 className="text-base font-medium text-slate-900">{title}</h3>
      <p className="mt-1 text-sm text-slate-500 max-w-sm">{description}</p>
      {ctaHref && ctaLabel && (
        <Link href={ctaHref} className={cn(buttonVariants({ variant: "default" }), "mt-5")}>
          {ctaLabel}
        </Link>
      )}
    </div>
  );
}
