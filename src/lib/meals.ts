// Doble-style meal cards: any two days share exactly one food.
export const MEAL_TABLE: string[][] = [
  ["닭가슴살","현미밥","고구마","계란","두부","연어"],
  ["닭가슴살","브로콜리","양상추","토마토","오이","파프리카"],
  ["닭가슴살","아보카도","바나나","사과","그릭요거트","귀리"],
  ["닭가슴살","참치","새우","소고기 우둔","닭안심","콩"],
  ["닭가슴살","버섯","시금치","양배추","가지","애호박"],
  ["닭가슴살","김","견과류","치아시드","저지방우유","블루베리"],
  ["현미밥","브로콜리","아보카도","참치","버섯","김"],
  ["현미밥","양상추","바나나","새우","시금치","견과류"],
  ["현미밥","토마토","사과","소고기 우둔","양배추","치아시드"],
  ["현미밥","오이","그릭요거트","닭안심","가지","저지방우유"],
  ["현미밥","파프리카","귀리","콩","애호박","블루베리"],
  ["고구마","브로콜리","바나나","소고기 우둔","가지","블루베리"],
  ["고구마","양상추","사과","닭안심","애호박","김"],
  ["고구마","토마토","그릭요거트","콩","버섯","견과류"],
  ["고구마","오이","귀리","참치","시금치","치아시드"],
  ["고구마","파프리카","아보카도","새우","양배추","저지방우유"],
  ["계란","브로콜리","사과","콩","시금치","저지방우유"],
  ["계란","양상추","그릭요거트","참치","양배추","블루베리"],
  ["계란","토마토","귀리","새우","가지","김"],
  ["계란","오이","아보카도","소고기 우둔","애호박","견과류"],
  ["계란","파프리카","바나나","닭안심","버섯","치아시드"],
  ["두부","브로콜리","그릭요거트","새우","애호박","치아시드"],
  ["두부","양상추","귀리","소고기 우둔","버섯","저지방우유"],
  ["두부","토마토","아보카도","닭안심","시금치","블루베리"],
  ["두부","오이","바나나","콩","양배추","김"],
  ["두부","파프리카","사과","참치","가지","견과류"],
  ["연어","브로콜리","귀리","닭안심","양배추","견과류"],
  ["연어","양상추","아보카도","콩","가지","치아시드"],
  ["연어","토마토","바나나","참치","애호박","저지방우유"],
  ["연어","오이","사과","새우","버섯","블루베리"],
  ["연어","파프리카","그릭요거트","소고기 우둔","시금치","김"],
];

const EN: Record<string, string> = {
  "닭가슴살":"Chicken Breast","현미밥":"Brown Rice","고구마":"Sweet Potato","계란":"Egg","두부":"Tofu","연어":"Salmon",
  "브로콜리":"Broccoli","양상추":"Lettuce","토마토":"Tomato","오이":"Cucumber","파프리카":"Bell Pepper",
  "아보카도":"Avocado","바나나":"Banana","사과":"Apple","그릭요거트":"Greek Yogurt","귀리":"Oats",
  "참치":"Tuna","새우":"Shrimp","소고기 우둔":"Beef Round","닭안심":"Chicken Tender","콩":"Beans",
  "버섯":"Mushroom","시금치":"Spinach","양배추":"Cabbage","가지":"Eggplant","애호박":"Zucchini",
  "김":"Seaweed","견과류":"Nuts","치아시드":"Chia Seeds","저지방우유":"Low-fat Milk","블루베리":"Blueberry",
};
export const labelOf = (food: string, lang: string) => lang === "en" ? (EN[food] ?? food) : food;

// Deterministic grams + calories per food (so display is stable).
function hash(s: string) { let h = 0; for (let i=0;i<s.length;i++){ h = (h*31 + s.charCodeAt(i))|0; } return Math.abs(h); }
export function gramsOf(food: string) { return 60 + (hash(food) % 14) * 10; } // 60–190 g
export function kcalOf(food: string) {
  const base = 1200 + (hash(food + "k") % 800); // 1200–1999 (so comma display is meaningful)
  return base;
}

export function mealOf(day: number): string[] {
  const i = Math.max(1, Math.min(31, day)) - 1;
  return MEAL_TABLE[i] ?? MEAL_TABLE[0];
}
