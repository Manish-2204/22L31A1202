
import mongoose from "mongoose";

const clickSchema = new mongoose.Schema({
  timestamp: { type: Date, default: Date.now },
  referrer: { type: String, default: null },
  ip: { type: String, default: null }
}, { _id: false });

const urlSchema = new mongoose.Schema({
  longUrl: { type: String, required: true },
  shortId: { type: String, required: true, unique: true },
  createdAt: { type: Date, default: Date.now },
  expiry: { type: Date, required: true },
  clicks: { type: Number, default: 0 },
  clickRecords: { type: [clickSchema], default: [] }
});

export const Url = mongoose.model("Url", urlSchema);
