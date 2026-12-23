import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { normaliseSearchText, searchLabel } from "./search";
import vocabulary from "./generated/search-words.json";
import { CATEGORY_LABELS } from "@/lib/catalogue/category-labels";
import { buildSearchWords, catalogueTerms, normaliseWords, parseReviewedList, PATHS } from "../../../scripts/lib/search-words.mjs";

/** Slice S0d: listed and catalogue words are labelled; anything personal stays null. */

const read = (file: string) => fs.readFileSync(path.join(process.cwd(), file), "utf8");
const listText = read(PATHS.list);
interface CatalogueFile {
  brands: { id: string; name: string; slug: string }[];
  categories: { name: string; slug: string }[];
  products: { brandId: string; family: string; variant: string; packSize: string; packType: string }[];
}
const catalogue = JSON.parse(read(PATHS.catalogue)) as CatalogueFile;
const { terms, never } = parseReviewedList(listText);
/** The database check on web_events.search_query. */
const STORABLE = /^[a-z0-9 ]{1,100}$/;

describe("the vocabulary file", () => {
  it("is current with the reviewed list and the catalogue (else run npm run search-words:build)", () => {
    expect(buildSearchWords(listText, catalogue)).toEqual(vocabulary);
  });

  it("holds letters-only words and keeps never-kept words out of both lists", () => {
    for (const word of [...vocabulary.reviewed, ...vocabulary.catalogue]) expect(word).toMatch(/^[a-z]+$/);
    for (const word of vocabulary.never) {
      expect(vocabulary.reviewed).not.toContain(word);
      expect(vocabulary.catalogue).not.toContain(word);
    }
  });

  it("refuses numbers, emails and symbols in the reviewed list", () => {
    for (const bad of ["0712345678", "juma@example.test", "soap 5lt", "+255", "!two words"]) {
      expect(() => parseReviewedList(`soap\n${bad}\n`)).toThrow(/line 2/);
    }
  });

  it("cleans text exactly as the search label does", () => {
    for (const sample of ["Kung’arisha", "Multi-Purpose", "Tile & Grout", "  DÉTERGENT\tbar ", "Ｓａｂｕｎｉ"]) {
      expect(normaliseWords(sample)).toBe(normaliseSearchText(sample));
    }
  });
});

describe("listed terms are labelled", () => {
  it("labels every term on the reviewed list, as written and in capitals", () => {
    expect(terms.length).toBeGreaterThan(400);
    for (const term of terms) {
      expect(searchLabel(term.written), `line ${term.line}: ${term.written}`).toBe(term.phrase);
      expect(searchLabel(term.written.toUpperCase()), `line ${term.line}`).toBe(term.phrase);
    }
  });

  it("labels the words the plan names and common Swahili-English mixes", () => {
    for (const query of [
      "mop", "broom", "insecticide", "dawa ya mbu", "sabuni ya kipande", "jik", "omo",
      "detergent", "bleach", "dishwashing liquid", "handwash", "air freshener", "floor cleaner", "car wash",
      "sabuni ya liquid", "handwash ya mikono", "dishwashing ya vyombo", "bleach ya nguo", "toilet cleaner ya choo",
    ]) expect(searchLabel(query), query).toBe(query);
  });

  it("never labels a never-kept word, alone or with shop words", () => {
    expect(never.length).toBeGreaterThan(0);
    for (const { word } of never) {
      expect(searchLabel(word), word).toBeNull();
      expect(searchLabel(`sabuni ${word}`), word).toBeNull();
      expect(searchLabel(`${word}s`), word).toBeNull();
    }
  });
});

describe("catalogue words are labelled", () => {
  const brands = new Map(catalogue.brands.map(brand => [brand.id, brand.name]));

  it("labels every product's full shelf name (brand, product, scent, pack size)", () => {
    expect(catalogue.products.length).toBeGreaterThan(100);
    for (const product of catalogue.products) {
      const name = [brands.get(product.brandId), product.family, product.variant, product.packSize].filter(Boolean).join(" ");
      expect(searchLabel(name), name).toBe(normaliseSearchText(name));
      expect(searchLabel(product.packType)).toBe(product.packType);
    }
  });

  it("labels brand names, joined brand names, slugs and category names in both languages", () => {
    const names = [
      ...catalogue.brands.flatMap(brand => [brand.name, brand.slug, brand.name.replace(/\s+/g, "")]),
      ...catalogue.categories.flatMap(category => [category.name, category.slug]),
      ...Object.values(CATEGORY_LABELS.en), ...Object.values(CATEGORY_LABELS.sw),
    ];
    for (const name of names) expect(searchLabel(name), name).toBe(normaliseSearchText(name));
  });

  it("labels shop brands that are not on the reviewed list", () => {
    for (const brand of ["quack", "ozone", "chapchap", "soapy", "greez off", "zerostain", "multix"]) {
      expect(vocabulary.reviewed).not.toContain(brand.split(" ")[0]);
      expect(searchLabel(brand), brand).toBe(brand);
    }
  });

  it("adds a new product's words at build without editing the list", () => {
    const withNew = {
      ...catalogue,
      brands: [...catalogue.brands, { id: "brd_new", slug: "kingo", name: "Kingo Shine" }],
      products: [...catalogue.products, { family: "Marula Glow Body Butter", variant: "", packType: "tub" }],
    };
    const words = buildSearchWords(listText, withNew);
    for (const word of ["kingo", "kingoshine", "marula", "glow"]) expect(words.catalogue).toContain(word);
    expect(catalogueTerms(withNew)).toContain("Kingo Shine");
  });

  it("drops a catalogue word that is on the never-kept list", () => {
    const words = buildSearchWords(listText, { ...catalogue, products: [...catalogue.products, { family: "Neema Handwash", variant: "", packType: "bottle" }] });
    expect(words.catalogue).not.toContain("neema");
  });
});

