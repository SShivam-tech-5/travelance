export const CATEGORIES = [
  { name: "Trending", icon: "fa-solid fa-fire" },
  { name: "Rooms", icon: "fa-solid fa-bed" },
  { name: "Iconic cities", icon: "fa-solid fa-mountain-city" },
  { name: "Mountain", icon: "fa-solid fa-mountain" },
  { name: "Castles", icon: "fa-brands fa-fort-awesome" },
  { name: "Amazing Pools", icon: "fa-solid fa-person-swimming" },
  { name: "Camping", icon: "fa-solid fa-campground" },
  { name: "Farms", icon: "fa-solid fa-cow" },
  { name: "Arctic", icon: "fa-solid fa-snowflake" },
  { name: "Domes", icon: "fa-solid fa-igloo" },
  { name: "Boat", icon: "fa-solid fa-sailboat" },
  { name: "Beachfront", icon: "fa-solid fa-umbrella-beach" },
  { name: "Heritage", icon: "fa-solid fa-landmark" },
  { name: "Desert", icon: "fa-solid fa-sun" },
  { name: "Lakefront", icon: "fa-solid fa-water" },
  { name: "Treehouse", icon: "fa-solid fa-tree" },
  { name: "Luxury", icon: "fa-solid fa-gem" },
  { name: "Cabins", icon: "fa-solid fa-house-chimney-window" },
  { name: "Spiritual", icon: "fa-solid fa-om" },
  { name: "Wildlife", icon: "fa-solid fa-paw" },
  { name: "Wellness", icon: "fa-solid fa-spa" },
  { name: "Countryside", icon: "fa-solid fa-wheat-awn" },
];

export const CATEGORY_ICON_MAP = CATEGORIES.reduce((acc, item) => {
  acc[item.name] = item.icon;
  return acc;
}, {});

export const POPULAR_DESTINATIONS = ["Goa", "Manali", "Jaipur", "Kerala", "Udaipur", "Rishikesh"];

export const STAY_AMENITIES = [
  { icon: "fa-solid fa-wifi", label: "Fast Wi-Fi" },
  { icon: "fa-solid fa-snowflake", label: "Air conditioning" },
  { icon: "fa-solid fa-utensils", label: "Equipped kitchen" },
  { icon: "fa-solid fa-square-parking", label: "Free parking" },
  { icon: "fa-solid fa-laptop", label: "Dedicated workspace" },
  { icon: "fa-solid fa-mountain-sun", label: "Scenic surroundings" },
  { icon: "fa-solid fa-shield-halved", label: "24/7 guest support" },
  { icon: "fa-solid fa-key", label: "Self check-in" },
];

export const RATING_LABELS = {
  1: "Terrible",
  2: "Not good",
  3: "Average",
  4: "Very good",
  5: "Amazing",
};

export function formatINR(amount) {
  if (amount == null || Number.isNaN(Number(amount))) return "—";
  return Number(amount).toLocaleString("en-IN");
}

export function cloudinaryTransform(url, transformation) {
  if (!url || typeof url !== "string") return "";
  if (!url.includes("/upload/")) return url;
  return url.replace("/upload", `/upload/${transformation}`);
}

export function formatDate(dateVal, opts = { day: "numeric", month: "short", year: "numeric" }) {
  if (!dateVal) return "—";
  return new Date(dateVal).toLocaleDateString("en-IN", opts);
}

export function getNights(checkIn, checkOut) {
  if (!checkIn || !checkOut) return 0;
  return Math.ceil((new Date(checkOut) - new Date(checkIn)) / 86400000);
}

export function getAverageRating(reviews) {
  if (!Array.isArray(reviews) || reviews.length === 0) {
    return { avg: null, count: 0 };
  }
  const ratings = reviews
    .map((r) => (typeof r === "object" && r !== null ? Number(r.rating) : NaN))
    .filter((n) => Number.isFinite(n) && n > 0);
  if (ratings.length === 0) return { avg: null, count: reviews.length };
  const sum = ratings.reduce((a, b) => a + b, 0);
  return { avg: (sum / ratings.length).toFixed(1), count: ratings.length };
}
