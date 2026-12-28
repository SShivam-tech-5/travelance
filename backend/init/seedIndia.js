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

const DESTINATIONS = [
  {
    key: "goa",
    title: "Cliffside Pool Retreat in North Goa",
    description:
      "Soak in the coastal breeze near Vagator and Palolem beaches in North Goa. A vibrant tropical escape surrounded by swaying palms, golden sunsets, beach shacks, and lively seaside cafes.",
    price: 8500,
    location: "Vagator, Goa",
    country: "India",
    category: "Amazing Pools",
    coordinates: [73.7336, 15.5989],
    queries: ["Palolem beach Goa", "Vagator beach Goa", "Goa resort beach palm trees"],
  },
  {
    key: "manali",
    title: "Cedarwood Pine Cabin in Old Manali",
    description:
      "Nestled among towering deodar forests and snow-dusted peaks in Old Manali. Wake up to crisp Himalayan air, riverside trails, warm timber interiors, and panoramic views of Solang Valley.",
    price: 4200,
    location: "Old Manali, Himachal Pradesh",
    country: "India",
    category: "Mountain",
    coordinates: [77.1811, 32.2564],
    queries: ["Manali Himachal Pradesh mountains", "Solang Valley Manali", "Old Manali valley"],
  },
  {
    key: "jaipur",
    title: "Royal Sandstone Heritage Haveli in Jaipur",
    description:
      "Live the timeless grandeur of the Pink City inside a restored heritage haveli near Hawa Mahal and Amber Fort. Features sandstone arches, courtyard fountains, and sunset rooftop dining.",
    price: 6800,
    location: "Jaipur, Rajasthan",
    country: "India",
    category: "Castles",
    coordinates: [75.7873, 26.9124],
    queries: ["Amber Fort Jaipur Rajasthan", "Hawa Mahal Jaipur", "Jal Mahal Jaipur"],
  },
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
    queries: ["Lake Pichola Udaipur palace", "Udaipur City Palace sunset", "Taj Lake Palace Udaipur"],
  },
  {
    key: "alleppey",
    title: "Luxury Kettuvallam Houseboat in Alleppey",
    description:
      "Drift gently through Kerala's emerald palm-fringed backwaters aboard a traditional thatched houseboat. Includes a breezy sun deck, authentic Malabar cuisine, and calm sunrise views.",
    price: 5600,
    location: "Alleppey, Kerala",
    country: "India",
    category: "Boat",
    coordinates: [76.3388, 9.4981],
    queries: ["Alleppey houseboat Kerala backwaters", "Alappuzha backwaters boat", "Vembanad Lake houseboat"],
  },
  {
    key: "munnar",
    title: "Misty Tea Estate Bungalow in Munnar",
    description:
      "Unplug amidst rolling green tea plantations and mist-draped Western Ghats hills in Munnar. Enjoy morning estate walks, fresh mountain tea, and quiet evenings above the clouds.",
    price: 3800,
    location: "Munnar, Kerala",
    country: "India",
    category: "Farms",
    coordinates: [77.0595, 10.0889],
    queries: ["Munnar tea plantation Kerala", "Munnar hills misty landscape", "Tea garden Munnar"],
  },
  {
    key: "rishikesh",
    title: "Riverside Sanctuary in Rishikesh",
    description:
      "Peaceful stay beside the turquoise waters of the sacred Ganges in Rishikesh. Ideal for morning yoga, suspension-bridge walks, Himalayan foothills trekking, and evening river aarti.",
    price: 2900,
    location: "Rishikesh, Uttarakhand",
    country: "India",
    category: "Camping",
    coordinates: [78.2676, 30.0869],
    queries: ["Rishikesh Ganges river view", "Lakshman Jhula Rishikesh", "Rishikesh Uttarakhand bridge river"],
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
    queries: ["Pangong Lake Ladakh", "Leh Ladakh mountains monastery", "Nubra Valley Ladakh"],
  },
  {
    key: "coorg",
    title: "Coffee Plantation Estate in Coorg",
    description:
      "Tucked inside lush Arabica coffee and spice hills in Kodagu. Relax on wide timber verandas, savour traditional Kodava meals, and explore hidden waterfalls nearby.",
    price: 4500,
    location: "Madikeri, Coorg, Karnataka",
    country: "India",
    category: "Farms",
    coordinates: [75.7382, 12.4244],
    queries: ["Coorg coffee plantation Karnataka", "Abbey Falls Coorg", "Kodagu hills landscape"],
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
    queries: ["Shimla Himachal Pradesh view", "Christ Church Shimla Ridge", "Shimla hills snow"],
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
    queries: ["Radhanagar Beach Havelock Island", "Havelock Island Andaman sea", "Andaman Nicobar beach turquoise"],
  },
  {
    key: "varanasi",
    title: "Sacred Ghats Sunrise House in Varanasi",
    description:
      "Atmospheric riverside heritage home overlooking the ancient sandstone ghats of Varanasi. Watch sunrise boats glide past golden temple spires from the peaceful rooftop terrace.",
    price: 2600,
    location: "Varanasi, Uttar Pradesh",
    country: "India",
    category: "Iconic cities",
    coordinates: [83.0067, 25.2896],
    queries: ["Varanasi ghats sunrise Ganges", "Dashashwamedh Ghat Varanasi", "Assi Ghat Varanasi boats"],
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
    queries: ["Marine Drive Mumbai skyline", "Gateway of India Mumbai", "Bandra Worli Sea Link Mumbai"],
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
    queries: ["Jaisalmer Fort Rajasthan golden", "Sam Sand Dunes Jaisalmer Thar", "Jaisalmer desert sunset"],
  },
];

