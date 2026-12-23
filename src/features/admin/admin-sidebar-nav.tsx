"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navigationItems = [
  {
    label: "Overview",
    href: "/admin",
  },
  {
    label: "Question bank",
    href: "/admin/questions",
  },
  {
    label: "Test management",
    href: "/admin/tests",
  },
];

export default function AdminSidebarNav() {
  const pathname = usePathname();

  return (
    <nav className="mt-7 flex gap-2 overflow-x-auto lg:flex-col">
      {navigationItems.map((item) => {
        const isActive =
          item.href === "/admin"
            ? pathname === "/admin"
            : pathname === item.href || pathname.startsWith(`${item.href}/`);

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className={`rounded-xl px-4 py-3 text-sm transition ${
              isActive
                ? "bg-white/10 font-semibold text-accent"
                : "font-medium text-white/70 hover:bg-white/10 hover:text-white"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
