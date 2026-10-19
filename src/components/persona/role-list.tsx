export function RoleList({ label, items }: { label: string; items: string[] }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
      <ul className="mt-2 space-y-1.5">
        {items.map((item) => (
          <li key={item} className="flex gap-2 text-sm leading-snug">
            <span className="mt-1.5 size-1 shrink-0 rounded-full bg-navy-300" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
