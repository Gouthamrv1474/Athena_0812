export default function Loading() {
  return (
    <div role="status" className="flex min-h-[40vh] items-center justify-center gap-3 text-sm text-muted-foreground">
      <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-navy-200 border-t-navy-600" />
      Loading…
    </div>
  );
}
