import type { MenuItem, MenuItemFormData, MenuCategory, AiGeneratedTags } from "@/types";
import { apiFetch, getAuthHeader } from "@/lib/api-client";

// ─── Constants ────────────────────────────────────────────────────────────────

const BASE = "/api/v1/menu";

// ─── Mock seed data ───────────────────────────────────────────────────────────
// Shown when the NestJS backend is not reachable (development / demo mode).

const MOCK: MenuItem[] = [
  {
    id: 11,
    name: "Golden French Fries",
    description: "Crispy, golden-brown fries seasoned to perfection with sea salt. Simple, classic, and undeniably delicious.",
    price: 200,
    imageUrl: "https://res.cloudinary.com/dr1sdqxoj/image/upload/v1781434351/dineai/menu/nltoar700t0frgkah0y9.jpg",
    category: "APPETIZERS",
    estimatedPrepTime: 15,
    aiTags: ["Appetizer", "Snack", "Comfort Food", "Salty", "Crispy"],
    isAvailable: true,
    isDeleted: false,
    timeSlots: ["Lunch", "Dinner", "Snack", "Anytime"],
    weatherTags: ["Cold Weather", "Rainy Weather", "Any Weather"],
  },
  {
    id: 24,
    name: "Bruschetta",
    description: "A classic starter consisting of grilled bread rubbed with garlic and topped with a mixture of diced tomatoes, fresh basil, olive oil, and balsamic glaze.",
    price: 600,
    imageUrl: "https://res.cloudinary.com/dr1sdqxoj/image/upload/v1782752772/dineai/menu/ksor2awwi1vup8dc0nu2.jpg",
    category: "APPETIZERS",
    estimatedPrepTime: 15,
    aiTags: ["Classic", "Seasonal", "Flame-Grilled"],
    isAvailable: true,
    isDeleted: false,
    timeSlots: ["Lunch", "Dinner"],
    weatherTags: ["Hot Weather", "Sunny Days"],
  },
  {
    id: 25,
    name: "Spring Rolls",
    description: "Thin, crispy wrappers filled with a mixture of shredded vegetables, deep-fried until golden and served with a sweet chili dipping sauce.",
    price: 550,
    imageUrl: "https://res.cloudinary.com/dr1sdqxoj/image/upload/v1782752829/dineai/menu/oo1pcgmzhdtjfqtmkygm.jpg",
    category: "APPETIZERS",
    estimatedPrepTime: 15,
    aiTags: ["Spicy"],
    isAvailable: true,
    isDeleted: false,
    timeSlots: ["Lunch", "Dinner"],
    weatherTags: ["All Weather"],
  },
  {
    id: 26,
    name: "Stuffed Mushrooms",
    description: "Mushroom caps filled with a savory mixture of cheese, herbs, and breadcrumbs, baked until tender and golden brown.",
    price: 500,
    imageUrl: "https://res.cloudinary.com/dr1sdqxoj/image/upload/v1782752899/dineai/menu/w55xepb9f4gq6446o8o0.jpg",
    category: "APPETIZERS",
    estimatedPrepTime: 15,
    aiTags: ["Classic", "Seasonal"],
    isAvailable: true,
    isDeleted: false,
    timeSlots: ["Lunch", "Dinner"],
    weatherTags: ["All Weather"],
  },
  {
    id: 27,
    name: "Caprese Skewers",
    description: "Bite-sized skewers featuring fresh cherry tomatoes, mozzarella balls, and basil leaves, drizzled with a rich balsamic glaze.",
    price: 500,
    imageUrl: "https://res.cloudinary.com/dr1sdqxoj/image/upload/v1782752945/dineai/menu/jex2l0z08g597l7sflw0.jpg",
    category: "APPETIZERS",
    estimatedPrepTime: 15,
    aiTags: ["Classic", "Seasonal"],
    isAvailable: true,
    isDeleted: false,
    timeSlots: ["Lunch", "Dinner"],
    weatherTags: ["Hot Weather", "Sunny Days"],
  },
  {
    id: 28,
    name: "Hummus with Pita",
    description: "Creamy chickpea hummus served with warm, soft pita triangles and olive oil.",
    price: 600,
    imageUrl: "https://res.cloudinary.com/dr1sdqxoj/image/upload/v1782753005/dineai/menu/wukf9e0b12fep09k6k19.jpg",
    category: "APPETIZERS",
    estimatedPrepTime: 15,
    aiTags: ["Classic"],
    isAvailable: true,
    isDeleted: false,
    timeSlots: ["Lunch", "Dinner"],
    weatherTags: ["All Weather"],
  },
  {
    id: 14,
    name: "Cheese Cake",
    description: "A rich, velvety cheesecake with a buttery graham crust, baked to creamy perfection.",
    price: 700,
    imageUrl: "https://res.cloudinary.com/dr1sdqxoj/image/upload/v1781601362/dineai/menu/d90e2j9f19l5c9vupm0k.jpg",
    category: "DESSERTS",
    estimatedPrepTime: 15,
    aiTags: ["Classic"],
    isAvailable: true,
    isDeleted: false,
    timeSlots: ["Dinner"],
    weatherTags: ["All Weather"],
  },
  {
    id: 17,
    name: "Tiramisu",
    description: "Layers of coffee-soaked ladyfingers and creamy mascarpone, dusted with cocoa.",
    price: 800,
    imageUrl: "https://res.cloudinary.com/dr1sdqxoj/image/upload/v1782334863/dineai/menu/w5xefhy4848gso0ggkks.jpg",
    category: "DESSERTS",
    estimatedPrepTime: 15,
    aiTags: ["Classic", "Italian"],
    isAvailable: true,
    isDeleted: false,
    timeSlots: ["Dinner"],
    weatherTags: ["All Weather"],
  },
  {
    id: 18,
    name: "Mochi",
    description: "Delicate Japanese rice cakes with a sweet, chewy texture and delicious fillings.",
    price: 850,
    imageUrl: "https://res.cloudinary.com/dr1sdqxoj/image/upload/v1782335010/dineai/menu/smlgpxxggk0kg0cg8oww.jpg",
    category: "DESSERTS",
    estimatedPrepTime: 15,
    aiTags: ["Classic"],
    isAvailable: true,
    isDeleted: false,
    timeSlots: ["Dinner"],
    weatherTags: ["All Weather"],
  },
  {
    id: 19,
    name: "Tres Leches Cake",
    description: "Sponge cake soaked in three kinds of milk: evaporated, condensed, and heavy cream.",
    price: 1000,
    imageUrl: "https://res.cloudinary.com/dr1sdqxoj/image/upload/v1782335122/dineai/menu/koxefhz0848gso0ggkks.jpg",
    category: "DESSERTS",
    estimatedPrepTime: 15,
    aiTags: ["Classic"],
    isAvailable: true,
    isDeleted: false,
    timeSlots: ["Dinner"],
    weatherTags: ["All Weather"],
  },
  {
    id: 20,
    name: "Gulab Jamun",
    description: "Soft, melt-in-the-mouth milk-solid dumplings soaked in rose and cardamom syrup.",
    price: 550,
    imageUrl: "https://res.cloudinary.com/dr1sdqxoj/image/upload/v1782335222/dineai/menu/w5xefhy4848gso0ggkks.jpg",
    category: "DESSERTS",
    estimatedPrepTime: 15,
    aiTags: ["Classic"],
    isAvailable: true,
    isDeleted: false,
    timeSlots: ["Dinner"],
    weatherTags: ["All Weather"],
  },
  {
    id: 2,
    name: "Apple Juice",
    description: "Freshly pressed crisp apple juice, naturally sweet and revitalizing.",
    price: 1300,
    imageUrl: "https://res.cloudinary.com/dr1sdqxoj/image/upload/v1781283921/dineai/menu/qff12n7b6ep40f6c2f9k.jpg",
    category: "DRINKS",
    estimatedPrepTime: 10,
    aiTags: ["Healthy", "Fresh"],
    isAvailable: true,
    isDeleted: false,
    timeSlots: ["All Day"],
    weatherTags: ["Hot", "Sunny"],
  },
  {
    id: 7,
    name: "Strawberry Juice",
    description: "Luscious blend of sun-ripened strawberries, rich in antioxidants and pure flavor.",
    price: 700,
    imageUrl: "https://res.cloudinary.com/dr1sdqxoj/image/upload/v1781423401/dineai/menu/z24d8b2d12fep09k6k19.jpg",
    category: "DRINKS",
    estimatedPrepTime: 10,
    aiTags: ["Fresh", "Berry"],
    isAvailable: true,
    isDeleted: false,
    timeSlots: ["All Day"],
    weatherTags: ["Hot", "Sunny"],
  },
  {
    id: 15,
    name: "Coca-Cola",
    description: "Chilled classic carbonated soft drink served with ice and lime.",
    price: 250,
    imageUrl: "https://res.cloudinary.com/dr1sdqxoj/image/upload/v1782334356/dineai/menu/imzjtwcne4hgswxws7rb.jpg",
    category: "DRINKS",
    estimatedPrepTime: 1,
    aiTags: ["Soft Drink", "Refreshing"],
    isAvailable: true,
    isDeleted: false,
    timeSlots: ["All Day"],
    weatherTags: ["All Weather"],
  },
  {
    id: 13,
    name: "Classic Ghee Paratha with Butter Chicken",
    description: "Flaky, pan-seared Ghee Paratha served alongside rich and creamy Butter Chicken.",
    price: 850,
    imageUrl: "https://res.cloudinary.com/dr1sdqxoj/image/upload/v1781601188/dineai/menu/ggywvgbgsnytl97evwk3.jpg",
    category: "FAST_FOOD",
    estimatedPrepTime: 15,
    aiTags: ["Classic", "Comfort Food"],
    isAvailable: true,
    isDeleted: false,
    timeSlots: ["Dinner"],
    weatherTags: ["All Weather"],
  },
  {
    id: 16,
    name: "Chicken Burger",
    description: "Succulent golden-fried chicken fillet topped with fresh crisp lettuce and signature sauce in toasted brioche.",
    price: 800,
    imageUrl: "https://res.cloudinary.com/dr1sdqxoj/image/upload/v1782334614/dineai/menu/npnkx68s48e1dzznhbyq.jpg",
    category: "FAST_FOOD",
    estimatedPrepTime: 15,
    aiTags: ["Burger", "Comfort Food", "Crispy"],
    isAvailable: true,
    isDeleted: false,
    timeSlots: ["Lunch", "Dinner"],
    weatherTags: ["All Weather"],
  },
  {
    id: 21,
    name: "Neapolitan Pizza",
    description: "Thin crust wood-fired pizza with San Marzano tomato sauce, fresh mozzarella, and aromatic basil.",
    price: 2500,
    imageUrl: "https://res.cloudinary.com/dr1sdqxoj/image/upload/v1782752315/dineai/menu/zzlnynjwfwydw6zgmqru.jpg",
    category: "FAST_FOOD",
    estimatedPrepTime: 19,
    aiTags: ["Classic", "Italian"],
    isAvailable: true,
    isDeleted: false,
    timeSlots: ["Lunch", "All Day"],
    weatherTags: ["All Weather"],
  },
  {
    id: 22,
    name: "Margherita",
    description: "Classic pizza featuring mozzarella, fresh basil, and rich tomato sauce representing authentic flavors.",
    price: 2000,
    imageUrl: "https://res.cloudinary.com/dr1sdqxoj/image/upload/v1782752452/dineai/menu/im7yv02pqnzkjiepcr9s.jpg",
    category: "FAST_FOOD",
    estimatedPrepTime: 20,
    aiTags: ["Classic", "Popular"],
    isAvailable: true,
    isDeleted: false,
    timeSlots: ["Lunch", "All Day"],
    weatherTags: ["All Weather"],
  },
  {
    id: 23,
    name: "Chicago Deep-Dish Pizza",
    description: "Deep-dish crust with thick layers of melted cheese, rich toppings, and chunky savory tomato sauce.",
    price: 3500,
    imageUrl: "https://res.cloudinary.com/dr1sdqxoj/image/upload/v1782752673/dineai/menu/akdidl0fgenaaokralga.jpg",
    category: "FAST_FOOD",
    estimatedPrepTime: 25,
    aiTags: ["Indulgent", "Signature"],
    isAvailable: true,
    isDeleted: false,
    timeSlots: ["Lunch", "All Day"],
    weatherTags: ["All Weather"],
  },
  {
    id: 32,
    name: "Chicken Shawarma",
    description: "Tender slow-roasted chicken wrapped with fresh veggies and tahini garlic sauce in soft pita bread.",
    price: 450,
    imageUrl: "https://res.cloudinary.com/dr1sdqxoj/image/upload/v1787852584/dineai/menu/rcidx2oygpsq2nbwldhk.jpg",
    category: "FAST_FOOD",
    estimatedPrepTime: 15,
    aiTags: ["Street Food", "Popular"],
    isAvailable: true,
    isDeleted: false,
    timeSlots: ["Lunch", "All Day"],
    weatherTags: ["All Weather"],
  },
  {
    id: 10,
    name: "Chicken Rice",
    description: "Signature savory chicken cooked with aromatic jasmine rice infused with ginger, garlic, and pandan.",
    price: 1000,
    imageUrl: "https://res.cloudinary.com/dr1sdqxoj/image/upload/v1781432340/dineai/menu/eavlqqtxuogzoxrwh9g4.jpg",
    category: "MAIN_COURSE",
    estimatedPrepTime: 15,
    aiTags: ["Comfort Food", "Sri Lankan", "Authentic"],
    isAvailable: true,
    isDeleted: false,
    timeSlots: ["Lunch", "Dinner"],
    weatherTags: ["All Weather"],
  },
  {
    id: 29,
    name: "Cheese Kottu",
    description: "Iconic Sri Lankan stir-fried godamba roti with fresh vegetables, spices, and loaded melted cheese.",
    price: 1200,
    imageUrl: "https://res.cloudinary.com/dr1sdqxoj/image/upload/v1782979302/dineai/menu/qhvcufksefl82heqchoo.jpg",
    category: "MAIN_COURSE",
    estimatedPrepTime: 15,
    aiTags: ["Sri Lankan", "Street Food", "Cheese", "Popular"],
    isAvailable: true,
    isDeleted: false,
    timeSlots: ["Lunch", "Dinner"],
    weatherTags: ["Cold Weather", "Rainy Weather", "All Weather"],
  },
  {
    id: 31,
    name: "Chicken Biriyani",
    description: "Fragrant basmati rice cooked with succulent chicken, saffron, caramelized onions, and authentic spices.",
    price: 1400,
    imageUrl: "https://res.cloudinary.com/dr1sdqxoj/image/upload/v1783149859/dineai/menu/obribskidvclhuvfzbph.avif",
    category: "MAIN_COURSE",
    estimatedPrepTime: 15,
    aiTags: ["Chef's Special", "Signature", "Biryani"],
    isAvailable: true,
    isDeleted: false,
    timeSlots: ["Lunch", "Dinner"],
    weatherTags: ["All Weather"],
  },
];

