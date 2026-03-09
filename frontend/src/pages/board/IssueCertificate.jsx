import { useState, useEffect } from "react";
import { ethers } from "ethers";
import axios from "axios";
import { FaSync, FaCopy } from "react-icons/fa";

import SupremeABI from "../../../../Blockchain/artifacts/contracts/SupremeAuthority.sol/SupremeAuthority.json";
import StorageABI from "../../../../Blockchain/artifacts/contracts/CertificateStorage.sol/CertificateStorage.json";
import BoardABI from "../../../../Blockchain/artifacts/contracts/BoardAuthority.sol/BoardAuthority.json";
import IssuerABI from "../../../../Blockchain/artifacts/contracts/CertificateIssuer.sol/CertificateIssuer.json";

import {
  SUPREME_AUTHORITY_ADDRESS,
  CERTIFICATE_STORAGE_ADDRESS,
  CERTIFICATE_ISSUER_ADDRESS,
  BOARD_AUTHORITY_ADDRESS,
} from "../../config/Contract";

/* ✅ CLEAN HELPER */
const clean = (v) => v?.trim().replace(/^s0x/, "0x");

export default function IssueCertificate() {
  const [pendingRequests, setPendingRequests] = useState([]);
  const [selected, setSelected] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [paused, setPaused] = useState(false);
  const [isBoardApproved, setIsBoardApproved] = useState(false);

  /* ================= INIT ================= */
  useEffect(() => {
    const init = async () => {
      try {
        const provider = new ethers.BrowserProvider(window.ethereum);
        const signer = await provider.getSigner();
        const boardAddress = await signer.getAddress();

        const supreme = new ethers.Contract(
          clean(SUPREME_AUTHORITY_ADDRESS),
          SupremeABI.abi,
          provider
        );

        const approved = await supreme.isApprovedBoard(boardAddress);
        const pausedState = await supreme.isSystemPaused();

        setIsBoardApproved(approved);
        setPaused(pausedState);
      } catch (err) {
        console.error("INIT ERROR:", err);
      }
    };

    init();
  }, []);

  /* ================= FETCH ================= */
  const fetchPending = async () => {
    try {
      setFetching(true);
      const token = localStorage.getItem("btcnv_token");

      const res = await axios.get(
        "http://localhost:5000/board/pending-certificates",
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setPendingRequests(res.data.requests || []);
    } catch (err) {
      console.error("FETCH ERROR:", err);
    } finally {
      setFetching(false);
    }
  };

  useEffect(() => {
    if (isBoardApproved) fetchPending();
  }, [isBoardApproved]);

  /* ================= HELPERS ================= */
  const toggleSelect = (id) => {
    setSelected((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : [...prev, id]
    );
  };

  const copy = (text) => {
    navigator.clipboard.writeText(text);
  };

  /* ================= BATCH APPROVE ================= */
const approveBatch = async () => {
    try {
        if (paused) return alert("🚨 System paused");

        const selectedRequests = pendingRequests.filter((r) =>
            selected.includes(r._id)
        );

        if (selectedRequests.length === 0)
            return alert("Select requests first ❌");

        setLoading(true);

        const provider = new ethers.BrowserProvider(window.ethereum);
        const signer = await provider.getSigner();
        const boardAddress = await signer.getAddress();
        const network = await provider.getNetwork();

        const supreme = new ethers.Contract(
            clean(SUPREME_AUTHORITY_ADDRESS),
            SupremeABI.abi,
            provider
        );

        const board = new ethers.Contract(
            clean(BOARD_AUTHORITY_ADDRESS),
            BoardABI.abi,
            provider
        );

        const storage = new ethers.Contract(
            clean(CERTIFICATE_STORAGE_ADDRESS),
            StorageABI.abi,
            provider
        );

        const issuer = new ethers.Contract(
            clean(CERTIFICATE_ISSUER_ADDRESS),
            IssuerABI.abi,
            signer
        );

        // VALIDATE BOARD
        if (!(await supreme.isApprovedBoard(boardAddress))) {
            alert("Not approved board ❌");
            return;
        }

        let onChainNonce = Number(await storage.boardNonce(boardAddress));

        const token = localStorage.getItem("btcnv_token");

        for (const req of selectedRequests) {
            try {
                const student = clean(req.studentWallet);
                const college = clean(req.collegeWallet);
                const degreeIdBytes = req.degreeId.startsWith("0x") ? req.degreeId : ethers.id(req.degreeId);

                // Generate hash for signature verification
                const hash = ethers.keccak256(
                    ethers.AbiCoder.defaultAbiCoder().encode(
                        ["uint256", "address", "address", "address", "address", "bytes32", "string", "uint256"],
                        [
                            network.chainId,
                            clean(CERTIFICATE_ISSUER_ADDRESS),
                            boardAddress,
                            student,
                            college,
                            degreeIdBytes,
                            req.cid,
                            req.nonce
                        ]
                    )
                );

                console.log("Hash generated:", hash);

                // Verify the College Signature
                const recoveredCollege = ethers.verifyMessage(ethers.getBytes(hash), req.collegeSignature);
                console.log("Recovered College Signature:", recoveredCollege);
                console.log("Expected College Address:", college);

                if (clean(recoveredCollege) !== clean(college)) {
                    console.error(`Invalid College Signature for request ${req._id}. Expected: ${college}, Got: ${recoveredCollege}`);
                    continue; 
                }

                // Sign as Board Authority
                const boardSignature = await signer.signMessage(ethers.getBytes(hash));
                console.log("Board Signature:", boardSignature);

                // Execute the transaction
                const tx = await issuer.issueCertificate(
                    student,
                    college,
                    degreeIdBytes,
                    req.cid,
                    boardSignature,
                    req.collegeSignature
                );

                console.log("Transaction Sent:", tx.hash);
                await tx.wait();

                // Update DB after success
                await axios.post(
                    `http://localhost:5000/board/mark-issued/${req._id}`,
                    {},
                    { headers: { Authorization: `Bearer ${token}` } }
                );

                onChainNonce++;

            } catch (innerErr) {
                console.error("Transaction Failed for request:", req._id, innerErr);
            }
        }

        alert("✅ Batch completed");
        setSelected([]);
        fetchPending();

    } catch (err) {
        console.error("BATCH ERROR:", err);
        alert("Batch failed ❌");
    } finally {
        setLoading(false);
    }
};

  /* ================= UI ================= */

  if (!isBoardApproved) {
    return (
      <div className="p-6 bg-red-600 text-white rounded-xl">
        ❌ Wallet not approved as Board
      </div>
    );
  }

  return (
    <div className="space-y-6">

      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-emerald-400">
          🎓 Certificate Approvals
        </h2>

        <button
          onClick={fetchPending}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-white"
        >
          <FaSync /> Refresh
        </button>
      </div>

      {paused && (
        <div className="bg-red-500/20 border border-red-500 p-4 rounded-xl text-red-400 font-semibold">
          🚨 System is paused
        </div>
      )}

      <div className="flex justify-between items-center">
        <p className="text-gray-400 text-sm">
          Selected: {selected.length}
        </p>

        <button
          onClick={approveBatch}
          disabled={loading || paused}
          className="px-6 py-2 bg-emerald-600 hover:bg-emerald-500 rounded-lg font-semibold text-white"
        >
          {loading ? "Processing..." : "Approve Selected"}
        </button>
      </div>

      {fetching ? (
        <p className="text-gray-400">Loading...</p>
      ) : pendingRequests.length === 0 ? (
        <p className="text-emerald-400">No pending requests ✅</p>
      ) : (
        <div className="grid gap-4">
          {pendingRequests.map((req) => (
            <div
              key={req._id}
              className={`p-5 rounded-xl border ${
                selected.includes(req._id)
                  ? "border-emerald-500 bg-emerald-500/10"
                  : "border-gray-700 bg-gray-900"
              }`}
            >
              <div className="flex justify-between items-center">

                <div className="space-y-1 text-sm">
                  <p>
                    Student:{" "}
                    <span className="font-mono">
                      {req.studentWallet.slice(0, 6)}...
                      {req.studentWallet.slice(-4)}
                    </span>
                  </p>

                  <p>Degree ID: {req.degreeId}</p>
                  <p>Nonce: {req.nonce}</p>
                </div>

                <div className="flex gap-3 items-center">
                  <button
                    onClick={() => copy(req.studentWallet)}
                    className="text-gray-400 hover:text-white"
                  >
                    <FaCopy />
                  </button>

                  <button
                    onClick={() => toggleSelect(req._id)}
                    className={`px-4 py-2 rounded ${
                      selected.includes(req._id)
                        ? "bg-emerald-600"
                        : "bg-gray-700"
                    }`}
                  >
                    {selected.includes(req._id)
                      ? "Selected"
                      : "Select"}
                  </button>
                </div>

              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}