import React, { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import { LanguageGate } from "../../../src/components/layout/LanguageGate";
import { LocaleProvider } from "../../../src/lib/i18n/client";
import { localeFromPathname } from "../../../src/lib/i18n/config";

const locale = localeFromPathname(location.pathname);
function Fixture() {
  const [mounted, setMounted] = useState(!new URLSearchParams(location.search).has("manual"));
  return <LocaleProvider locale={locale}>
    <header><button id="invoker" onClick={() => setMounted(true)}>Fixture control</button></header>
    <main id="main"><h1>Isolated language fixture</h1><a href="#end">Background link</a></main>
    <aside inert id="already-inert">Previously inert</aside>
    {mounted && <LanguageGate />}
    <footer id="end"><button>Background footer</button></footer>
  </LocaleProvider>;
}
const root = createRoot(document.getElementById("root")!);
Object.assign(window, { unmountFixture: () => root.unmount() });
root.render(<StrictMode><Fixture /></StrictMode>);
