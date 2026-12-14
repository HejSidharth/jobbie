import { Building2, ChevronDown, X } from "lucide-react";
import { Popover } from "radix-ui";
import { useState } from "react";

type Props = {
  options: string[];
  selected: string[];
  onChange: (names: string[]) => void;
};

export function CompanyPicker({ options, selected, onChange }: Props) {
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(50);
  const matches = options.filter(name => name.toLowerCase().includes(query.trim().toLowerCase()));
  function remove(name: string) {
    onChange(selected.filter(item => item !== name));
  }
  return (
    <>
      <Popover.Root onOpenChange={() => { setQuery(""); setLimit(50); }}>
        <Popover.Trigger className="inline-flex items-center gap-2 rounded-xl border bg-card px-3 h-10 text-sm font-medium hover:bg-muted">
          <Building2 size={16} />
          {selected.length ? `Companies (${selected.length})` : "All companies"}
          <ChevronDown size={14} />
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content align="start" sideOffset={6} collisionPadding={12} aria-label="Companies"
            className="z-50 flex max-h-[var(--radix-popover-content-available-height)] w-80 max-w-[90vw] flex-col rounded-2xl border bg-popover p-3 text-sm text-popover-foreground shadow-xl">
            <input type="search" aria-label="Find companies" placeholder="Find companies" value={query}
              onChange={event => { setQuery(event.target.value); setLimit(50); }}
              className="w-full rounded-lg border bg-background px-3 py-2" />
            <div className="mt-2 max-h-64 overflow-y-auto">
              {matches.slice(0, limit).map(name => (
                <label key={name} className="flex cursor-pointer items-center gap-3 rounded-lg p-2 hover:bg-muted">
                  <input type="checkbox" checked={selected.includes(name)}
                    onChange={event => event.target.checked ? onChange([...selected, name]) : remove(name)} />
                  {name}
                </label>
              ))}
              {!matches.length && <p className="p-3 text-muted-foreground">No matching companies</p>}
              {matches.length > limit && <button className="p-2 underline" onClick={() => setLimit(limit + 50)}>Show more</button>}
            </div>
            <div className="flex justify-between border-t pt-2">
              <button disabled={!selected.length} className="disabled:opacity-50" onClick={() => onChange([])}>Clear companies</button>
              <Popover.Close className="rounded-lg bg-foreground px-3 py-1 text-background">Done</Popover.Close>
            </div>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
      {selected.map(name => (
        <button key={name} aria-label={`Remove ${name}`} onClick={() => remove(name)}
          className="inline-flex items-center gap-2 rounded-full bg-muted px-3 py-2 text-xs font-medium">
          {name}<X size={14} />
        </button>
      ))}
    </>
  );
}
