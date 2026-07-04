import type { MenuItem, MenuItemFormData, MenuCategory, AiGeneratedTags } from "@/types";
import { apiFetch, getAuthHeader } from "@/lib/api-client";

// ─── Constants ────────────────────────────────────────────────────────────────

const BASE = "/api/v1/menu";

// ─── Mock seed data ───────────────────────────────────────────────────────────
// Shown when the NestJS backend is not reachable (development / demo mode).

const MOCK: MenuItem[] = [
  {
    id: 1, name: "Grilled Salmon Fillet",
    description: "Fresh Atlantic salmon grilled to perfection with lemon butter sauce and seasonal garden vegetables.",
    price: 28.50, imageUrl: "https://images.unsplash.com/photo-1467003909585-2f8a72700288?w=600&q=80",
    category: "MAIN_COURSE", estimatedPrepTime: 20,
    aiTags: ["Healthy", "Gluten-Free", "Chef's Choice"],
    isAvailable: true, isDeleted: false,
    timeSlots: ["Lunch", "Dinner"], weatherTags: ["All Weather"],
  },
  {
    id: 2, name: "Caesar Salad",
    description: "Classic Caesar with house-made dressing, crispy croutons, and shaved Parmesan.",
    price: 14.00, imageUrl: "https://images.unsplash.com/photo-1546793665-c74683f339c1?w=600&q=80",
    category: "APPETIZERS", estimatedPrepTime: 8,
    aiTags: ["Vegetarian", "Popular", "Light"],
    isAvailable: true, isDeleted: false,
    timeSlots: ["Lunch", "Dinner"], weatherTags: ["Sunny", "Hot"],
  },
  {
    id: 3, name: "Beef Tenderloin",
    description: "8oz prime beef tenderloin with red wine jus, truffle mash, and asparagus spears.",
    price: 42.00, imageUrl: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600&q=80",
    category: "MAIN_COURSE", estimatedPrepTime: 35,
    aiTags: ["Premium", "Chef's Special", "Signature"],
    isAvailable: true, isDeleted: false,
    timeSlots: ["Dinner"], weatherTags: ["Cold", "Rainy"],
  },
  {
    id: 4, name: "Classic Tiramisu",
    description: "Authentic Italian dessert with mascarpone cream, espresso-soaked ladyfingers and cocoa dusting.",
    price: 11.00, imageUrl: "https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?w=600&q=80",
    category: "DESSERTS", estimatedPrepTime: 5,
    aiTags: ["Classic", "Italian", "Contains Alcohol"],
    isAvailable: true, isDeleted: false,
    timeSlots: ["Dinner"], weatherTags: ["All Weather"],
  },
  {
    id: 5, name: "Smash Burger",
    description: "Double smashed beef patty with special sauce, aged cheddar, pickles and a toasted brioche bun.",
    price: 16.00, imageUrl: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600&q=80",
    category: "FAST_FOOD", estimatedPrepTime: 12,
    aiTags: ["Popular", "Comfort Food", "Indulgent"],
    isAvailable: false, isDeleted: false,
    timeSlots: ["Lunch", "All Day"], weatherTags: ["All Weather"],
  },
  {
    id: 6, name: "Elderflower Lemonade",
    description: "House-made elderflower cordial with fresh lemon juice, sparkling water and garden mint.",
    price: 6.50, imageUrl: "https://images.unsplash.com/photo-1570197788417-0e82375c9371?w=600&q=80",
    category: "DRINKS", estimatedPrepTime: 3,
    aiTags: ["Non-Alcoholic", "Refreshing", "Seasonal"],
    isAvailable: true, isDeleted: false,
    timeSlots: ["All Day"], weatherTags: ["Hot", "Sunny"],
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
