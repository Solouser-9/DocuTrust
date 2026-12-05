"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Logo from "./Logo";

const NAV = [
    { href: "/#verify", id: "verify", label: "Verify" },
    { href: "/#how", id: "how", label: "How it works" },
    { href: "/#trust", id: "trust", label: "Trust" },
];

function SunIcon() {
    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-[18px] w-[18px]"
            aria-hidden="true"
        >
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
        </svg>
    );
}

function MoonIcon() {
    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-[18px] w-[18px]"
            aria-hidden="true"
        >
            <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
        </svg>
    );
}

function MenuIcon() {
    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            className="h-5 w-5"
            aria-hidden="true"
        >
            <path d="M4 6h16M4 12h16M4 18h16" />
        </svg>
    );
}

function CloseIcon() {
    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            className="h-5 w-5"
            aria-hidden="true"
        >
            <path d="M18 6 6 18M6 6l12 12" />
        </svg>
    );
}

// Fixed header: seal mark + wordmark, section nav with current-section state,
// theme toggle persisted to localStorage, primary action. It settles onto a
// translucent paper bar once the page scrolls.
export default function SiteHeader() {
    const [scrolled, setScrolled] = useState(false);
    const [active, setActive] = useState("");
    const [open, setOpen] = useState(false);
    const [mounted, setMounted] = useState(false);
    const [isDark, setIsDark] = useState(false);

    useEffect(() => {
        setMounted(true);
        setIsDark(document.documentElement.classList.contains("dark"));
        const onScroll = () => setScrolled(window.scrollY > 8);
        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => window.removeEventListener("scroll", onScroll);
    }, []);

    useEffect(() => {
        const sections = NAV.map((item) => document.getElementById(item.id)).filter(Boolean);
        if (!sections.length) return undefined;
        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) setActive(entry.target.id);
                });
            },
            { rootMargin: "-45% 0px -50% 0px" }
        );
        sections.forEach((section) => observer.observe(section));
        return () => observer.disconnect();
    }, []);

    const toggleTheme = () => {
        const next = !isDark;
        setIsDark(next);
        document.documentElement.classList.toggle("dark", next);
        try {
            localStorage.setItem("docutrust-theme", next ? "dark" : "light");
        } catch {
            // Storage can be unavailable (private mode); the toggle still works live.
        }
    };

    return (
        <header
            className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
                scrolled || open
                    ? "border-b border-line bg-parchment/85 shadow-warm backdrop-blur-md"
                    : "border-b border-transparent bg-transparent"
            }`}
        >
            <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
                <Link href="/" className="group flex shrink-0 items-center gap-2.5" aria-label="DocuTrust home">
                    <Logo size={30} className="transition-transform duration-300 group-hover:-rotate-6" />
                    <span className="font-display text-lg font-bold tracking-tight">DocuTrust</span>
                </Link>

                <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
                    {NAV.map((item) => (
                        <Link
                            key={item.id}
                            href={item.href}
                            aria-current={active === item.id ? "true" : undefined}
                            className={`rounded-chip px-3.5 py-2 text-sm font-semibold transition-colors ${
                                active === item.id ? "bg-cream text-ink" : "text-muted hover:bg-cream/70 hover:text-ink"
                            }`}
                        >
                            {item.label}
                        </Link>
                    ))}
                </nav>

                <div className="flex items-center gap-2">
                    <button
                        suppressHydrationWarning
                        type="button"
                        onClick={toggleTheme}
                        aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
                        aria-pressed={isDark}
                        className="flex h-9 w-9 items-center justify-center rounded-chip border border-line bg-paper text-muted transition hover:border-seal hover:text-seal-text active:scale-90"
                    >
                        {mounted ? (isDark ? <SunIcon /> : <MoonIcon />) : <span className="h-[18px] w-[18px]" />}
                    </button>
                    <Link
                        href="/#verify"
                        className="hidden rounded-chip bg-seal px-4 py-2 text-sm font-bold text-ink shadow-warm transition hover:brightness-105 active:scale-95 sm:inline-flex"
                    >
                        Verify a document
                    </Link>
                    <button
                        suppressHydrationWarning
                        type="button"
                        onClick={() => setOpen((v) => !v)}
                        aria-expanded={open}
                        aria-label={open ? "Close menu" : "Open menu"}
                        className="flex h-9 w-9 items-center justify-center rounded-chip border border-line bg-paper text-ink transition hover:border-seal active:scale-90 md:hidden"
                    >
                        {open ? <CloseIcon /> : <MenuIcon />}
                    </button>
                </div>
            </div>

            {open ? (
                <nav
                    className="border-t border-line bg-parchment/95 px-4 pb-4 pt-2 backdrop-blur-md md:hidden"
                    aria-label="Mobile"
                >
                    {NAV.map((item) => (
                        <Link
                            key={item.id}
                            href={item.href}
                            onClick={() => setOpen(false)}
                            className={`block rounded-input px-3 py-2.5 text-sm font-semibold transition-colors ${
                                active === item.id ? "bg-cream text-ink" : "text-muted hover:bg-cream hover:text-ink"
                            }`}
                        >
                            {item.label}
                        </Link>
                    ))}
                </nav>
            ) : null}
        </header>
    );
}