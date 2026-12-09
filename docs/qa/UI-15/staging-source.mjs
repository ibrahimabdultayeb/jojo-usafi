import fs from "node:fs";
import {execFileSync} from "node:child_process";
const paths=["src/components/layout/Header.tsx","src/components/ui/LoadingLink.tsx","src/components/ui/NavigationFeedback.tsx","src/lib/cart.tsx","src/components/cart/CartDrawer.tsx","src/components/layout/MobileDock.tsx","src/components/product/AddToCartControl.tsx","src/views/StorefrontLayout.tsx","src/components/ui/Spinner.tsx"];
fs.writeFileSync("docs/qa/UI-15/staging-cart.diff",execFileSync("git",["diff","83a5ca5f2b4c99d6804ba84213a300d8b71065bf","HEAD","--",...paths],{encoding:"utf8"}));