const usedSourceUrls = new Set();

function isGoodImageTitle(title = "") {
  const lower = title.toLowerCase();
  const bad = ["map", "logo", "icon", "flag", "coat of arms", "diagram", "stamp", "coin", "plaque", "sign", "svg", "pdf", "tiff", "painting", "engraving", "plan", "sketch"];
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
      gsrnamespace: 6, // File:
      gsrlimit: 10,
      gsrsearch: `${query} filetype:bitmap`,
      prop: "imageinfo",
      iiprop: "url|size|mime",
      iiurlwidth: 1200,
    },
  });

  const pages = resp.data?.query?.pages;
  if (!pages) return null;

  const candidates = Object.values(pages)
    .filter((p) => p.imageinfo && p.imageinfo[0])
    .map((p) => ({
      title: p.title,
      info: p.imageinfo[0],
    }))
    .filter(({ title, info }) => {
      if (!isGoodImageTitle(title)) return false;
      const mime = info.mime || "";
      if (!mime.startsWith("image/jpeg") && !mime.startsWith("image/png")) return false;
      const w = info.width || 0;
      const h = info.height || 0;
      if (w < 800 || h < 500) return false;
      // Prefer landscape images for our 4:3 / mosaic cards
      const ratio = w / h;
      if (ratio < 1.1 || ratio > 2.2) return false;
      const src = info.thumburl || info.url;
      if (!src || usedSourceUrls.has(src)) return false;
      return true;
    });

  if (candidates.length === 0) return null;
  const pick = candidates[0];
  const srcUrl = pick.info.thumburl || pick.info.url;
  usedSourceUrls.add(srcUrl);
  return { url: srcUrl, title: pick.title };
}

async function uploadToCloudinary(imageUrl, publicId) {
  const imgResp = await axios.get(imageUrl, {
    headers: HEADERS,
    responseType: "arraybuffer",
    timeout: 20000,
  });
  const base64 = Buffer.from(imgResp.data).toString("base64");
  const mime = imgResp.headers["content-type"] || "image/jpeg";
  const dataUri = `data:${mime};base64,${base64}`;

  const result = await cloudinary.uploader.upload(dataUri, {
    folder: "wanderlust_DEV/india_seed",
    public_id: publicId,
    overwrite: true,
    resource_type: "image",
  });

  return {
    url: result.secure_url,
    filename: result.public_id,
  };
}

async function run() {
  await mongoose.connect(process.env.ATLASDB_URL);
  console.log("Connected to MongoDB Atlas.");

  const user = await User.findOne({ username: TARGET_USERNAME });
  if (!user) {
    throw new Error(`User "${TARGET_USERNAME}" not found in database!`);
  }
  console.log(`Using owner "${TARGET_USERNAME}" (${user._id})\n`);

  let added = 0;

  for (const dest of DESTINATIONS) {
    const existing = await Listing.findOne({ title: dest.title });
    if (existing) {
      console.log(`SKIP (exists): ${dest.title}`);
      continue;
    }

    const uploadedImages = [];
    for (let i = 0; i < dest.queries.length; i++) {
      const q = dest.queries[i];
      try {
        const found = await searchWikimediaImage(q);
        if (!found) {
          console.log(`  No match for query: "${q}"`);
          continue;
        }
        console.log(`  Found [${dest.key} #${i + 1}]: ${found.title}`);
        const cloudImg = await uploadToCloudinary(found.url, `${dest.key}_${i + 1}`);
        uploadedImages.push(cloudImg);
      } catch (err) {
        console.log(`  WARN [${dest.key} #${i + 1}] (${q}): ${err.message}`);
      }
    }

    if (uploadedImages.length === 0) {
      console.log(`FAILED (no images uploaded): ${dest.title}`);
      continue;
    }

    const doc = new Listing({
      title: dest.title,
      description: dest.description,
      images: uploadedImages,
      price: dest.price,
      location: dest.location,
      country: dest.country,
      category: dest.category,
      geometry: {
        type: "Point",
        coordinates: dest.coordinates,
      },
      owner: user._id,
    });

    await doc.save();
    added += 1;
    console.log(`ADDED (${uploadedImages.length} unique photos): ${dest.title} — ${dest.location}\n`);
  }

  const totalOwned = await Listing.countDocuments({ owner: user._id });
  console.log(`Done! Added ${added} Indian listings with unique Cloudinary-hosted photos.`);
  console.log(`Total listings owned by ${TARGET_USERNAME}: ${totalOwned}`);
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
