const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
  {
    productNo: {
      type: String,
      required: true,
      trim: true
    },
    name: {
      type: String,
      required: true,
      trim: true
    },
    model: {
      type: String,
      required: true,
      trim: true
    },
    price: {
      type: Number,
      required: true,
      min: 0
    },
    inQuantity: {
      type: Number,
      required: true,
      min: 0,
      default: 0
    },
    inTime: {
      type: Date,
      default: Date.now
    },
    outQuantity: {
      type: Number,
      required: true,
      min: 0,
      default: 0
    },
    outTime: {
      type: Date
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("Product", productSchema);