let mockStore = [...MOCK]; // mutable local copy for optimistic CRUD in demo mode

// ─── Helpers ─────────────────────────────────────────────────────────────────

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

// ─── AI tag generation — calls NestJS → Python FastAPI → Gemini ──────────────

async function generateAiTagsReal(
  description: string,
  category: MenuCategory,
  name?: string,
): Promise<AiGeneratedTags> {
  try {
    const res = await fetch(`${BASE}/ai-tags`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...getAuthHeader() },
      body: JSON.stringify({ name, description, category }),
    });
    if (!res.ok) throw new Error(`${res.status}`);
    return res.json() as Promise<AiGeneratedTags>;
  } catch {
    console.warn("[menu.service] AI tag endpoint unreachable — using keyword fallback");
    return generateAiTagsFallback(description, category);
  }
}

function generateAiTagsFallback(
  description: string,
  category: MenuCategory,
): AiGeneratedTags {
  const d = description.toLowerCase();
  const aiTags: string[] = [];
  if (d.includes("vegan") || d.includes("plant-based")) aiTags.push("Vegan");
  if (d.includes("gluten"))                              aiTags.push("Gluten-Free");
  if (d.includes("spicy") || d.includes("chili"))       aiTags.push("Spicy");
  if (d.includes("organic"))                             aiTags.push("Organic");
  if (d.includes("signature") || d.includes("chef"))    aiTags.push("Chef's Special");
  if (d.includes("classic") || d.includes("traditional")) aiTags.push("Classic");
  if (d.includes("fresh") || d.includes("seasonal"))    aiTags.push("Seasonal");
  if (d.includes("grilled") || d.includes("smoked"))    aiTags.push("Flame-Grilled");
  if (aiTags.length === 0) aiTags.push("House Favorite", "Popular");

  const timeSlots: string[] = (() => {
    switch (category) {
      case "DRINKS":     return ["All Day"];
      case "DESSERTS":   return ["Afternoon", "Dinner"];
      case "APPETIZERS": return ["Lunch", "Dinner"];
      case "FAST_FOOD":  return ["Lunch", "All Day"];
      default:           return ["Lunch", "Dinner"];
    }
  })();

  const hot  = d.includes("warm") || d.includes("soup") || d.includes("hot")  || d.includes("stew");
  const cold = d.includes("cold") || d.includes("ice")  || d.includes("chilled") || d.includes("fresh");
  const weatherTags: string[] =
    hot && !cold ? ["Cold Weather", "Rainy Days"] :
    cold && !hot ? ["Hot Weather",  "Sunny Days"] :
                   ["All Weather"];

  return { aiTags, timeSlots, weatherTags };
}

