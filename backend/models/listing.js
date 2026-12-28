const mongoose=require("mongoose");
const Schema=mongoose.Schema;
const Review=require("./review.js");
const listingSchema=new Schema({
   title:{
    type:String,
    required:true,
    },
   description:String,
   images: [
  {
    url: String,
    filename: String,
  }
],
   price:Number,
   location:String,
   country:String,
   reviews:[{
      type:Schema.Types.ObjectId,
      ref:"Review",
   },
],
 owner:{
   type:Schema.Types.ObjectId,
   ref:"User"
 },
  geometry: {
    type: {
      type: String, // GeoJSON type
      enum: ["Point"], // only "Point" type is allowed
      required: true
    },
    coordinates: {
      type: [Number], // [lng, lat]
      required: true
    }
  },
  category: {
    type: String,
    enum: [
      "Trending",
      "Rooms",
      "Iconic cities",
      "Mountain",
      "Castles",
      "Amazing Pools",
      "Camping",
      "Farms",
      "Arctic",
      "Domes",
      "Boat",
      "Beachfront",
      "Heritage",
      "Desert",
      "Lakefront",
      "Treehouse",
      "Luxury",
      "Cabins",
      "Spiritual",
      "Wildlife",
      "Wellness",
      "Countryside"
    ],
    required: true
  }

});

listingSchema.post("findOneAndDelete",async(listing)=>{
   if(listing){
     await Review.deleteMany({_id:{$in:listing.reviews}});
   }
   
});


const Listing=mongoose.model("listing",listingSchema);
module.exports=Listing;



// const mongoose=require("mongoose");
// const Schema=mongoose.Schema;
// const Review=require("./review.js");
// const listingSchema=new Schema({
//    title:{
//     type:String,
//     required:true,
//     },
//    description:String,
//    images: [
//   {
//     url: String,
//     filename: String,
//   }
// ],
//    price:Number,
//    location:String,
//    country:String,
//    reviews:[{
//       type:Schema.Types.ObjectId,
//       ref:"Review",
//    },
// ],
//  owner:{
//    type:Schema.Types.ObjectId,
//    ref:"User"
//  },
//   geometry: {
//     type: {
//       type: String, // GeoJSON type
//       enum: ["Point"], // only "Point" type is allowed
//       default: "Point"
//     },
//     coordinates: {
//       type: [Number], // [lng, lat]
//       default: [0, 0]
//     }
//   },
//   category: {
//     type: String,
//     enum: [
//       "Trending",
//       "Rooms",
//       "Iconic cities",
//       "Mountain",
//       "Castles",
//       "Amazing Pools",
//       "Camping",
//       "Farms",
//       "Arctic",
//       "Domes",
//       "Boat"
//     ],
//     required: true
//   }

// });

// listingSchema.post("findOneAndDelete",async(listing)=>{
//    if(listing){
//      await Review.deleteMany({_id:{$in:listing.reviews}});
//    }
   
// });


// const Listing=mongoose.model("listing",listingSchema);
// module.exports=Listing;