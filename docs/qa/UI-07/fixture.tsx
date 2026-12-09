import React from "react";
import { createRoot } from "react-dom/client";
import { CheckoutView } from "../../../src/views/CheckoutView";
import { LocaleProvider } from "../../../src/lib/i18n/client";
import "../../../src/app/globals.css";
const locale=new URLSearchParams(location.search).get("locale")==="sw"?"sw":"en";
createRoot(document.getElementById("root")!).render(<LocaleProvider locale={locale}><CheckoutView zones={[{slug:"fixture-zone",name:"Fixture zone",feeTzs:0,freeDelivery:true}]} /></LocaleProvider>);
