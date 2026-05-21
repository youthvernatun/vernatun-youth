"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useAuthStore } from "@/lib/auth-store";
import { useAuthHydrated } from "@/lib/use-auth-hydrated";
import { BrandLogo } from "@/components/BrandLogo";

const links = [
    { href: "/home", label: "Գլխավոր" },
    { href: "/news", label: "Լուրեր" },
    { href: "/events", label: "Միջոցառումներ" },
    { href: "/messenger", label: "Մեսենջեր" },
    { href: "/feedback", label: "Հետադարձ կապ" },
    { href: "/about", label: "Մեր մասին" },
    { href: "/profile", label: "Անձնական էջ" },
] as const;

function navLinkClass(active: boolean): string {
    if (active) {
        return "text-brand-orange border-b-2 border-brand-orange pb-0.5";
    }
    return "text-brand-cream/80 hover:text-brand-orange border-b-2 border-transparent pb-0.5 transition-colors";
}

function mobileNavLinkClass(active: boolean): string {
    if (active) {
        return "block rounded-lg bg-brand-orange/15 px-3 py-2 text-brand-orange";
    }
    return "block rounded-lg px-3 py-2 text-brand-cream/90 transition hover:bg-brand-elevated hover:text-brand-orange";
}

export function Nav(): React.ReactElement {
    const pathname = usePathname();
    const authHydrated = useAuthHydrated();
    const token = useAuthStore((s) => s.token);
    const user = useAuthStore((s) => s.user);
    const logout = useAuthStore((s) => s.logout);
    const [menuOpen, setMenuOpen] = useState<boolean>(false);

    const sessionToken = authHydrated ? token : null;
    const sessionUser = authHydrated ? user : null;

    const closeMenu = (): void => {
        setMenuOpen(false);
    };

    const authLinks =
        sessionToken === null ? (
            <>
                <Link href="/login" className={navLinkClass(pathname === "/login")} onClick={closeMenu}>
                    Մուտք
                </Link>
                <Link href="/register" className={navLinkClass(pathname === "/register")} onClick={closeMenu}>
                    Գրանցում
                </Link>
            </>
        ) : (
            <>
                {links.map((l) => (
                    <Link key={l.href} href={l.href} className={navLinkClass(pathname === l.href)} onClick={closeMenu}>
                        {l.label}
                    </Link>
                ))}
                {sessionUser?.role === "ADMIN" ? (
                    <Link
                        href="/admin"
                        onClick={closeMenu}
                        className={
                            pathname === "/admin"
                                ? "rounded-md bg-brand-orange px-2 py-1 text-brand-navy"
                                : "rounded-md border border-brand-orange/70 px-2 py-1 text-brand-orange transition hover:bg-brand-orange/15"
                        }
                    >
                        Կառավարում
                    </Link>
                ) : null}
                <button
                    type="button"
                    onClick={() => {
                        logout();
                        closeMenu();
                    }}
                    className="btn-ghost !border-brand-border !text-brand-muted hover:!text-brand-cream"
                >
                    Դուրս գալ
                </button>
            </>
        );

    const mobileAuthLinks =
        sessionToken === null ? (
            <>
                <Link
                    href="/login"
                    className={mobileNavLinkClass(pathname === "/login")}
                    onClick={closeMenu}
                >
                    Մուտք
                </Link>
                <Link
                    href="/register"
                    className={mobileNavLinkClass(pathname === "/register")}
                    onClick={closeMenu}
                >
                    Գրանցում
                </Link>
            </>
        ) : (
            <>
                {links.map((l) => (
                    <Link
                        key={l.href}
                        href={l.href}
                        className={mobileNavLinkClass(pathname === l.href)}
                        onClick={closeMenu}
                    >
                        {l.label}
                    </Link>
                ))}
                {sessionUser?.role === "ADMIN" ? (
                    <Link
                        href="/admin"
                        onClick={closeMenu}
                        className={
                            pathname === "/admin"
                                ? "block rounded-lg bg-brand-orange px-3 py-2 font-semibold text-brand-navy"
                                : mobileNavLinkClass(false)
                        }
                    >
                        Կառավարում
                    </Link>
                ) : null}
                <button
                    type="button"
                    onClick={() => {
                        logout();
                        closeMenu();
                    }}
                    className="btn-ghost mt-1 w-full !border-brand-border !text-brand-muted hover:!text-brand-cream"
                >
                    Դուրս գալ
                </button>
            </>
        );

    return (
        <header className="sticky top-0 z-50 border-b border-brand-border bg-brand-navy/95 shadow-brand backdrop-blur-md">
            <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 md:px-6">
                <BrandLogo size="sm" />
                <button
                    type="button"
                    className="inline-flex items-center justify-center rounded-lg border border-brand-border px-3 py-2 text-sm font-semibold text-brand-cream md:hidden"
                    aria-expanded={menuOpen}
                    aria-controls="mobile-nav"
                    onClick={() => {
                        setMenuOpen((open: boolean) => !open);
                    }}
                >
                    {menuOpen ? "Փակել" : "Մենյու"}
                </button>
                <nav className="hidden max-w-full flex-wrap items-center gap-x-4 gap-y-2 text-sm font-semibold tracking-wide md:flex md:gap-x-5">
                    {authLinks}
                </nav>
            </div>
            {menuOpen ? (
                <nav
                    id="mobile-nav"
                    className="border-t border-brand-border px-4 py-3 md:hidden"
                >
                    <div className="flex flex-col gap-1 text-sm font-semibold">{mobileAuthLinks}</div>
                </nav>
            ) : null}
        </header>
    );
}
