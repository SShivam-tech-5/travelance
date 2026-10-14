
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
    // My Listings (owner's own listings)
router.get("/my-listings", isLoggedIn, wrapAsync(listingController.myListings));

// Category filter route
// IMPORTANT: This must come BEFORE the "/:id" route, otherwise Express will
// match "/listings/category/Trending" against "/:id" (where id = "category")
// and Listing.findById("category") will throw a CastError.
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
// This must also come BEFORE "/:id", otherwise a GET to "/listings/<id>/edit"
// could be matched by the "/:id" route depending on route order.
router.get("/:id/edit",isLoggedIn,isOwner,wrapAsync(listingController.renderEditForm));

    router
  .route("/:id")
  .get(wrapAsync(listingController.showListing))
  .put(isLoggedIn, isOwner, upload.array("listing[images]", 5), validateListing, wrapAsync(listingController.updateListing))
  .delete(isLoggedIn, isOwner, wrapAsync(listingController.destroyListing));





  
  

  module.exports=router;