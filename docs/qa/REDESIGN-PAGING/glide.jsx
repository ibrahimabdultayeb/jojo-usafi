// Isolated sample. Real paging, storefront styles and local pack shots with stand-ins for the bars, route and catalogue.
import { Suspense, use, useLayoutEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { ShowroomMotion } from "@/components/layout/ShowroomMotion";
import { ShopPaging } from "@/components/shop/paging/ShopPaging";
import { shopPreferences } from "@/components/shop/paging/preferences";
import { pageRange } from "@/lib/pagination";
import "@/app/globals.css";
import "@/app/shop-tokens.css";
import "@/views/showroom.css";
import "@/components/layout/mobile-navigation.css";
import "@/components/shop/shop.css";
import multix from "../../../public/showroom/cutouts/multix-5l-180.webp?inline";
import quack from "../../../public/showroom/cutouts/quack-750ml-180.webp?inline";
import styles from "@/app/dev/shop-paging/sample.module.css";

function request(url = location.href) {
  const params = new URL(url, location.href).searchParams;
  const cookies = Object.fromEntries(document.cookie.split("; ").map(pair => pair.split("=")));
  const preferences = shopPreferences(String(innerWidth), name => cookies[name], params.get("per"));
  const perPage = preferences.perPage;
  return { preferences, position: { ...pageRange(201, Number(params.get("page")), perPage), perPage } };
}

const initial = Promise.resolve(request());
function Fixture() {
  const [response, setResponse] = useState(initial);
  const { preferences, position } = use(response);
  useLayoutEffect(() => {
    window.navigate = url => setResponse(new Promise(resolve => {
      setTimeout(() => resolve(request(url)), 440);
    }));
  }, []);
  const locale = new URLSearchParams(location.search).get("lang") === "sw" ? "sw" : "en";
  return <div className="jojo-storefront">
    <header data-compact className="showroom-header sticky top-0 z-40">
      <div className="showroom-header-row flex items-center justify-center font-bold">Jojo Usafi · {locale === "sw" ? "Mfano wa kurasa" : "Paging sample"}</div>
    </header>
    <main className={styles.sample}>
      <div className="shop-bar flex items-center justify-center rounded-lg mb-3" style={{ "--shop-top": "var(--showroom-nav-height)" }}>
        {locale === "sw" ? "Bidhaa zote" : "All products"}
      </div>
      <ShopPaging locale={locale} preferences={preferences} position={position}>
        {Array.from({ length: position.to - position.from + 1 }, (_, i) => {
          const id = position.from + i;
          return <article key={id} data-family={id} className={styles.card}>
            <picture><img alt="" src={id % 2 ? multix : quack} /></picture>
            <h3>{id % 2 ? "Multix" : "Quack"} · {id}</h3>
          </article>;
        })}
      </ShopPaging>
    </main>
    <nav className="fixed inset-x-0 bottom-0 z-50 hidden bg-white" data-qa="mobile-dock">
      <span style={{ gridColumn: "1/-1" }}>Jojo Usafi</span>
    </nav>
  </div>;
}
document.documentElement.dataset.bottomBar = "dock";
createRoot(document.getElementById("root")).render(<ShowroomMotion><Suspense><Fixture /></Suspense></ShowroomMotion>);
