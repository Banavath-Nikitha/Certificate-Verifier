import express from "express";
import Certificate from "../models/CertificateRequest.js";
import College from "../models/College.js";
import { protect, restrictTo } from "../middleware/auth.middleware.js";

const router = express.Router();

/* =====================================================
    CERTIFICATE REQUESTS (Asynchronous Flow)
===================================================== */

/**
 * @route   GET /board/pending-certificates
 * @desc    Fetch all certificates submitted by colleges with PENDING status
 */
router.get(
  "/pending-certificates",
  protect,
  restrictTo("board"),
  async (req, res) => {
    try {
      // Find certificates awaiting board signature
      const requests = await Certificate.find({ status: "PENDING" }).sort({ createdAt: -1 });
      res.json({ requests });
    } catch (err) {
      console.error("Failed to fetch certificate requests:", err);
      res.status(500).json({ message: "Failed to fetch requests" });
    }
  }
);

/**
 * @route   POST /board/mark-issued/:id
 * @desc    Update DB status after the Board successfully submits the Tx to Blockchain
 */
router.post(
  "/mark-issued/:id",
  protect,
  restrictTo("board"),
  async (req, res) => {
    try {
      const certificate = await Certificate.findById(req.params.id);
      if (!certificate)
        return res.status(404).json({ message: "Certificate request not found" });

      certificate.status = "ISSUED"; // Match the enum in your model
      await certificate.save();

      res.json({ message: "Status updated to ISSUED on Blockchain ✅", certificate });
    } catch (err) {
      console.error("Status update failed:", err);
      res.status(500).json({ message: "Failed to update status" });
    }
  }
);

/* =====================================================
    COLLEGE MANAGEMENT
===================================================== */

// Get all colleges
router.get(
  "/colleges",
  protect,
  restrictTo("board"),
  async (req, res) => {
    try {
      const colleges = await College.find();
      res.json(colleges);
    } catch (err) {
      console.error("Failed to fetch colleges:", err);
      res.status(500).json({ message: "Failed to fetch colleges" });
    }
  }
);

// Approve or add a college
router.post(
  "/colleges",
  protect,
  restrictTo("board"),
  async (req, res) => {
    try {
      const { name, wallet } = req.body;
      if (!name || !wallet)
        return res.status(400).json({ message: "Name and wallet required" });

      const existing = await College.findOne({ wallet });
      if (existing) {
        existing.status = "approved";
        existing.name = name;
        await existing.save();
        return res.json({ message: "College re-approved", college: existing });
      }

      const college = await College.create({ name, wallet, status: "approved" });
      res.json({ message: "College approved", college });
    } catch (err) {
      console.error("College approval failed:", err);
      res.status(500).json({ message: "College approval failed" });
    }
  }
);

// Revoke a college
router.post(
  "/colleges/revoke",
  protect,
  restrictTo("board"),
  async (req, res) => {
    try {
      const { wallet } = req.body;
      if (!wallet) return res.status(400).json({ message: "Wallet required" });

      const college = await College.findOne({ wallet });
      if (!college) return res.status(404).json({ message: "College not found" });

      college.status = "revoked";
      await college.save();

      res.json({ message: "College revoked", college });
    } catch (err) {
      console.error("College revocation failed:", err);
      res.status(500).json({ message: "College revocation failed" });
    }
  }
);

export default router;