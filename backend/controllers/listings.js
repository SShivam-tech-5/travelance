const Listing = require("../models/listing");
const axios = require("axios");
const { cloudinary } = require("../cloudConfig.js");

async function geocodeAddress(address) {
  const apiKey = process.env.MAP_TOKEN;
  if (!apiKey || !address) return null;
  const url = `https://api.maptiler.com/geocoding/${encodeURIComponent(address)}.json?key=${apiKey}`;
  const response = await axios.get(url);
  if (response.data.features && response.data.features.length > 0) {
    return response.data.features[0].geometry.coordinates; // [lng, lat]
  }
  return null;
}

module.exports.index = async (req, res) => {
  const listings = await Listing.find({}).populate("reviews", "rating");
  res.json({ listings });
};

module.exports.showListing = async (req, res) => {
  const { id } = req.params;
  const listing = await Listing.findById(id)
    .populate({
      path: "reviews",
      populate: {
        path: "author",
        select: "_id username",
      },
    })
    .populate("owner", "_id username");

  if (!listing) {
    return res.status(404).json({ error: "Listing you requested does not exist." });
  }
  res.json({ listing });
};

module.exports.createListing = async (req, res) => {
  const newListing = new Listing(req.body.listing);
  newListing.owner = req.user._id;

  if (req.files && req.files.length > 0) {
    newListing.images = req.files.map((f) => ({
      url: f.path,
      filename: f.filename,
    }));
  }

  let coords = null;
  try {
    coords = await geocodeAddress(req.body.listing.location);
  } catch (err) {
    console.error("Geocoding failed:", err.message);
  }

  newListing.geometry = {
    type: "Point",
    coordinates: coords || [0, 0],
  };

  await newListing.save();

  res.status(201).json({
    listing: newListing,
    message: "New listing created!",
    warning: coords
      ? null
      : "Location could not be found on the map accurately, but your listing was still created.",
  });
};

module.exports.updateListing = async (req, res) => {
  const { id } = req.params;
  const listing = await Listing.findById(id);
  if (!listing) {
    return res.status(404).json({ error: "Listing you requested does not exist." });
  }

  listing.set(req.body.listing);

  if (req.body.listing.location) {
    try {
      const coords = await geocodeAddress(req.body.listing.location);
      if (coords) {
        listing.geometry = {
          type: "Point",
          coordinates: coords,
        };
      }
    } catch (err) {
      console.error("Geocoding failed:", err.message);
    }
  }

  // Remove existing images selected for deletion
  let deleteImages = req.body.deleteImages;
  if (deleteImages) {
    if (!Array.isArray(deleteImages)) deleteImages = [deleteImages];
    const toRemove = deleteImages.filter(Boolean);
    if (toRemove.length > 0) {
      listing.images = listing.images.filter((img) => !toRemove.includes(img.filename));
      for (const filename of toRemove) {
        try {
          await cloudinary.uploader.destroy(filename);
        } catch (err) {
          console.error("Cloudinary delete warning:", err.message);
        }
      }
    }
  }

  // Append newly uploaded images (do not overwrite remaining ones)
  if (req.files && req.files.length > 0) {
    const newImages = req.files.map((f) => ({
      url: f.path,
      filename: f.filename,
    }));
    listing.images.push(...newImages);
  }

  await listing.save();
  res.json({ listing, message: "Listing updated!" });
};

module.exports.destroyListing = async (req, res) => {
  const { id } = req.params;
  const deletedListing = await Listing.findByIdAndDelete(id);
  if (!deletedListing) {
    return res.status(404).json({ error: "Listing not found." });
  }
  res.json({ message: "Listing deleted!" });
};

module.exports.searchListings = async (req, res) => {
  let query = req.query.q;
  if (!query || typeof query !== "string") {
    query = "";
  }
  const safeQuery = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  const listings = await Listing.find({
    $or: [
      { title: { $regex: safeQuery, $options: "i" } },
      { location: { $regex: safeQuery, $options: "i" } },
      { category: { $regex: safeQuery, $options: "i" } },
      { country: { $regex: safeQuery, $options: "i" } },
    ],
  }).populate("reviews", "rating");

  res.json({ listings, query });
};

module.exports.getByCategory = async (req, res) => {
  const { category } = req.params;
  const listings = await Listing.find({ category }).populate("reviews", "rating");
  res.json({ listings, category });
};

module.exports.myListings = async (req, res) => {
  const listings = await Listing.find({ owner: req.user._id }).populate("reviews", "rating");
  res.json({ listings });
};
