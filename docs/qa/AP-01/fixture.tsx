import React, { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { LanguageGate } from "../../../src/components/layout/LanguageGate";
import { LocaleProvider } from "../../../src/lib/i18n/client";
import { localeFromPathname } from "../../../src/lib/i18n/config";
const locale = localeFromPathname(location.pathname);
createRoot(document.getElementById("root")!).render(<StrictMode><LocaleProvider locale={locale}><header><button id="invoker">Fixture control</button></header><main id="main"><h1>Isolated language fixture</h1><a href="#end">Background link</a></main><aside inert id="already-inert">Previously inert</aside><LanguageGate /><footer id="end"><button>Background footer</button></footer></LocaleProvider></StrictMode>);
