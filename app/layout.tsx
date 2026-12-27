import type { Metadata, Viewport } from "next";
import "./styles/fonts.css";
import "./globals.css";
import "./styles/intro.css";
import "./styles/juegos.css";
import "./styles/cajas.css";
import "./styles/nav.css";
import "./styles/personalidad.css";
import "./styles/oficio.css";
import { Header, TabBar } from "@/components/Header";
import { I18nProvider, LangSwitch } from "@/components/I18n";
import { Analytics } from "@/components/Analytics";
import { LocalImport } from "@/components/LocalImport";
import { Avisos } from "@/components/Avisos";
import { OyePortadas } from "@/components/PortadaViajera";
import { Quietas } from "@/components/Quietas";
import { getT } from "@/lib/i18n-server";
import { headers } from "next/headers";
import { BRAND } from "@/lib/brand";
import { cookies } from "next/headers";
import { ACCENT_COOKIE, inkFor, isHex } from "@/lib/accent";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return { metadataBase: new URL(`${proto}://${host}`), title: { default: `${BRAND.name} · ${t.meta.tagline}`, template: `%s · ${BRAND.name}` }, description: t.meta.description,
    applicationName: BRAND.name, appleWebApp: { title: BRAND.short, capable: true }, openGraph: { siteName: BRAND.name, type: "website" } };
}

export const viewport: Viewport = {
  width: "device-width", initialScale: 1, viewportFit: "cover",
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#f2ecdf" }, { media: "(prefers-color-scheme: dark)", color: "#15120f" }],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [{ lang, t }, jar] = await Promise.all([getT(), cookies()]);
  const raw = decodeURIComponent(jar.get(ACCENT_COOKIE)?.value ?? "");
  const accent = isHex(raw) ? raw : null;
  const saved = jar.get("theme")?.value;
  const theme = saved === "noche" || saved === "paper" ? saved : null;
  const accentStyle = accent ? ({ ["--accent" as string]: accent, ["--accent-ink" as string]: inkFor(accent) } as React.CSSProperties) : undefined;
  return (
    <html lang={lang} suppressHydrationWarning style={accentStyle} className={theme === "noche" ? "paper noche" : "paper"}>
      <head>
        {/* Sin elección guardada, el estilo sigue al sistema. Va antes de pintar para que no haya destello claro. */}
        {theme == null && <script dangerouslySetInnerHTML={{ __html: `try{if(matchMedia("(prefers-color-scheme: dark)").matches)document.documentElement.classList.add("noche")}catch(e){}` }} />}
        {/* Tipografías propias (sin Google): se precargan las dos que se ven nada más entrar */}
        <link rel="preload" href="/fonts/Fraunces-basica-706dec.woff2" as="font" type="font/woff2" crossOrigin="" />
        <link rel="preload" href="/fonts/Figtree-latin-dab710.woff2" as="font" type="font/woff2" crossOrigin="" />
      </head>
      <body>
        <a className="skip" href="#contenido">{t.nav.skip}</a>
        <I18nProvider lang={lang}>
          <Header />
          <main id="contenido" tabIndex={-1}>{children}</main>
          <TabBar />
          <Analytics />
          <LocalImport />
          <Avisos />
          <OyePortadas />
          <Quietas />
          <footer className="wrap site-foot">
            <div className="foot-row">
              <span>{t.footer.beta}</span><a href="/privacidad">{t.footer.privacy}</a><a href="/terminos">{t.footer.terms}</a><a href="/cookies">{t.footer.cookies}</a><a href="/aviso-legal">{t.footer.legal}</a>
              <span style={{ marginLeft: "auto" }}><LangSwitch /></span>
            </div>
            {/* Logo gigante a puntos de trama (idea de «Halftone Wordmark Footer» de 21st.dev) */}
            <div className="foot-word" aria-hidden="true">Rela</div>
          </footer>
        </I18nProvider>
      </body>
    </html>
  );
}
