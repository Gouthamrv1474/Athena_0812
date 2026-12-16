"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { Field, MultiSelect } from "../form";
import { CUSTOM, DEFAULT_SEGMENTS, groupSelected, segKey, setSegments, useSegments, type SegmentGroup } from "../segment-store";
import { useCatalogRole } from "../use-role";
import { CATALOG_LOCK_HINT } from "@/lib/forecast-rules";
import { CountryTabs, useCountries } from "../country-tabs";
import { useCountryConfigs } from "../country-config-store";
import { typesFor } from "@/lib/country-config";
import { CellInput, Chip, Icon, PlainButton } from "../ui";



// The design shows "Product Type" as indeterminate even though both children are checked.
const DEFAULT_INDET = ["Product Type"];

const checkbox = "size-4 m-0 accent-brand-600";
const row = "flex min-h-9 items-center gap-2 text-sm leading-5 text-ink-800";

/** A custom category being added or edited; only committed to the shared store on save. */
type Draft = { idx: number; name: string; on: boolean; subs: { name: string; on: boolean }[] };

function TreeCheck({ label, checked, indeterminate, onChange }: { label: string; checked: boolean; indeterminate?: boolean; onChange: (v: boolean) => void }) {
  const ref = React.useRef<HTMLInputElement>(null);
  React.useEffect(() => {
    if (ref.current) ref.current.indeterminate = !!indeterminate;
  }, [indeterminate]);
  return (
    <label className="flex cursor-pointer items-center gap-2">
      <input ref={ref} type="checkbox" className={checkbox} checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}

const CustomBadge = () => <span className="rounded-fx-sm bg-violet-100 px-2 py-0.5 text-[11px] leading-4 font-bold text-violet-700">Custom</span>;

/** Segmentation is chosen per country (tabs): its types in priority order, then the options ticked under each type. */
export function SegmentationSection({ extra = false, tree = true }: { extra?: boolean; tree?: boolean } = {}) {
  const { canEdit } = useCatalogRole();
  const seg = useSegments();
  const { groups } = seg;
  const commit = (next: { groups: SegmentGroup[]; checked: string[] }) => setSegments({ ...seg, ...next });
  const checked = React.useMemo(() => new Set(seg.checked), [seg.checked]);
  const [indet, setIndet] = React.useState(() => new Set(DEFAULT_INDET));
  const [collapsed, setCollapsed] = React.useState<Set<string>>(() => new Set());
  const [query, setQuery] = React.useState("");
  // Each country starts with its own default segmentation types (Country Configuration, aligned later); the owner picks among the available ones.
  const { active: country } = useCountries();
  const cfg = typesFor(useCountryConfigs(), [country]);
  const cfgKey = `${country}|${cfg.available}`;
  const demandTypes: string[] = seg.types[country] ?? cfg.defaults;
  const types: string[] = extra ? seg.extra?.[country] ?? [] : demandTypes;
  const setTypes = (t: string[]) => setSegments(extra ? { ...seg, extra: { ...seg.extra, [country]: t } } : { ...seg, types: { ...seg.types, [country]: t } });
  const typeOptions = [...cfg.available, CUSTOM].filter((t) => !extra || !demandTypes.includes(t));
  const move = (i: number, d: number) => { const t = [...types]; [t[i], t[i + d]] = [t[i + d], t[i]]; setTypes(t); };
  const [draft, setDraft] = React.useState<Draft | null>(null);

  const root = React.useRef<HTMLDivElement>(null);
  // Form reset (footer Clear / picker Reset) restores the design defaults.
  React.useEffect(() => {
    const form = root.current?.closest("form");
    const reset = () => {
      setSegments(DEFAULT_SEGMENTS);
      setIndet(new Set(DEFAULT_INDET));
      setCollapsed(new Set());
      setQuery("");
      setDraft(null);
    };
    form?.addEventListener("reset", reset);
    return () => form?.removeEventListener("reset", reset);
  }, []);

  const setKeys = (group: string, keys: string[], on: boolean) => {
    const next = new Set(seg.checked);
    keys.forEach((k) => (on ? next.add(k) : next.delete(k)));
    commit({ groups, checked: [...next] });
    setIndet((prev) => {
      const n = new Set(prev);
      n.delete(group);
      return n;
    });
  };
  const toggleOpen = (name: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (!next.delete(name)) next.add(name);
      return next;
    });
  const keysOf = (g: SegmentGroup) => (g.leaves.length ? g.leaves.map((l) => segKey(g.name, l)) : [g.name]);

  const startEdit = (idx: number) => {
    const g = groups[idx];
    setDraft({ idx, name: g.name, on: groupSelected(g, checked), subs: g.leaves.map((l) => ({ name: l, on: checked.has(segKey(g.name, l)) })) });
  };
  const removeGroup = (idx: number) => {
    const g = groups[idx];
    const gone = new Set([g.name, ...g.leaves.map((l) => segKey(g.name, l))]);
    commit({ groups: groups.filter((_, i) => i !== idx), checked: seg.checked.filter((k) => !gone.has(k)) });
  };
  const saveDraft = () => {
    if (!draft) return;
    const name = draft.name.trim();
    if (!name || groups.some((g, i) => i !== draft.idx && g.name.toLowerCase() === name.toLowerCase())) return;
    const subs = draft.subs.map((s) => ({ ...s, name: s.name.trim() })).filter((s) => s.name);
    const old = draft.idx >= 0 ? groups[draft.idx] : undefined;
    const oldKeys = new Set(old ? [old.name, ...old.leaves.map((l) => segKey(old.name, l))] : []);
    const added = subs.length ? subs.filter((s) => s.on).map((s) => segKey(name, s.name)) : draft.on ? [name] : [];
    const g: SegmentGroup = { name, leaves: subs.map((s) => s.name), custom: old ? old.custom : true };
    commit({
      groups: draft.idx >= 0 ? groups.map((x, i) => (i === draft.idx ? g : x)) : [...groups, g],
      checked: [...seg.checked.filter((k) => !oldKeys.has(k)), ...added],
    });
    setDraft(null);
  };
  const patchDraft = (p: Partial<Draft>) => setDraft((d) => (d ? { ...d, ...p } : d));
  const revealDraft = React.useCallback((el: HTMLElement | null) => el?.scrollIntoView({ block: "nearest" }), []);

  const q = query.trim().toLowerCase();
  const chips = groups.filter((g) => (g.custom ? types.includes(CUSTOM) : types.includes(g.name))).flatMap((g) => keysOf(g).filter((k) => checked.has(k)).map((k) => ({ g, k })));

  const renderDraft = () =>
    draft && (
      <li key="draft" ref={revealDraft} className="my-1 flex flex-col gap-1 rounded-fx-md bg-surface-sunken px-3 py-2">
        <div className={row}>
          <Icon name="chevron-up" />
          <input
            type="checkbox"
            className={checkbox}
            aria-label="Select category"
            checked={draft.subs.length ? draft.subs.every((s) => s.on) : draft.on}
            onChange={(e) => patchDraft({ on: e.target.checked, subs: draft.subs.map((s) => ({ ...s, on: e.target.checked })) })}
          />
          <CellInput aria-label="Category name" placeholder="Enter Category Name" value={draft.name} onChange={(e) => patchDraft({ name: e.target.value })} className="w-48" />
          {(draft.idx < 0 || groups[draft.idx]?.custom) && <CustomBadge />}
          <span className="ms-auto flex">
            <PlainButton aria-label="Save category" onClick={saveDraft}><Icon name="verified" /></PlainButton>
            <PlainButton aria-label="Discard changes" onClick={() => setDraft(null)}><Icon name="x" /></PlainButton>
          </span>
        </div>
        {draft.subs.map((s, k) => (
          <div key={k} className={cn(row, "ps-6")}>
            <input
              type="checkbox"
              className={checkbox}
              aria-label="Select sub-category"
              checked={s.on}
              onChange={(e) => patchDraft({ subs: draft.subs.map((x, j) => (j === k ? { ...x, on: e.target.checked } : x)) })}
            />
            <CellInput
              aria-label="Sub-category name"
              placeholder="Enter Sub - Category Name"
              value={s.name}
              onChange={(e) => patchDraft({ subs: draft.subs.map((x, j) => (j === k ? { ...x, name: e.target.value } : x)) })}
              className="w-56"
            />
            <PlainButton aria-label="Remove sub-category" onClick={() => patchDraft({ subs: draft.subs.filter((_, j) => j !== k) })}><Icon name="x" /></PlainButton>
          </div>
        ))}
        <button type="button" onClick={() => patchDraft({ subs: [...draft.subs, { name: "", on: draft.on }] })} className="ms-6 inline-flex w-fit items-center gap-2 text-xs font-semibold text-brand-600">
          <Icon name="plus" />
          Add Subcategory
        </button>
      </li>
    );

  const renderGroup = (g: SegmentGroup, gi: number) => {
    if (draft?.idx === gi) return renderDraft();
    const nameHit = !q || g.name.toLowerCase().includes(q);
    const leaves = g.leaves.filter((l) => nameHit || l.toLowerCase().includes(q));
    if (!nameHit && !leaves.length) return null;
    const n = g.leaves.filter((l) => checked.has(segKey(g.name, l))).length;
    const open = !collapsed.has(g.name);
    return (
      <li key={g.name}>
        <div className={row}>
          <button type="button" aria-expanded={open} aria-label={`Toggle ${g.name}`} onClick={() => toggleOpen(g.name)} className="inline-flex">
            <Icon name="chevron-up" className={cn(!open && "rotate-180")} />
          </button>
          <TreeCheck
            label={g.name}
            checked={g.leaves.length ? n === g.leaves.length : checked.has(g.name)}
            indeterminate={g.leaves.length > 0 && (indet.has(g.name) || (n > 0 && n < g.leaves.length))}
            onChange={(v) => setKeys(g.name, keysOf(g), v)}
          />
          {g.custom && <CustomBadge />}
          {/* Every category: sub-categories can be renamed or added to (naming differs by market). Only custom categories can be deleted. */}
          {canEdit && <span className="ms-auto flex">
            <PlainButton aria-label={`Edit ${g.name}`} onClick={() => startEdit(gi)}><Icon name="pencil" /></PlainButton>
            {g.custom && <PlainButton aria-label={`Delete ${g.name}`} onClick={() => removeGroup(gi)}><Icon name="trash" /></PlainButton>}
          </span>}
        </div>
        {open && leaves.length > 0 && (
          <ul className="flex flex-col ps-6">
            {leaves.map((l) => (
              <li key={l} className={row}>
                <span className="inline-block w-4" />
                <TreeCheck label={l} checked={checked.has(segKey(g.name, l))} onChange={(v) => setKeys(g.name, [segKey(g.name, l)], v)} />
              </li>
            ))}
          </ul>
        )}
      </li>
    );
  };

  return (
      <div ref={root} className="contents">
        <div className="flex flex-col gap-1.5">
          <h2 className="mb-1.5 text-xs leading-4 font-bold text-navy-600 ">{extra ? "Extra hierarchy (Revenue Estimation only)" : "Market Segmentation"}</h2>
          <CountryTabs />
          <Field id="f-segment-type" label="Select Type(s)" className="gap-1.5">
            <MultiSelect key={`${cfgKey}|${extra}`} id="f-segment-type" name="segment-type" options={typeOptions} defaultValue={types} onChange={setTypes} />
          </Field>
          {types.length > 1 && (
            <ol aria-label="Segmentation order" className="flex flex-wrap items-center gap-2 text-xs text-ink-800">
              {types.map((t, i) => (
                <li key={t} className="inline-flex items-center gap-1 rounded-fx-md border border-line-200 bg-surface-sunken px-2 py-1">
                  {i + 1}. {t}
                  <PlainButton aria-label={`Move ${t} earlier`} disabled={i === 0} onClick={() => move(i, -1)}><Icon name="chevron-up" /></PlainButton>
                  <PlainButton aria-label={`Move ${t} later`} disabled={i === types.length - 1} onClick={() => move(i, 1)}><Icon name="chevron-up" className="rotate-180" /></PlainButton>
                </li>
              ))}
            </ol>
          )}
          <p className="text-[11px] leading-4 text-ink-500">Pick the segmentation per country and set its priority with the arrows: {extra ? "These levels are added below the Demand hierarchy on Revenue Estimation only." : "Demand and Revenue tables are split in this order."}</p>
        </div>

        <ul aria-label="Selected segments" className="flex flex-wrap gap-2">
          {chips.map(({ g, k }) => (
            <Chip key={k} label={`Remove ${k}`} onRemove={() => setKeys(g.name, [k], false)}>
              {k}
            </Chip>
          ))}
        </ul>

        {tree && <div className="overflow-hidden rounded-fx-md border border-line-200 bg-white shadow-fx-sm">
          <div className="flex h-10 items-center gap-4 border-b border-surface-hover px-4">
            <Icon name="search" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search..."
              aria-label="Search segments"
              className="min-w-0 flex-1 bg-transparent p-0 text-sm placeholder:text-ink-500 focus:outline-none"
            />
            <button type="reset" className="text-sm font-semibold text-ink-900">Reset</button>
          </div>
          <div className="h-[15rem] overflow-y-auto px-4 py-2">
            <ul className="flex flex-col">
              {groups.map((g, i) => !g.custom && types.includes(g.name) && renderGroup(g, i))}
              {types.includes(CUSTOM) && groups.map((g, i) => g.custom && renderGroup(g, i))}
              {draft?.idx === -1 && renderDraft()}
            </ul>
          </div>
          <button
            type="button"
            disabled={draft?.idx === -1 || !canEdit || !types.includes(CUSTOM)}
            title={!canEdit ? CATALOG_LOCK_HINT : types.includes(CUSTOM) ? undefined : "Select the Custom type to add your own categories"}
            onClick={() => setDraft({ idx: -1, name: "", on: false, subs: [] })}
            className="flex w-full items-center gap-2 border-t border-surface-hover bg-surface-sunken px-4 py-3 text-xs font-semibold text-brand-600 disabled:opacity-50"
          >
            <Icon name="plus" />
            Add Custom Category
          </button>
        </div>}

      </div>
  );
}
