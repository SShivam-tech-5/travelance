const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });


require("dotenv").config();

// Require DNS module
const dns = require("dns");

// Set Google DNS servers
dns.setServers(["8.8.8.8", "8.8.4.4"]);
const mongoose=require("mongoose");
const initData=require("./data.js");
const Listing=require("../models/listing.js");
// const axios = require("axios");
const dbUrl=process.env.ATLASDB_URL;
main().then(()=>{
    console.log("connected to db");
}).catch((err)=>{
    console.log(err);
});
async function main(){
    await mongoose.connect(dbUrl);
}

const initDB=async()=>{
    await Listing.deleteMany({});
     initData.data=initData.data.map((obj)=>({...obj,owner:"6aa420c48d4494a67186f868", category: "Boat"}));
    await Listing.insertMany(initData.data);
    console.log("data was initialized");

};
initDB();
// initDB.js
// initDB.js

