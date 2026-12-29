"use client";

import { useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { useAuth } from "@/lib/auth";
import Brand from "./Brand";
import Appearance from "./Appearance";

export default function WorkspaceBar() {
  const { user, logout } = useAuth();
  const path = usePathname();
  const router = useRouter();
  const menu = useRef<HTMLDetailsElement>(null);
  const vendor = user?.vendor_id ? "/vendor/" + user.vendor_id : "";
  const dashboard = user?.role === "admin" ? "/admin/dashboard" :
    user?.lender_id ? "/lender/" + user.lender_id + "/dashboard" :
    vendor ? vendor + "/dashboard" : "/kyc";
  const links = user ? [
    ["Overview", dashboard],
    ...(vendor ? [["Invoices", vendor + "/invoices"], ["Repayments", vendor + "/repayments"],
      ["Negotiations", vendor + "/negotiations"], ["Profile", vendor], ["Verification", vendor + "/verify"]] : []),
    ...(user.role === "admin" ? [["Vendors", "/vendor/list"]] : []),
    ["Marketplace", "/marketplace"], ["Messages", "/chat"], ["AI tools", "/tools"],
  ] : process.env.NEXT_PUBLIC_DEMO === "1" ? [["Sign in", "/login"]] : [["Sign in", "/login"], ["Register", "/register"]];
  const close = () => { if (menu.current) menu.current.open = false; };
  const item = ([label, href]: string[]) => <Link key={label} href={href}
    aria-current={path === href ? "page" : undefined} onClick={close}>{label}</Link>;
  return <div className="bar">
    <div className="barInner">
      <Brand />
      <nav aria-label="Main">{links.filter(([label]) => label !== "Verification").map(item)}</nav>
      <details className={user ? "signedIn" : "guest"} ref={menu} onKeyDown={e => { if (e.key === "Escape") close(); }}
        onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) close(); }}>
        <summary>{user ? user.role : "Menu"} <ChevronDown size={14}/></summary>
        <div className="accountMenu">{links.map(item)}
          {user && <button onClick={() => {close(); logout(); router.replace("/");}}>Sign out</button>}
        </div>
      </details>
      <Appearance />
    </div>
  </div>;
}
