import Link from "next/link";
import { BRAND } from "@/lib/brand";
import { NoteMark } from "./Logo";
import { MenuButton } from "./MenuButton";
import { Avatar } from "./Avatar";
import { LangSwitch } from "./I18n";
import { AccentPicker } from "./AccentPicker";
import { cookies } from "next/headers";
import { after } from "next/server";
import { ACCENT_COOKIE, DEFAULT_ACCENT } from "@/lib/accent";
import { NavLinks } from "./NavLinks";
import { getViewer } from "@/lib/auth";
import { getT } from "@/lib/i18n-server";
import { unreadCount } from "@/lib/messages";
import { unreadNotifs } from "@/lib/community";

const I = {
  home: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z" strokeLinejoin="round" /></svg>,
  search: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" strokeLinecap="round" /></svg>,
  friends: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c1-3.5 3.5-5.5 6.5-5.5s5.5 2 6.5 5.5" /><circle cx="17" cy="9" r="2.8" /><path d="M16 14.6c2.8-.3 4.8 1.4 5.6 4.4" /></svg>,
  dm: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 5h16v11H9l-5 4z" strokeLinejoin="round" /></svg>,
  play: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M7 8h10a4 4 0 0 1 4 4v1.5a3.5 3.5 0 0 1-6.3 2.1L14 14.5h-4l-.7 1.1A3.5 3.5 0 0 1 3 13.5V12a4 4 0 0 1 4-4z" strokeLinejoin="round" /><path d="M8 10.5v3M6.5 12h3" strokeLinecap="round" /><circle cx="16" cy="11.2" r=".9" fill="currentColor" stroke="none" /><circle cx="17.6" cy="13" r=".9" fill="currentColor" stroke="none" /></svg>,
  me: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></svg>,
};

export async function Header() {
  const [{ sb, user, profile }, { t, lang }] = await Promise.all([getViewer(), getT()]);
  // El último idioma con el que se ha usado Rela es el de los avisos al móvil y los correos. Solo se escribe cuando cambia.
  if (sb && user && profile && "lang" in profile && profile.lang !== lang) after(async () => { await sb.from("profiles").update({ lang }).eq("id", user.id); });
  const [unread, notifs] = sb && user ? await Promise.all([unreadCount(sb, user.id), unreadNotifs(sb, user.id)]) : [0, 0];
  const items = [
    { href: "/", label: t.nav.home },
    { href: "/buscar", label: t.nav.explore },
    { href: "/amigos", label: t.nav.friends },
    ...(user ? [{ href: "/mensajes", label: t.dm.nav, badge: unread }] : []),
    { href: "/jugar", label: t.play.nav },
    { href: "/pro", label: t.pro.nav },
  ];
  return (
    <header className="top">
      <div className="wrap">
        <div className="bar">
          <MenuButton me={user && profile ? { handle: profile.handle, name: profile.name, avatar_url: profile.avatar_url, accent: profile.accent } : null} unread={unread} notifs={notifs} />
          <Link className="logo" href="/" aria-label={t.nav.homeLabel}><NoteMark size={34} /><span className="wordmark">{BRAND.short.toLowerCase()}<small className="logo-sub">{BRAND.sub.toLowerCase()}</small></span></Link>
          <nav className="nav" aria-label={t.nav.main}><NavLinks items={items} className="nav-link" /></nav>
          <form className="search" action="/buscar" role="search">
            {I.search}
            <input name="q" type="search" placeholder={t.nav.searchPh} aria-label={t.nav.searchLabel} autoComplete="off" />
          </form>
          {user && (
            <Link href="/avisos" className="bell" aria-label={notifs ? `${t.grow.notifs}: ${notifs}` : t.grow.notifs}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15z" strokeLinejoin="round" /><path d="M10 20.5a2.2 2.2 0 0 0 4 0" strokeLinecap="round" /></svg>
              {notifs > 0 && <span className="badge-n">{notifs > 9 ? "9+" : notifs}</span>}
            </Link>
          )}
          <AccentPicker initial={decodeURIComponent((await cookies()).get(ACCENT_COOKIE)?.value ?? DEFAULT_ACCENT)} />
          <LangSwitch />
          {user ? (
            <Link href="/perfil" className="me-chip" aria-label={t.nav.myProfile}><Avatar p={profile} size={36} ring /></Link>
          ) : (
            <Link href="/entrar" className="btn primary sm enter-btn">{t.nav.enter}</Link>
          )}
        </div>
      </div>
    </header>
  );
}

export async function TabBar() {
  const [{ sb, user }, { t }] = await Promise.all([getViewer(), getT()]);
  const unread = sb && user ? await unreadCount(sb, user.id) : 0;
  const items = [
    { href: "/", label: t.nav.home, icon: I.home },
    { href: "/buscar", label: t.nav.search, icon: I.search },
    { href: "/jugar", label: t.play.nav, icon: I.play },
    { href: "/amigos", label: t.nav.friends, icon: I.friends },
    ...(user ? [{ href: "/mensajes", label: t.dm.nav, icon: I.dm, badge: unread }] : []),
    { href: user ? "/perfil" : "/entrar", label: user ? t.nav.profile : t.nav.enter, icon: I.me },
  ];
  return <nav className="tabs" aria-label={t.nav.tabs}><NavLinks items={items} className="tab" /></nav>;
}
