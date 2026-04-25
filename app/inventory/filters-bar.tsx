"use client";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search } from "lucide-react";

export function InventoryFiltersBar({
  currentStatus,
  currentMake,
  currentFormFactor,
  currentSearch,
  statusOptions,
  makeOptions,
  formFactorOptions,
}: {
  currentStatus: string;
  currentMake: string;
  currentFormFactor: string;
  currentSearch: string;
  statusOptions: { value: string; label: string }[];
  makeOptions: string[];
  formFactorOptions: { value: string; label: string }[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [search, setSearch] = useState(currentSearch);
  const searchRef = useRef<HTMLInputElement>(null);

  // Keyboard shortcut: "/" focuses search, "n" opens new-purchase
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "/" && !isEditable(e.target)) {
        e.preventDefault();
        searchRef.current?.focus();
      } else if (e.key === "n" && !e.metaKey && !e.ctrlKey && !isEditable(e.target)) {
        e.preventDefault();
        router.push("/purchases/new");
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [router]);

  function updateParam(name: string, value: string | null) {
    const params = new URLSearchParams(sp.toString());
    if (!value || value === "__all__") params.delete(name);
    else params.set(name, value);
    router.replace(`${pathname}?${params.toString()}`);
  }

  function submitSearch() {
    updateParam("search", search.trim());
  }

  return (
    <div className="flex flex-wrap items-center gap-2 mt-2 border-b pb-4">
      <div className="relative flex-1 min-w-[200px] max-w-md">
        <Search className="h-4 w-4 absolute left-2.5 top-2.5 text-slate-400" />
        <Input
          ref={searchRef}
          className="pl-8"
          placeholder="Search serial or model…  (press /)"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") submitSearch();
          }}
          onBlur={submitSearch}
        />
      </div>
      <FilterSelect
        label="All statuses"
        value={currentStatus}
        onChange={(v) => updateParam("status", v)}
        options={statusOptions}
      />
      <FilterSelect
        label="All makes"
        value={currentMake}
        onChange={(v) => updateParam("make", v)}
        options={makeOptions.map((m) => ({ value: m, label: m }))}
      />
      <FilterSelect
        label="All form factors"
        value={currentFormFactor}
        onChange={(v) => updateParam("formFactor", v)}
        options={formFactorOptions}
      />
    </div>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string | null) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <Select value={value || "__all__"} onValueChange={onChange}>
      <SelectTrigger className="w-fit min-w-[140px]">
        <SelectValue placeholder={label} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="__all__">{label}</SelectItem>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function isEditable(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    target.isContentEditable
  );
}
