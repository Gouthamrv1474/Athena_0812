import { cn } from "@/lib/utils";
import Image from "next/image";

export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex w-[184px] max-w-full items-center rounded-md bg-white px-3 py-3",
        className,
      )}
    >
      <Image src="/brand/sandoz-blue.svg" alt="Sandoz" width={200} height={27} unoptimized className="h-auto w-full" />
    </span>
  );
}
