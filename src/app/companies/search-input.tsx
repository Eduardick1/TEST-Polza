"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

interface SearchInputProps {
  readonly initialValue: string;
  readonly initialQuery: string;
}

/** Optional URL-only enhancement; the surrounding GET form works without JS. */
export function SearchInput({ initialValue, initialQuery }: SearchInputProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [value, setValue] = useState(initialValue);

  useEffect(() => {
    setValue(initialValue);
  }, [initialValue]);

  useEffect(() => {
    if (value === initialValue) {
      return;
    }

    const timer = window.setTimeout(() => {
      const params = new URLSearchParams(initialQuery);
      const normalized = value.trim();

      if (normalized.length > 0) {
        params.set("search", normalized);
      } else {
        params.delete("search");
      }

      params.delete("page");
      const query = params.toString();
      router.replace(query.length > 0 ? `${pathname}?${query}` : pathname);
    }, 350);

    return () => window.clearTimeout(timer);
  }, [initialQuery, initialValue, pathname, router, value]);

  return (
    <input
      className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-slate-500 focus:ring-2 focus:ring-slate-200"
      id="company-search"
      name="search"
      onChange={(event) => setValue(event.target.value)}
      placeholder="Например, Медиа"
      type="search"
      value={value}
    />
  );
}
