


const Listing=require("../models/listing");
const axios = require("axios");

async function geocodeAddress(address) {
  const apiKey = process.env.MAP_TOKEN;
  const url = `https://api.maptiler.com/geocoding/${encodeURIComponent(address)}.json?key=${apiKey}`;

  const response = await axios.get(url);
  if (response.data.features.length > 0) {
    return response.data.features[0].geometry.coordinates; // [lng, lat]
  }
  return null;
}


module.exports.index=async(req,res)=>{
   const allListing= await Listing.find({});
   res.render("listings/index.ejs",{allListing});
   };

   module.exports.renderNewForm=(req,res)=>{
      res.render("listings/new.ejs");
    }; 

    module.exports.showListing=async(req,res)=>{
  let {id}=req.params;
    const listing = await Listing.findById(id).populate({path:"reviews",populate:{
      path:"author",
    },}).populate("owner");
    if(!listing){
      req.flash("error","Listing you requested for does not exist !");
       return res.redirect("/listings");
    }
    console.log(listing);
    res.render("listings/show.ejs",{listing});
};
// ye mai comment kar raha hu check karne ke kiye 
module.exports.createListing = async (req, res, next) => {
  const newListing = new Listing(req.body.listing);
  newListing.owner = req.user._id;

  if (req.files && req.files.length > 0) {
    newListing.images = req.files.map(f => ({
      url: f.path,
      filename: f.filename
    }));
  }

  // geometry schema mein required hai, isliye geocoding fail hone par bhi
  // ek fallback coordinate dena zaroori hai, warna newListing.save() ValidationError dega
  let coords = null;
  try {
    coords = await geocodeAddress(req.body.listing.location);
  } catch (err) {
    console.error("Geocoding failed:", err.message);
  }

  newListing.geometry = {
    type: "Point",
    coordinates: coords || [0, 0] // fallback agar address geocode na ho paaye
  };

  if (!coords) {
    req.flash("error", "Location map par sahi se nahi mil paayi, listing phir bhi bana di gayi hai.");
  }

  await newListing.save();
  req.flash("success", "New Listing Created!");
  res.redirect("/listings");
};

  module.exports.renderEditForm=async(req,res)=>{
 let {id}=req.params;
    const listing = await Listing.findById(id);
    if(!listing){
      req.flash("error","Listing you requested for does not exist !");
       return res.redirect("/listings");
    }
     // schema mein "image" nahi, "images" array hai - pehli image ka url lo, agar images hi na ho toh empty string
     let originalImageUrl = (listing.images && listing.images.length > 0) ? listing.images[0].url : "";
     if (originalImageUrl) {
       originalImageUrl = originalImageUrl.replace("/upload","/upload/h_250,w_250");
     }
    res.render("listings/edit.ejs",{listing,originalImageUrl});
 };

module.exports.updateListing = async (req, res) => {
  let {id} = req.params;

  // findByIdAndUpdate bina {new:true} ke OLD document return karta hai,
  // isliye pehle fresh document nikalo aur .set() se update karo taaki
  // ek hi .save() call mein sab changes consistently save hon
  let listing = await Listing.findById(id);
  if (!listing) {
    req.flash("error", "Listing you requested for does not exist !");
    return res.redirect("/listings");
  }

  listing.set(req.body.listing);

  if (req.body.listing.location) {
    try {
      const coords = await geocodeAddress(req.body.listing.location);
      if (coords) {
        listing.geometry = {
          type: "Point",
          coordinates: coords
        };
      }
    } catch (err) {
      console.error("Geocoding failed:", err.message);
    }
  }

  // ✅ Naye images add karo (replace nahi, add karo)
  if (req.files && req.files.length > 0) {
    const newImages = req.files.map(f => ({
      url: f.path,
      filename: f.filename
    }));
    listing.images.push(...newImages);
  }

  await listing.save();
  req.flash("success", "Listing Updated!");
  res.redirect(`/listings/${id}`);
};

  module.exports.destroyListing=async(req,res)=>{
         let {id}=req.params;
       let deletedListing=  await Listing.findByIdAndDelete(id);
       console.log(deletedListing);
       req.flash("success","Listing Deleted !");
       res.redirect("/listings");
    
    
      };

      //  
  module.exports.searchListings = async (req, res) => {
  let query = req.query.q;

  try {
    // Ensure query is always a string
    if (!query || typeof query !== "string") {
      query = "";
    }

    console.log("Search query:", query);

    // user input mein regex special characters (., *, (, etc.) escape karo
    // warna invalid regex se error ya unexpected match ho sakta hai
    const safeQuery = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    // Flexible search: title OR location OR category OR country
    const listings = await Listing.find({
      $or: [
        { title: { $regex: safeQuery, $options: "i" } },
        { location: { $regex: safeQuery, $options: "i" } },
        { category: { $regex: safeQuery, $options: "i" } },
        { country: { $regex: safeQuery, $options: "i" } }
      ]
    });

    res.render("listings/searchResults", { listings, query });
  } catch (err) {
    console.error(err);
    req.flash("error", "Search failed!");
    res.redirect("/listings");
  }
};



// new abhi 
module.exports.myListings = async (req, res) => {
  const userId = req.user._id;
  const myListing = await Listing.find({ owner: userId });
  res.render("listings/myListings.ejs", { myListing });
};


