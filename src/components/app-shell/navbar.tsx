import Link from "next/link";
import type { ComponentPropsWithoutRef, ReactNode } from "react";

import { cn } from "@/lib/cn";

export interface NavbarItem {
  href: string;
  label: string;
  active?: boolean;
}

export interface NavbarProps extends ComponentPropsWithoutRef<"header"> {
  brandHref?: string;
  brandLabel?: string;
  brandMark?: ReactNode;
  items?: NavbarItem[];
}

export function Navbar({
  brandHref = "/",
  brandLabel = "devroast",
  brandMark = ">",
  className,
  items = [],
  ...props
}: NavbarProps) {
  return (
    <header
      className={cn(
        "border-b border-[#2A2A2A] bg-[#0A0A0A] text-[#FAFAFA]",
        className,
      )}
      {...props}
    >
      <nav
        aria-label="Primary"
        className="flex h-14 items-center gap-4 px-6 [font-family:var(--font-jetbrains-mono)]"
      >
        <Link className="inline-flex items-center gap-2" href={brandHref}>
          <span className="text-xl font-bold text-[#10B981]">{brandMark}</span>
          <span className="text-lg font-medium text-[#FAFAFA]">
            {brandLabel}
          </span>
        </Link>

        <div className="ml-auto flex items-center gap-6">
          {items.map((item) => (
            <Link
              aria-current={item.active ? "page" : undefined}
              className={cn(
                "text-[13px] font-normal transition-colors duration-150 ease-out",
                item.active
                  ? "text-[#FAFAFA]"
                  : "text-[#6B7280] hover:text-[#FAFAFA]",
              )}
              href={item.href}
              key={item.href}
            >
              {item.label}
            </Link>
          ))}
        </div>
      </nav>
    </header>
  );
}
