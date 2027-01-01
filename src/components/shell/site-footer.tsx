import Link from "next/link";

import { Logo } from "@/components/shared/logo";

export function SiteFooter() {
  return (
    <footer className="border-t border-[var(--line)] bg-[var(--elevated)]/60">
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="space-y-3">
          <Logo />
          <p className="max-w-xs text-sm leading-relaxed text-muted">
            A quiet, private place for two people to write their story — one page, one memory, one letter at a time.
          </p>
          <p className="hand text-sm text-rose-500">Two hearts. One story. Endless memories.</p>
        </div>
        <FooterColumn
          title="App"
          links={[
            { href: "/register", label: "Create an account" },
            { href: "/login", label: "Sign in" },
            { href: "/#features", label: "Features" },
            { href: "/#install", label: "Install as an app" },
          ]}
        />
        <FooterColumn
          title="Trust"
          links={[
            { href: "/privacy", label: "Privacy policy" },
            { href: "/terms", label: "Terms of use" },
            { href: "/#privacy", label: "How we protect you" },
            { href: "/about", label: "About Between Us" },
          ]}
        />
        <div className="space-y-3 text-sm text-muted">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink/60">Support</p>
          <p>Questions, data export or account deletion: write to us from Settings → Support inside your account.</p>
        </div>
      </div>
      <div className="border-t border-[var(--line)] py-5 text-center text-xs text-muted">
        © {new Date().getFullYear()} Between Us · Built for two, never for an audience.
      </div>
    </footer>
  );
}

function FooterColumn({ title, links }: { title: string; links: Array<{ href: string; label: string }> }) {
  return (
    <div className="space-y-3 text-sm">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink/60">{title}</p>
      <ul className="space-y-2">
        {links.map((link) => (
          <li key={link.href}>
            <Link href={link.href} className="text-muted transition-colors hover:text-deeprose">
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
