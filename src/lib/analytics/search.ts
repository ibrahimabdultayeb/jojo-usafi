// Free-form search can contain contact details or even a person's name.
// Only retain whole queries made from known shopping vocabulary. Still count
// other searches (including misses), with a null label.
const words = new Set((
  "soap soaps detergent detergents wash hand handwash hands dish dishwashing liquid washing laundry " +
  "powder gel bleach toilet cleaner cleaners cleaning floor disinfectant bottle bottles bathroom " +
  "kitchen sponge scrub brush wipes shower body surface glass window car softener fabric stain " +
  "remover air freshener multi purpose multipurpose polish sanitary drain tile tiles liquid bar " +
  "sabuni ya maji unga kufulia kufua choo dawa kusafisha vyombo nguo mikono mwili kuoga gari " +
  "sakafu vigae madoa poda kupiga kulainisha harufu usafi na za jikoni chooni nyumba " +
  "ecoplus eco plus lavender original lemon lime ocean fresh breeze antibacterial blue white green " +
  "tissue paper shampoo sanitizer sanitiser mop bucket towel diapers toothbrush toothpaste soapless " +
  "dishwasher tablets refill cotton vinegar baking soda trash bags rubber gloves soft perfume"
).split(" "));

export function searchLabel(value: string): string | null {
  const clean = value.trim().toLowerCase().replace(/\s+/g, " ");
  if (!clean || !clean.split(" ").every(token => words.has(token) || /^[1-9]\d{0,2}(ml|kg|g|l)$/.test(token))) return null;
  return clean.slice(0, 100).trimEnd();
}
