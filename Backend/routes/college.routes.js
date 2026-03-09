import express from "express";
import multer from "multer";
import fs from "fs";
import axios from "axios";
import FormData from "form-data";
import { ethers } from "ethers";
import Certificate from "../models/CertificateRequest.js";
import { protect, restrictTo } from "../middleware/auth.middleware.js";

import StorageABI from "../../Blockchain/artifacts/contracts/CertificateStorage.sol/CertificateStorage.json" with { type: "json" };

const router = express.Router();

/* ============================================================
   MULTER CONFIG (Secure)
============================================================ */
const upload = multer({
  dest: "uploads/",
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype !== "application/pdf") {
      cb(new Error("Only PDF files allowed"));
    } else {
      cb(null, true);
    }
  }
});

/* ============================================================
   PROVIDER + STORAGE CONTRACT
============================================================ */
const provider = new ethers.JsonRpcProvider(process.env.RPC_URL);

const storageContract = new ethers.Contract(
  process.env.CERTIFICATE_STORAGE_ADDRESS,
  StorageABI.abi,
  provider
);

/* ============================================================
   STEP 1: UPLOAD TO IPFS
============================================================ */
router.post(
  "/upload-ipfs",
  protect,
  restrictTo("hei"),
  upload.single("file"),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const formData = new FormData();
      formData.append("file", fs.createReadStream(req.file.path));

      const pinataRes = await axios.post(
        "https://api.pinata.cloud/pinning/pinFileToIPFS",
        formData,
        {
          maxBodyLength: Infinity,
          headers: {
            ...formData.getHeaders(),
            pinata_api_key: process.env.PINATA_API_KEY,
            pinata_secret_api_key: process.env.PINATA_API_SECRET,
          },
        }
      );

      fs.unlinkSync(req.file.path);

      return res.status(200).json({
        message: "Uploaded to IPFS ✅",
        cid: pinataRes.data.IpfsHash,
      });

    } catch (err) {
      if (req.file && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }

      console.error("IPFS ERROR:", err.message);
      return res.status(500).json({ message: "IPFS Upload Failed" });
    }
  }
);

/* ============================================================
   STEP 2: VERIFY SIGNATURE + SAVE TO DB
============================================================ */
router.post(
  "/submit-certificate",
  protect,
  restrictTo("hei"),
  async (req, res) => {
    try {
      const {
        studentWallet,
        studentName,
        degreeId,
        cid,
        collegeSignature,
        boardAddress
      } = req.body;
      console.log("studentWallet:", studentWallet);
console.log("studentName:", studentName);
console.log("degreeId:", degreeId);
console.log("cid:", cid);
console.log("boardAddress:", boardAddress);
console.log("collegeSignature:", collegeSignature);
console.log("user wallet:", req.user?.wallet);
console.log("issuer:", process.env.CERTIFICATE_ISSUER_ADDRESS);
      /* ================= BASIC VALIDATION ================= */
      if (!studentWallet || !studentName || !degreeId || !cid || !collegeSignature || !boardAddress) {
        return res.status(400).json({ message: "Missing required fields" });
      }

      if (boardAddress === ethers.ZeroAddress) {
        return res.status(400).json({ message: "Invalid board address" });
      }

      if (!req.user || !req.user.wallet) {
        return res.status(401).json({ message: "Unauthorized - Wallet missing" });
      }

      const collegeWallet = req.user.wallet;

      /* ================= FETCH NONCE ================= */
const nonce = await storageContract.boardNonce(boardAddress);

/* ================= HASH (MATCH FRONTEND) ================= */
const networkChainId = Number(process.env.CHAIN_ID || 31337);

const hash = ethers.keccak256(
  ethers.AbiCoder.defaultAbiCoder().encode(
    ["uint256","address","address","address","address","bytes32","string","uint256"],
    [
      networkChainId,
      process.env.CERTIFICATE_ISSUER_ADDRESS,
      boardAddress,
      studentWallet,
      collegeWallet,
      degreeId,
      cid,
      nonce
    ]
  )
);

console.log("\n==== BACKEND HASH DEBUG ====");
console.log("STUDENT:", studentWallet);
console.log("COLLEGE:", collegeWallet);
console.log("DEGREE:", degreeId);
console.log("CID:", cid);
console.log("NONCE:", nonce.toString());
console.log("HASH:", hash);

/* ================= VERIFY ================= */
const recoveed = ethers.verifyMessage(
  ethers.getBytes(hash),
  collegeSignature
);

console.log("RECOVERED:", recoveed);
console.log("EXPECTED:", collegeWallet);

      /* ================= VERIFY SIGNATURE ================= */
      let recovered;

      try {
        recovered = ethers.verifyMessage(
          ethers.getBytes(hash),
          collegeSignature
        );
      } catch (verifyErr) {
        return res.status(400).json({ message: "Invalid signature format" });
      }

      if (!recovered) {
        return res.status(400).json({ message: "Signature recovery failed" });
      }

      if (recovered.toLowerCase() !== collegeWallet.toLowerCase()) {
        return res.status(401).json({ message: "Invalid Signature ❌" });
      }

      /* ================= SAVE TO DATABASE ================= */
      const certificate = await Certificate.create({
        studentWallet,
        studentName,
        collegeWallet,
        degreeId,
        cid,
        nonce: Number(nonce),
        collegeSignature,
        collegeEmail: req.user.email,
        status: "PENDING"
      });

      return res.status(201).json({
        message: "Certificate Submitted Successfully ✅",
        certificate
      });

    } catch (err) {
      console.error("DATABASE ERROR:", err.message);
      return res.status(500).json({ message: "Server Error" });
    }
  }
);

export default router;