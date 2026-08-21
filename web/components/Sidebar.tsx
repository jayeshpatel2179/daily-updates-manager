"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconGrid, IconUsers, IconLogout } from "./icons";

const NAV = [
  { href: "/dashboard", label: "Dashboard", Icon: IconGrid },
  { href: "/employees", label: "Employees", Icon: IconUsers },
];

export default function Sidebar() {
  const pathname = usePathname();

  async function logout() {
    await fetch("/api/logout", { method: "POST" });
    window.location.href = "/login";
  }

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <span className="brand-mark">DC</span>
        <span className="brand-name">Daily Check-in</span>
      </div>

      <nav className="sidebar-nav">
        {NAV.map(({ href, label, Icon }) => (
          <Link key={href} href={href} className={`sidebar-link${pathname === href ? " active" : ""}`}>
            <Icon />
            <span>{label}</span>
          </Link>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="user-chip">
          <span className="avatar">A</span>
          <span className="user-chip-name">admin</span>
        </div>
        <button className="icon-btn" onClick={logout} title="Log out" aria-label="Log out">
          <IconLogout size={16} />
        </button>
      </div>
    </aside>
  );
}
