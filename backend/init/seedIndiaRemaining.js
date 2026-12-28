const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const dns = require("dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);

const axios = require("axios");
const mongoose = require("mongoose");
const { cloudinary } = require("../cloudConfig");
const Listing = require("../models/listing");
const User = require("../models/user");

const TARGET_USERNAME = "shivam1";
const HEADERS = {
  "User-Agent": "TravelanceStudentProject/1.0 (https://github.com/SShivam-tech-5; contact@travelance.local)",
};

const REMAINING = [
  {
    key: "udaipur",
    title: "Lake Pichola Rooftop Palace Stay",
    description:
      "Romantic heritage stay overlooking the shimmering waters of Lake Pichola and City Palace in Udaipur. Sip evening chai as the white marble arches reflect golden across the lake.",
    price: 7400,
    location: "Udaipur, Rajasthan",
    country: "India",
    category: "Trending",
    coordinates: [73.6808, 24.5764],
    queries: ["Lake Pichola", "City Palace Udaipur", "Udaipur"],
  },
  {
    key: "leh",
    title: "High-Altitude Mountain Retreat in Leh",
    description:
      "Experience the dramatic beauty of Ladakh from a serene stone-and-timber retreat facing the snow-capped Zanskar peaks. Crystal clear skies, monasteries, and unforgettable starlight.",
    price: 6200,
    location: "Leh, Ladakh",
    country: "India",
    category: "Arctic",
    coordinates: [77.5771, 34.1526],
    queries: ["Pangong Tso", "Nubra Valley", "Leh Palace"],
  },
  {
    key: "shimla",
    title: "Himalayan Ridge Heritage Stay in Shimla",
    description:
      "Charming cedar hillside retreat overlooking the classic rooftops and misty ridges of Shimla. Walk to Mall Road, enjoy cool pine-scented evenings, and take in sweeping mountain views.",
    price: 5100,
    location: "Shimla, Himachal Pradesh",
    country: "India",
    category: "Rooms",
    coordinates: [77.1734, 31.1048],
    queries: ["Shimla", "Christ Church Shimla", "Himachal Pradesh snow"],
  },
  {
    key: "andaman",
    title: "Turquoise Lagoon Escape in Havelock Island",
    description:
      "Unwind steps from powdery white sands and crystal-clear turquoise waters at Radhanagar Beach in the Andaman Islands. Perfect for snorkeling, coral reefs, and serene island sunsets.",
    price: 9200,
    location: "Havelock Island, Andaman & Nicobar",
    country: "India",
    category: "Amazing Pools",
    coordinates: [92.9876, 11.9761],
    queries: ["Radhanagar Beach", "Havelock Island", "Andaman beach"],
  },
  {
    key: "mumbai",
    title: "Marine Drive Sea-View Studio in Mumbai",
    description:
      "Bright urban studio facing the curving shoreline of Marine Drive and the Arabian Sea. Minutes from South Mumbai art galleries, iconic architecture, and lively seaside promenades.",
    price: 6500,
    location: "Marine Drive, Mumbai, Maharashtra",
    country: "India",
    category: "Iconic cities",
    coordinates: [72.8235, 18.9432],
    queries: ["Marine Drive Mumbai", "Gateway of India", "Bandra Worli Sea Link"],
  },
  {
    key: "jaisalmer",
    title: "Golden Dunes Desert Retreat in Jaisalmer",
    description:
      "Experience the warm golden sandstone charm of the Thar Desert in Jaisalmer. Pair sunset dune safaris and folk music under starry skies with royal desert hospitality.",
    price: 4800,
    location: "Jaisalmer, Rajasthan",
    country: "India",
    category: "Domes",
    coordinates: [70.9083, 26.9157],
    queries: ["Jaisalmer Fort", "Thar Desert dunes", "Jaisalmer"],
  },
];

const usedTitles = new Set();

function isGoodImageTitle(title = "") {
  const lower = title.toLowerCase();
  const bad = [
    "map", "logo", "icon", "flag", "coat of arms", "diagram", "stamp", "coin",
    "plaque", "sign", "svg", "pdf", "tiff", "painting", "engraving", "plan",
    "sketch", "poster", "newspaper", "screenshot", "chart", "grave", "statue",
    "interior", "museum", "crowd", "traffic", "station",
  ];
  return !bad.some((word) => lower.includes(word));
}

async function searchWikimediaImage(query) {
  const url = "https://commons.wikimedia.org/w/api.php";
  const resp = await axios.get(url, {
    headers: HEADERS,
    timeout: 15000,
    params: {
      action: "query",
      format: "json",
      generator: "search",
      gsrnamespace: 6,
      gsrlimit: 20,
      gsrsearch: `${query}`,
      prop: "imageinfo",
      iiprop: "url|size|mime",
      iiurlwidth: 1200,
    },
  });

  const pages = resp.data?.query?.pages;
  if (!pages) return null;

  const candidates = Object.values(pages)
    .filter((p) => p.imageinfo && p.imageinfo[0])
    .map((p) => ({ title: p.title, info: p.imageinfo[0] }))
    .filter(({ title, info }) => {
      if (usedTitles.has(title)) return false;
      if (!isGoodImageTitle(title)) return false;
      const mime = info.mime || "";
      if (mime !== "image/jpeg" && mime !== "image/png") return false;
      const w = info.width || 0;
      const h = info.height || 0;
      if (w < 800 || h < 500) return false;
      const ratio = w / h;
      if (ratio < 1.15 || ratio > 2.1) return false;
      return Boolean(info.thumburl || info.url);
    });

  if (candidates.length === 0) return null;
  const pick = candidates[0];
  usedTitles.add(pick.title);
  return { url: pick.info.thumburl || pick.info.url, title: pick.title };
}

async function uploadToCloudinary(imageUrl, publicId) {
  const imgResp = await axios.get(imageUrl, {
    headers: HEADERS,
    responseType: "arraybuffer",
    timeout: 25000,
  });
  const base64 = Buffer.from(imgResp.data).toString("base64");
  const mime = imgResp.headers["content-type"] || "image/jpeg";
  const result = await cloudinary.uploader.upload(`data:${mime};base64,${base64}`, {
    folder: "wanderlust_DEV/india_seed",
    public_id: publicId,
    overwrite: true,
    resource_type: "image",
  });
  return { url: result.secure_url, filename: result.public_id };
}

async function run() {
  await mongoose.connect(process.env.ATLASDB_URL);
  const user = await User.findOne({ username: TARGET_USERNAME });
  if (!user) throw new Error(`User "${TARGET_USERNAME}" not found!`);

  let added = 0;
  for (const dest of REMAINING) {
    if (await Listing.findOne({ title: dest.title })) {
      console.log(`SKIP (exists): ${dest.title}`);
      continue;
    }

    const uploadedImages = [];
    for (let i = 0; i < dest.queries.length; i++) {
      try {
        const found = await searchWikimediaImage(dest.queries[i]);
        if (!found) {
          console.log(`  No match for "${dest.queries[i]}"`);
          continue;
        }
        console.log(`  Found [${dest.key} #${i + 1}]: ${found.title}`);
        const cloudImg = await uploadToCloudinary(found.url, `${dest.key}_${i + 1}`);
        uploadedImages.push(cloudImg);
      } catch (err) {
        console.log(`  WARN [${dest.key} #${i + 1}]: ${err.message}`);
      }
    }

    if (uploadedImages.length === 0) {
      console.log(`FAILED: ${dest.title}`);
      continue;
    }

    await new Listing({
      title: dest.title,
      description: dest.description,
      images: uploadedImages,
      price: dest.price,
      location: dest.location,
      country: dest.country,
      category: dest.category,
      geometry: { type: "Point", coordinates: dest.coordinates },
      owner: user._id,
    }).save();
    added += 1;
    console.log(`ADDED (${uploadedImages.length} unique photos): ${dest.title}\n`);
  }

  const totalOwned = await Listing.countDocuments({ owner: user._id });
  console.log(`\nDone! Added ${added} more unique Indian listings. Total owned by ${TARGET_USERNAME}: ${totalOwned}`);
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error("Failed:", err);
  process.exit(1);
});
