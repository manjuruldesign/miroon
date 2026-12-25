"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

type Ctx = { open: boolean; setOpen: (v: boolean) => void };
const SearchCtx = createContext<Ctx>({ open: false, setOpen: () => {} });

export const useNavbarSearch = () => useContext(SearchCtx);

/** The main navbar row. Holds the "search open" state so the field can take the menus' place (Figma 4470:26188). */
export function NavbarRow({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <SearchCtx.Provider value={{ open, setOpen }}>
      <div
        data-search-open={open || undefined}
        className="group/nav relative flex w-full items-center justify-between border-b border-[#f3f3f4] bg-white px-5 py-3 md:px-10 lg:px-20 lg:py-4"
      >
        {children}
      </div>
    </SearchCtx.Provider>
  );
}

/** Hides its children while the search field is open (the category menus). */
export function HideWhileSearching({ children }: { children: ReactNode }) {
  const { open } = useNavbarSearch();
  return open ? null : <>{children}</>;
}
