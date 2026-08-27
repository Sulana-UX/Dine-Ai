import type { MenuItem } from "@/types";

// Public endpoint — no auth token required.
const PUBLIC_URL = "/api/v1/menu/public";

// Mirrors admin mock data so the customer view works in demo mode too.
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
    isAvailable: true, isDeleted: false,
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
  {
    id: 7, name: "Truffle Fries",
    description: "Hand-cut fries tossed with truffle oil, parmesan and fresh herbs.",
    price: 9.00, imageUrl: "https://images.unsplash.com/photo-1585109649139-366815a0d713?w=600&q=80",
    category: "APPETIZERS", estimatedPrepTime: 10,
    aiTags: ["Indulgent", "Popular", "Shareable"],
    isAvailable: true, isDeleted: false,
    timeSlots: ["All Day"], weatherTags: ["All Weather"],
  },
  {
    id: 8, name: "Mango Smoothie",
    description: "Tropical fresh mango blended with yogurt, honey and a hint of cardamom.",
    price: 7.50, imageUrl: "https://images.unsplash.com/photo-1546173159-315724a31696?w=600&q=80",
    category: "DRINKS", estimatedPrepTime: 4,
    aiTags: ["Tropical", "Fresh", "Healthy"],
    isAvailable: true, isDeleted: false,
    timeSlots: ["All Day"], weatherTags: ["Hot", "Sunny"],
  },
  {
    id: 9, name: "Chocolate Lava Cake",
    description: "Warm dark chocolate fondant with a molten centre, served with vanilla ice cream.",
    price: 12.00, imageUrl: "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=600&q=80",
    category: "DESSERTS", estimatedPrepTime: 15,
    aiTags: ["Indulgent", "Warm", "Popular"],
    isAvailable: true, isDeleted: false,
    timeSlots: ["Dinner"], weatherTags: ["All Weather"],
  },
];

export async function fetchPublicMenu(): Promise<MenuItem[]> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(PUBLIC_URL, {
      cache: "no-store",
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    if (!res.ok) throw new Error(`${res.status}`);
    const data = (await res.json()) as MenuItem[];
    const valid = Array.isArray(data) ? data.filter((i) => !i.isDeleted) : [];
    return valid.length > 0 ? valid : MOCK;
  } catch {
    return MOCK;
  }
}
