
const express=require("express");
const router=express.Router();
const wrapAsync=require("../utils/wrapAsync.js");
const ExpressError=require("../utils/ExpressError.js");
const {listingSchema}=require("../schema.js");
const Listing=require("../models/listing.js");
const {isLoggedIn, isOwner,validateListing}=require("../middleware.js");
const listingController=require("../controllers/listings.js");
const multer=require("multer");
const {storage}=require("../cloudConfig.js");
const upload=multer({storage});



router
  .route("/")
  .get(wrapAsync(listingController.index))
  .post(isLoggedIn, upload.array("listing[images]", 5), // max 5 photos
    validateListing,
    wrapAsync(listingController.createListing));

      // NEW ROUTE
     router.get("/new",isLoggedIn,listingController.renderNewForm);

    //  search
     router.get("/search", listingController.searchListings);
    //  new aaj kiya 
    // My Listings (owner ki apni listings)
router.get("/my-listings", isLoggedIn, wrapAsync(listingController.myListings));

// Category filter route
// IMPORTANT: ye "/:id" route se PEHLE hona chahiye, warna Express
// "/listings/category/Trending" ko "/:id" route se match kar dega
// (id = "category") aur Listing.findById("category") CastError dega.
router.get("/category/:category", async (req, res) => {
  try {
    const category = req.params.category;
    const listings = await Listing.find({ category });
    res.render("listings/category", { listings, category });
  } catch (err) {
    console.error(err);
    res.send("Error fetching category listings");
  }
});

// Edit route
// Ye bhi "/:id" se pehle hona zaroori hai, warna "/listings/<id>/edit"
// ka GET request "/:id" route ko match kar sakta hai depending on order.
router.get("/:id/edit",isLoggedIn,isOwner,wrapAsync(listingController.renderEditForm));

    router
  .route("/:id")
  .get(wrapAsync(listingController.showListing))
  .put(isLoggedIn, isOwner, upload.array("listing[images]", 5), validateListing, wrapAsync(listingController.updateListing))
  .delete(isLoggedIn, isOwner, wrapAsync(listingController.destroyListing));





  
  

  module.exports=router;