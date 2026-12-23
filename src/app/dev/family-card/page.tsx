import { notFound } from "next/navigation";
import { FamilyCard } from "@/components/product/FamilyCard";
import { CartProvider } from "@/lib/cart";
import { CatalogueProvider } from "@/lib/catalogue/CatalogueContext";
import { groupFamilies } from "@/lib/catalogue/families";
import { getCatalogue } from "@/lib/catalogue/queries";
import { LocaleProvider } from "@/lib/i18n/client";
import { StepperExamples } from "./StepperExamples";
import styles from "./review.module.css";

const densities = ["regular", "compact", "list"] as const;

export default async function CardReview({ searchParams }: {
  searchParams: Promise<{ lang?: string; stock?: string; stress?: string }>;
}) {
  if (process.env.NODE_ENV !== "development") notFound();
  const { lang, stock, stress } = await searchParams;
  const locale = lang === "sw" ? "sw" : "en";
  const catalogue = await getCatalogue();
  const brands = new Map(catalogue.brands.map(b => [b.id, b.name]));
  // Isolated layout fixture. Never write fixture prices or inventory to Supabase.
  const fixture = stress === "1";
  const families = groupFamilies(fixture ? catalogue.products.map(p => ({
    ...p, stockQty: 120, lowStock: false, inStock: true, price: 888888,
  })) : catalogue.products);
  const example = catalogue.products.find(p => p.inStock && p.stockQty >= 99);
  const sample = families.find(f => f.sizes.length === 3) ?? families[0];
  const soldOut = sample && {
    ...sample,
    sizes: sample.sizes.map(p => ({ ...p, stockQty: 0, inStock: false, image: null })),
  };

  return (
    <LocaleProvider locale={locale}>
      <CatalogueProvider catalogue={catalogue}>
        <CartProvider>
          <main className={styles.review}>
            <h1>Family cards · {families.length} products · {catalogue.products.length} sizes</h1>
            {fixture && <p>Layout fixture only · TZS 888,888 and stock for 99 units</p>}
            <nav>
              <a href="?lang=en" lang="en">English</a>
              <a href="?lang=sw" lang="sw">Kiswahili</a>
              {densities.map(d => <a key={d} href={`#${d}`}>{d}</a>)}
              <a href={`?lang=${locale}&stock=${stock === "1" ? "0" : "1"}#compact`}>
                {stock === "1" ? "Default sizes" : "Show low and sold-out sizes"}
              </a>
              <a href="#examples">Examples</a>
            </nav>
            {densities.map(density => (
              <section key={density} id={density}>
                <h2>{density}</h2>
                <div className={styles.grid} lang={locale} data-grid={density}>
                  {families.map((family, index) => (
                    <FamilyCard key={family.id} family={family}
                      initialSku={stock === "1" ? family.sizes.find(p => p.lowStock || !p.inStock)?.sku : undefined} brandName={brands.get(family.brandId) ?? ""}
                      density={density} priority={density === "regular" && index < 2} />
                  ))}
                </div>
              </section>
            ))}
            <section id="examples">
              <h2>Examples · EN / SW</h2>
              <p>Local shelf, including long names, pack counts and stock states.</p>
              {(["en", "sw"] as const).map(language => (
                <div key={language} className={styles.grid} lang={language}>
                  {[families.find(f => f.sizes.length === 1), families.find(f => f.sizes.length === 2), sample,
                    families.find(f => f.sizes.some(p => p.lowStock)),
                    families.find(f => f.sizes.some(p => !p.inStock)),
                    families.slice().sort((a, b) => b.sizes[0].family.length - a.sizes[0].family.length)[0],
                  ].map((f, i) => f && (
                    <FamilyCard key={i} family={f} brandName={brands.get(f.brandId) ?? ""} locale={language}
                      density="regular" bestSellerTag initialSku={f.sizes.find(p => p.lowStock || !p.inStock)?.sku} />
                  ))}
                </div>
              ))}
              <h2>Fixture · All sizes sold out, missing photos</h2>
              {soldOut && <div className={styles.grid} lang={locale} data-fixture="">
                {densities.map(density => <FamilyCard key={density} family={soldOut}
                  brandName={brands.get(soldOut.brandId) ?? ""} density={density} />)}
              </div>}
            </section>
            {example && <StepperExamples product={example} />}
          </main>
        </CartProvider>
      </CatalogueProvider>
    </LocaleProvider>
  );
}
