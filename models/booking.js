const mongoose = require("mongoose");
const Schema = mongoose.Schema;
const Counter = require("./counter"); // path sahi rakho

const bookingSchema = new Schema({
  listing: {
    type: Schema.Types.ObjectId,
    ref: "listing",
    required: true,
  },
  user: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  checkIn: {
    type: Date,
    required: true,
  },
  checkOut: {
    type: Date,
    required: true,
  },
  totalPrice: {
    type: Number,
    required: true,
  },
  paymentMethod: {
    type: String,
    enum: ["cash", "online"],
    required: true,
    default: "cash",
  },
  paymentStatus: {
    type: String,
    enum: ["pending", "paid", "failed"],
    default: "pending",
  },
  razorpayOrderId: {
    type: String,
    default: null,
  },
  razorpayPaymentId: {
    type: String,
    default: null,
  },
  receiptNumber: {
    type: String,
    unique: true,
    sparse: true, // ✅ null values won't trigger a duplicate key error
  },
 
    
},
{ timestamps: true }
);

// ✅ Safe atomic counter
bookingSchema.pre("save", async function (next) {
  if (!this.receiptNumber) {
    const counter = await Counter.findOneAndUpdate(
      { name: "bookingReceipt" },
      { $inc: { value: 1 } },
      { new: true, upsert: true }
    );
    const pad = String(counter.value).padStart(6, "0");
    this.receiptNumber = `WL-${new Date().getFullYear()}-${pad}`;
  }
  next();
});

module.exports = mongoose.model("Booking", bookingSchema);