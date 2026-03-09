import { useState, useEffect } from "react";
import { ethers } from "ethers";
import SupremeABI from "../../../../Blockchain/artifacts/contracts/SupremeAuthority.sol/SupremeAuthority.json";
import { SUPREME_AUTHORITY_ADDRESS } from "../../config/Contract";

import ApproveBoard from "./ApproveBoard";
import BoardsList from "./BoardList";
import RevokeStudent from "./RevokeStudent";
import RevokeCollege from "./RevokeCollege";

export default function SupremeDashboard() {
  const [refresh, setRefresh] = useState(false);
  const [paused, setPaused] = useState(false);
  const [loadingPause, setLoadingPause] = useState(false);
  const [wallet, setWallet] = useState("");
  const [isSupreme, setIsSupreme] = useState(false);

  useEffect(() => {
    init();
  }, [refresh]);

  const init = async () => {
    try {
      if (!window.ethereum) return;

      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const address = await signer.getAddress();
      setWallet(address);

      const contract = new ethers.Contract(
        SUPREME_AUTHORITY_ADDRESS,
        SupremeABI.abi,
        provider
      );

      const supreme = await contract.supreme();
      setIsSupreme(address.toLowerCase() === supreme.toLowerCase());

      const status = await contract.isSystemPaused();
      setPaused(status);

    } catch (err) {
      console.error(err);
    }
  };

  const pauseSystem = async () => {
    try {
      setLoadingPause(true);

      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();

      const contract = new ethers.Contract(
        SUPREME_AUTHORITY_ADDRESS,
        SupremeABI.abi,
        signer
      );

      const tx = await contract.pauseSystem();
      await tx.wait();

      setRefresh(!refresh);
    } catch (err) {
      alert(err.reason || err.message);
    } finally {
      setLoadingPause(false);
    }
  };

  const unpauseSystem = async () => {
    try {
      setLoadingPause(true);

      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();

      const contract = new ethers.Contract(
        SUPREME_AUTHORITY_ADDRESS,
        SupremeABI.abi,
        signer
      );

      const tx = await contract.unpauseSystem();
      await tx.wait();

      setRefresh(!refresh);
    } catch (err) {
      alert(err.reason || err.message);
    } finally {
      setLoadingPause(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0F1A] text-white px-6 py-8">

      {/* HEADER */}
      <div className="max-w-7xl mx-auto mb-10">
        <h1 className="text-3xl font-semibold tracking-tight">
          Supreme Authority Dashboard
        </h1>

        <p className="text-gray-400 mt-2 text-sm">
          Manage boards, colleges, students and system state
        </p>

        <div className="mt-4 text-xs text-gray-500 break-all">
          {wallet}
        </div>

        {!isSupreme && (
          <div className="mt-2 text-red-500 text-sm font-medium">
            Unauthorized access
          </div>
        )}
      </div>

      {/* STATUS */}
      <div className="max-w-7xl mx-auto grid md:grid-cols-3 gap-6 mb-10">

        <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-6 rounded-2xl">
          <p className="text-xs text-gray-400 mb-2">System Status</p>
          <p className={`text-lg font-semibold ${paused ? "text-red-400" : "text-green-400"}`}>
            {paused ? "Paused" : "Active"}
          </p>
        </div>

        <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-6 rounded-2xl">
          <p className="text-xs text-gray-400 mb-2">Access Level</p>
          <p className={`text-lg font-semibold ${isSupreme ? "text-green-400" : "text-red-400"}`}>
            {isSupreme ? "Supreme Authority" : "Restricted"}
          </p>
        </div>

        <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-6 rounded-2xl">
          <p className="text-xs text-gray-400 mb-4">System Control</p>

          {!paused ? (
            <button
              onClick={pauseSystem}
              disabled={loadingPause || !isSupreme}
              className="w-full bg-yellow-500/90 hover:bg-yellow-400 text-black text-sm font-medium py-3 rounded-xl transition disabled:opacity-40"
            >
              {loadingPause ? "Processing..." : "Pause System"}
            </button>
          ) : (
            <button
              onClick={unpauseSystem}
              disabled={loadingPause || !isSupreme}
              className="w-full bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium py-3 rounded-xl transition disabled:opacity-40"
            >
              {loadingPause ? "Processing..." : "Unpause System"}
            </button>
          )}
        </div>

      </div>

      {/* MAIN */}
      <div className="max-w-7xl mx-auto grid lg:grid-cols-3 gap-8">

        <div className="lg:col-span-2 space-y-8">

          <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
            <h2 className="text-sm text-gray-400 mb-4">Board Management</h2>
            <ApproveBoard onBoardApproved={() => setRefresh(!refresh)} />
          </div>

          <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
            <h2 className="text-sm text-gray-400 mb-4">Student Control</h2>
            <RevokeStudent />
          </div>

          <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
            <h2 className="text-sm text-gray-400 mb-4">College Control</h2>
            <RevokeCollege />
          </div>

        </div>

        <div>
          <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
            <h2 className="text-sm text-gray-400 mb-4">Approved Boards</h2>
            <BoardsList key={refresh} />
          </div>
        </div>

      </div>

    </div>
  );
}