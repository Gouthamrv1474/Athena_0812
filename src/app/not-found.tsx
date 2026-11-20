import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-xl flex-col justify-center gap-4 px-4 py-12">
      <div>
        <h1 className="text-xl font-bold text-navy-900">We could not find that page</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          The forecast or step may not exist, or the link may be out of date. Use the dashboard to find the forecast you need.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Link href="/" className={cn(buttonVariants({ size: "lg" }))}>Go to the dashboard</Link>
        <Link href="/demos" className={cn(buttonVariants({ variant: "outline", size: "lg" }))}>Open the demos</Link>
      </div>
    </main>
  );
}
