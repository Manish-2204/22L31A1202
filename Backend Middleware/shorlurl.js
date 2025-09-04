import express from "express";
import shortid from "shortid";
import { Url } from "../models/Url.js";
import validator from "validator";

const router = express.Router();

function computeExpiry(validity) {
  const minutes = parseInt(validity, 10);
  const expiry = new Date();
  expiry.setMinutes(expiry.getMinutes() + minutes);
  return expiry;
}

router.post("/", async (req, res) => {
  try {
    const { url, validity = 30, shortcode } = req.body;

    if (!url || !validator.isURL(url, { require_protocol: true })) {
      return res.status(400).json({ error: "url is required and must be a valid absolute URL (include http/https)" });
    }

    const validityInt = parseInt(validity, 10);
    if (Number.isNaN(validityInt) || validityInt <= 0) {
      return res.status(400).json({ error: "validity must be a positive integer representing minutes" });
    }

    let shortIdToUse = shortcode ? String(shortcode) : shortid.generate();

    if (shortcode) {
      if (!/^[A-Za-z0-9_-]{4,32}$/.test(shortcode)) {
        return res.status(400).json({ error: "shortcode (if provided) must be 4-32 chars, alphanumeric, - or _ allowed" });
      }
      const exists = await Url.findOne({ shortId: shortIdToUse });
      if (exists) {
        return res.status(409).json({ error: "shortcode already in use" });
      }
    } else {
      let attempts = 0;
      while (attempts < 5) {
        const maybe = shortid.generate();
        const exists = await Url.findOne({ shortId: maybe });
        if (!exists) {
          shortIdToUse = maybe;
          break;
        }
        attempts++;
      }
      if (!shortIdToUse) shortIdToUse = `${shortid.generate()}${Date.now().toString(36)}`;
    }

    const expiry = computeExpiry(validityInt);

    const newUrl = await Url.create({
      longUrl: url,
      shortId: shortIdToUse,
      expiry
    });

    const host = process.env.HOST || `${req.protocol}://${req.get("host")}`;
    return res.status(201).json({
      shortlink: `${host}/${newUrl.shortId}`,
      expiry: newUrl.expiry.toISOString()
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: "shortcode collision, try again" });
    }
    console.error(err);
    return res.status(500).json({ error: "Server error" });
  }
});

router.get("/:shortId", async (req, res) => {
  try {
    const { shortId } = req.params;
    const urlDoc = await Url.findOne({ shortId });
    if (!urlDoc) return res.status(404).json({ error: "shortlink not found" });

    if (new Date() > urlDoc.expiry) {
      return res.status(410).json({ error: "shortlink expired" }); // 410 Gone
    }

    const click = {
      timestamp: new Date(),
      referrer: req.get("referer") || req.get("referrer") || null,
      ip: req.ip || req.headers["x-forwarded-for"] || req.connection?.remoteAddress || null
    };

    urlDoc.clicks = (urlDoc.clicks || 0) + 1;
    urlDoc.clickRecords.push(click);
    await urlDoc.save();

    return res.redirect(urlDoc.longUrl);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Server error" });
  }
});

router.get("/:shortId/stats", async (req, res) => {
  try {
    const { shortId } = req.params;
    const urlDoc = await Url.findOne({ shortId }).lean();
    if (!urlDoc) return res.status(404).json({ error: "shortlink not found" });

    const host = process.env.HOST || `${req.protocol}://${req.get("host")}`;
    const stats = {
      shortlink: `${host}/${urlDoc.shortId}`,
      longUrl: urlDoc.longUrl,
      createdAt: urlDoc.createdAt,
      expiry: urlDoc.expiry,
      clicks: urlDoc.clicks || 0,
      clickRecords: urlDoc.clickRecords.map(c => ({
        timestamp: c.timestamp,
        referrer: c.referrer,
        ip: c.ip
      }))
    };

    return res.json(stats);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Server error" });
  }
});

export default router;
