import { notFound } from "next/navigation";
import { Cinzel, Crimson_Pro, Source_Sans_3 } from "next/font/google";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { SiteHeader } from "@/components/SiteHeader";

const title = Cinzel({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-title",
  display: "swap",
});

const ui = Source_Sans_3({
  subsets: ["latin"],
  variable: "--font-ui",
  display: "swap",
});

const read = Crimson_Pro({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-read",
  display: "swap",
});

type Props = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);
  const messages = await getMessages();
  const meta = await getTranslations("meta");

  return (
    <html
      lang={locale}
      className={`${title.variable} ${ui.variable} ${read.variable}`}
    >
      <body className="flex min-h-screen flex-col">
        <NextIntlClientProvider messages={messages}>
          <SiteHeader />
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:py-10">
            {children}
          </main>
          <footer className="border-t border-[var(--border)] py-6 text-center text-xs text-[var(--muted)]">
            <span className="font-display tracking-wider">{meta("title")}</span>
            <span className="mx-2 text-[var(--gold)]">◆</span>
            {meta("description")}
            <p className="mx-auto mt-2 max-w-3xl px-4 text-[0.7rem]">{meta("srdNotice")}</p>
          </footer>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