// ─── Cloudinary image upload — calls NestJS which uploads to Cloudinary ───────

async function uploadImageReal(file: File): Promise<string> {
  try {
    const body = new FormData();
    body.append("file", file);
    // Omit Content-Type so the browser sets the correct multipart boundary
    const res = await fetch(`${BASE}/upload`, { method: "POST", body, headers: getAuthHeader() });
    if (!res.ok) throw new Error(`${res.status}`);
    const { imageUrl } = await res.json() as { imageUrl: string };
    return imageUrl;
  } catch {
    console.warn("[menu.service] Upload endpoint unreachable — using blob preview URL");
    return URL.createObjectURL(file);
  }
}

// ─── Service ──────────────────────────────────────────────────────────────────

export const menuService = {

  async getAll(): Promise<MenuItem[]> {
    try {
      return await apiFetch<MenuItem[]>(BASE);
    } catch {
      console.warn("[menu.service] API unreachable — serving mock data");
      return mockStore.filter((i) => !i.isDeleted);
    }
  },

  async create(data: MenuItemFormData): Promise<MenuItem> {
    try {
      return await apiFetch<MenuItem>(BASE, { method: "POST", body: JSON.stringify(data) });
    } catch {
      const item: MenuItem = {
        ...data,
        id: Date.now(),
        category: data.category as MenuCategory,
        isDeleted: false,
      };
      mockStore.push(item);
      return item;
    }
  },

  async update(id: number, data: Partial<MenuItemFormData>): Promise<MenuItem> {
    try {
      return await apiFetch<MenuItem>(`${BASE}/${id}`, { method: "PATCH", body: JSON.stringify(data) });
    } catch {
      mockStore = mockStore.map((i) =>
        i.id === id ? ({ ...i, ...data, category: (data.category as MenuCategory) ?? i.category }) : i,
      );
      return mockStore.find((i) => i.id === id)!;
    }
  },

  async remove(id: number): Promise<void> {
    try {
      await apiFetch<void>(`${BASE}/${id}`, { method: "DELETE" });
    } catch {
      mockStore = mockStore.map((i) => (i.id === id ? { ...i, isDeleted: true } : i));
    }
  },

  async toggleAvailability(id: number, current: boolean): Promise<MenuItem> {
    try {
      return await apiFetch<MenuItem>(`${BASE}/${id}/availability`, {
        method: "PATCH",
        body: JSON.stringify({ isAvailable: !current }),
      });
    } catch {
      mockStore = mockStore.map((i) =>
        i.id === id ? { ...i, isAvailable: !current } : i,
      );
      return mockStore.find((i) => i.id === id)!;
    }
  },

  async refineItemTags(id: number): Promise<AiGeneratedTags> {
    try {
      return await apiFetch<AiGeneratedTags>(`${BASE}/${id}/refine`, { method: "POST" });
    } catch {
      const item = mockStore.find((i) => i.id === id);
      return generateAiTagsFallback(item?.description ?? "", (item?.category ?? "MAIN_COURSE") as MenuCategory);
    }
  },

  // ── Exposed for the form's AI Magic button ────────────────────────────────
  generateAiTags: generateAiTagsReal,
  uploadImage:    uploadImageReal,
};
