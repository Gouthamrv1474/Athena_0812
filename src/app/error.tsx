"use client";

import * as React from "react";
import Link from "next/link";
import { Notice } from "@/components/ui/notice";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Shown when a page breaks while it is being drawn. Says what happened, what is safe, and what to do next. */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  React.useEffect(() => {
    console.error(error);
  }, [error]);
  const ref = error instanceof Error && "digest" in error ? String((error as Error & { digest?: string }).digest ?? "") : "";
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-xl flex-col justify-center gap-4 px-4 py-12">
      <Notice tone="error" title="This page could not be shown">
        Something went wrong while drawing it. Your saved demo data has not been changed. Try again, and if the problem stays, go back to the dashboard.
      </Notice>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => retry()} className={cn(buttonVariants({ size: "lg" }))}>Try again</button>
        <Link href="/" className={cn(buttonVariants({ variant: "outline", size: "lg" }))}>Go to the dashboard</Link>
      </div>
      {ref && <p className="text-xs text-muted-foreground">If you ask for help, quote reference {ref}.</p>}
    </main>
  );
}
