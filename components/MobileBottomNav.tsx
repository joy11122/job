"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/", label: "Home", icon: "⌂" },
  { href: "/nearby", label: "Nearby", icon: "📍" },
  { href: "/applications", label: "Applications", icon: "📄" },
  { href: "/saved-jobs", label: "Saved", icon: "♡" },
  { href: "/profile", label: "Profile", icon: "◍" },
];

export default function MobileBottomNav() {
  const pathname = usePathname();
  return (
    <nav
      className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t bg-[var(--paper)]"
      style={{ borderColor: "var(--line)" }}
      aria-label="Primary"
    >
      <ul className="grid grid-cols-5">
        {ITEMS.map((item) => {
          const active = pathname === item.href;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                className="flex flex-col items-center justify-center gap-0.5 py-2 text-[11px]"
                style={{ color: active ? "var(--signal)" : "#6b6b64" }}
              >
                <span className="text-base leading-none" aria-hidden>
                  {item.icon}
                </span>
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