describe("local search events (docs/qa/ANALYTICS-S0d/REPORT.md)", () => {
  it("keeps every label already stored in the local data", () => {
    for (const label of ["handwash", "sabuni", "quack", "lemon", "laundry", "tile", "mop vinegar", "soap"]) {
      expect(searchLabel(label), label).toBe(label);
    }
  });

  it("labels the shop searches typed by QA scripts and still drops their nonsense ones", () => {
    for (const query of ["soapy", "sabuni", "soap", "ozone", "lemon", "dawa ya choo", "quack"]) expect(searchLabel(query), query).toBe(query);
    expect(searchLabel("DeTeRgEnT")).toBe("detergent");
    for (const query of ["ap06nothingmatches", "zzzzzz", "qa02-no-such-product-xyz", "NO-MATCH-FIXTURE"]) expect(searchLabel(query), query).toBeNull();
  });
});

describe("personal data stays null", () => {
  const names = ["Juma", "Asha Mushi", "John Mwakyusa", "Mama Neema", "Baraka Joseph", "Halima", "Mr Juma", "Neema"];
  const phones = [
    "0712345678", "0712 345 678", "0712-345-678", "0712 345678", "0712.345.678", "(0712) 345 678",
    "+255712345678", "+255 712 345 678", "+255-712-345-678", "+255 (0) 712 345 678", "+255 0712 345 678",
    "255712345678", "255 712 345 678", "255-712-345-678", "00255712345678",
    "712345678", "712 345 678", "712-345-678", "0754 123 456", "0688-123-456", "0622123456", "+255 22 212 3456",
  ];
  const emails = ["juma@gmail.com", "asha.mushi@yahoo.com", "soap+name@example.test", "sabuni juma@gmail.com", "info@jojousafi.co.tz"];
  const mixed = [
    "juma 0712345678", "soap 0712345678", "sabuni 0712 345 678", "handwash for Asha", "dawa ya mbu kwa Juma",
    "sabuni 255 712 345 678", "0712345678 handwash", "lita 5 0712 345 678", "order JU-00012", "TSh 50000", "TZS 50000", "soap 50000",
    "https://wa.me/255712345678", "delivery Sinza", "zzzzzz", "ap06nothingmatches", "qa02-no-such-product-xyz", "NO-MATCH-FIXTURE",
  ];

  it.each([...names, ...phones, ...emails, ...mixed])("%s", query => {
    expect(searchLabel(query)).toBeNull();
  });

  it("cannot rebuild a phone number out of pack sizes", () => {
    for (const query of [
      "712 ml 345 ml 678 ml", "712ml 345ml 678ml", "7123ml 45678ml", "0712ml", "1234ml 5678ml 9ml",
      "712 345", "5", "soap 5", "12345ml",
    ]) expect(searchLabel(query), query).toBeNull();
  });
});

describe("variants of the same search", () => {
  it.each([
    ["HANDWASH", "handwash"],
    ["  Sabuni   YA\tmaji \n", "sabuni ya maji"],
    ["Détergent", "detergent"],
    ["sabúni ya máji", "sabuni ya maji"],
    ["Ｓａｂｕｎｉ", "sabuni"],
    ["multi-purpose", "multi purpose"],
    ["car–wash", "car wash"],
    ["kung'arisha", "kungarisha"],
    ["Kung’arisha", "kungarisha"],
    ["Johnson's", "johnsons"],
    ["Tile & Grout cleaner", "tile and grout cleaner"],
    ["Mops", "mops"],
    ["brushes", "brushes"],
    ["sponges", "sponges"],
  ])("%s -> %s", (query, label) => {
    expect(searchLabel(query)).toBe(label);
  });

  it.each([
    ["5LT", "5lt"], ["5 lt", "5 lt"], ["750ML", "750ml"], ["750 ml", "750 ml"], ["lita 5", "lita 5"],
    ["20 litres", "20 litres"], ["1kg", "1kg"], ["500 g", "500 g"], ["1500ml", "1500ml"],
    ["sabuni ya maji 5lt", "sabuni ya maji 5lt"], ["handwash 500ml 5lt", "handwash 500ml 5lt"], ["kilo", "kilo"],
  ])("size %s -> %s", (query, label) => {
    expect(searchLabel(query)).toBe(label);
  });

  it("leaves decimals unlabelled rather than storing a dot", () => {
    expect(searchLabel("1.5l")).toBeNull();
    expect(searchLabel("1,5 lita")).toBeNull();
  });

  it("keeps every label storable and at most 100 characters on a whole word", () => {
    const long = searchLabel("dishwashing liquid ".repeat(10));
    expect(long).not.toBeNull();
    expect(long!.length).toBeLessThanOrEqual(100);
    expect(long!.endsWith("liquid") || long!.endsWith("dishwashing")).toBe(true);
    for (const term of terms) expect(searchLabel(term.written)!).toMatch(STORABLE);
    for (const query of ["Tile & Grout", "Détergent", "lita 5", "multi-purpose"]) expect(searchLabel(query)!).toMatch(STORABLE);
  });

  it("returns null for blank input", () => {
    for (const query of ["", "   ", "\t\n", "-", "'", "--"]) expect(searchLabel(query)).toBeNull();
  });
});
