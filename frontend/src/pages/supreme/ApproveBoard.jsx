import { useState, useEffect } from "react";
import { ethers } from "ethers";
import SupremeABI from "../../../../Blockchain/artifacts/contracts/SupremeAuthority.sol/SupremeAuthority.json";
import { SUPREME_AUTHORITY_ADDRESS } from "../../config/Contract";

export default function ApproveBoard({ onBoardApproved }) {
  const [mode, setMode] = useState("single"); // single | batch

  const [boardWallet, setBoardWallet] = useState("");
  const [boardName, setBoardName] = useState("");

  const [batchWallets, setBatchWallets] = useState("");
  const [batchNames, setBatchNames] = useState("");

  const [degreeOptions, setDegreeOptions] = useState([]);
  const [selectedDegrees, setSelectedDegrees] = useState([]);

  const [loading, setLoading] = useState(false);
  const [isSupreme, setIsSupreme] = useState(false);

  /* ============================================================
      INIT
  ============================================================ */
  useEffect(() => {
    init();
  }, []);

  const init = async () => {
    try {
      if (!window.ethereum) return;

      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const wallet = await signer.getAddress();

      const contract = new ethers.Contract(
        SUPREME_AUTHORITY_ADDRESS,
        SupremeABI.abi,
        provider
      );

      const supreme = await contract.supreme();
      setIsSupreme(wallet.toLowerCase() === supreme.toLowerCase());

      const degrees = await contract.getAllDegrees();

      setDegreeOptions(
        degrees.map((d) => ({
          id: d.degreeId,
          name: d.name,
        }))
      );

    } catch (err) {
      console.error(err);
    }
  };

  /* ============================================================
      DEGREE SELECT
  ============================================================ */
  const toggleDegree = (id) => {
    setSelectedDegrees((prev) =>
      prev.includes(id)
        ? prev.filter((d) => d !== id)
        : [...prev, id]
    );
  };

  /* ============================================================
      SINGLE APPROVAL
  ============================================================ */
  const approveSingle = async () => {
    try {
      if (!ethers.isAddress(boardWallet)) return alert("Invalid wallet");
      if (!boardName) return alert("Name required");

      setLoading(true);

      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();

      const contract = new ethers.Contract(
        SUPREME_AUTHORITY_ADDRESS,
        SupremeABI.abi,
        signer
      );

      const tx = await contract.approveBoardWithDegrees(
        boardWallet,
        boardName,
        selectedDegrees
      );

      await tx.wait();

      alert("✅ Board Approved");
      setBoardWallet("");
      setBoardName("");
      setSelectedDegrees([]);
      onBoardApproved?.();

    } catch (err) {
      alert(err.reason || err.message);
    } finally {
      setLoading(false);
    }
  };

  /* ============================================================
      BATCH APPROVAL
  ============================================================ */
  const approveBatch = async () => {
    try {
      const wallets = batchWallets.split(",").map((w) => w.trim());
      const names = batchNames.split(",").map((n) => n.trim());

      if (wallets.length !== names.length)
        return alert("Wallets & Names mismatch");

      setLoading(true);

      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();

      const contract = new ethers.Contract(
        SUPREME_AUTHORITY_ADDRESS,
        SupremeABI.abi,
        signer
      );

      const tx = await contract.batchApproveBoards(
        wallets,
        names,
        selectedDegrees
      );

      await tx.wait();

      alert("✅ Batch Approved");
      setBatchWallets("");
      setBatchNames("");
      setSelectedDegrees([]);
      onBoardApproved?.();

    } catch (err) {
      alert(err.reason || err.message);
    } finally {
      setLoading(false);
    }
  };

  /* ============================================================
      REVOKE
  ============================================================ */
  const revokeBoard = async () => {
    try {
      if (!ethers.isAddress(boardWallet))
        return alert("Invalid wallet");

      setLoading(true);

      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();

      const contract = new ethers.Contract(
        SUPREME_AUTHORITY_ADDRESS,
        SupremeABI.abi,
        signer
      );

      const tx = await contract.revokeBoard(boardWallet);
      await tx.wait();

      alert("❌ Board Revoked");
      onBoardApproved?.();

    } catch (err) {
      alert(err.reason || err.message);
    } finally {
      setLoading(false);
    }
  };

  /* ============================================================
      UI
  ============================================================ */
  return (
    <div className="bg-gray-900 border border-green-500 rounded-2xl p-6 shadow-lg space-y-6">

      <h2 className="text-2xl font-bold text-green-400 text-center">
        Board Management
      </h2>

      {/* MODE SWITCH */}
      <div className="flex gap-2">
        <button
          onClick={() => setMode("single")}
          className={`flex-1 p-2 rounded ${
            mode === "single"
              ? "bg-green-500 text-black"
              : "bg-gray-700"
          }`}
        >
          Single
        </button>
        <button
          onClick={() => setMode("batch")}
          className={`flex-1 p-2 rounded ${
            mode === "batch"
              ? "bg-green-500 text-black"
              : "bg-gray-700"
          }`}
        >
          Batch
        </button>
      </div>

      {/* INPUTS */}
      {mode === "single" ? (
        <>
          <input
            placeholder="Board Name"
            value={boardName}
            onChange={(e) => setBoardName(e.target.value)}
            className="w-full p-2 bg-gray-800 rounded"
          />

          <input
            placeholder="Board Wallet"
            value={boardWallet}
            onChange={(e) => setBoardWallet(e.target.value)}
            className="w-full p-2 bg-gray-800 rounded"
          />
        </>
      ) : (
        <>
          <textarea
            placeholder="Wallets (comma separated)"
            value={batchWallets}
            onChange={(e) => setBatchWallets(e.target.value)}
            className="w-full p-2 bg-gray-800 rounded"
          />
          <textarea
            placeholder="Names (comma separated)"
            value={batchNames}
            onChange={(e) => setBatchNames(e.target.value)}
            className="w-full p-2 bg-gray-800 rounded"
          />
        </>
      )}

      {/* DEGREE SELECT */}
      <div>
        <p className="text-green-400 mb-2">Assign Degrees</p>

        <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto">
          {degreeOptions.map((d) => (
            <button
              key={d.id}
              onClick={() => toggleDegree(d.id)}
              className={`p-2 rounded text-sm ${
                selectedDegrees.includes(d.id)
                  ? "bg-green-500 text-black"
                  : "bg-gray-700"
              }`}
            >
              {d.name}
            </button>
          ))}
        </div>
      </div>

      {/* ACTIONS */}
      <div className="flex gap-3">
        {mode === "single" ? (
          <>
            <button
              onClick={approveSingle}
              disabled={!isSupreme || loading}
              className="flex-1 bg-green-600 p-2 rounded"
            >
              Approve
            </button>

            <button
              onClick={revokeBoard}
              disabled={!isSupreme || loading}
              className="flex-1 bg-red-600 p-2 rounded"
            >
              Revoke
            </button>
          </>
        ) : (
          <button
            onClick={approveBatch}
            disabled={!isSupreme || loading}
            className="w-full bg-green-600 p-2 rounded"
          >
            Batch Approve
          </button>
        )}
      </div>
    </div>
  );
}