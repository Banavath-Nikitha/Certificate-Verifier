import { useEffect, useState } from "react";
import { ethers } from "ethers";
import SupremeABI from "../../../../Blockchain/artifacts/contracts/SupremeAuthority.sol/SupremeAuthority.json";
import { SUPREME_AUTHORITY_ADDRESS } from "../../config/Contract";

import SubmitCertificate from "./SubmitCertificate";

export default function CollegeDashboard() {
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const checkPause = async () => {
      try {
        const provider = new ethers.BrowserProvider(window.ethereum);

        const supreme = new ethers.Contract(
          SUPREME_AUTHORITY_ADDRESS,
          SupremeABI.abi,
          provider
        );

        const status = await supreme.isSystemPaused();
        setPaused(status);
      } catch (err) {
        console.error(err);
      }
    };

    checkPause();
  }, []);

  return (
    <div className="min-h-screen bg-[#0B0F1A] text-white px-6 py-8">

      {/* HEADER */}
      <div className="max-w-7xl mx-auto mb-10 flex justify-between items-start">

        <div>
          <h1 className="text-3xl font-semibold tracking-tight">
            College Dashboard
          </h1>

          <p className="text-sm text-gray-400 mt-2">
            Certificate issuance and management
          </p>
        </div>

        <div className="flex gap-3">

          <span className="text-xs px-4 py-1 rounded-full bg-white/5 border border-white/10 text-gray-300">
            Authorized
          </span>

          <span
            className={`text-xs px-4 py-1 rounded-full border ${
              paused
                ? "bg-red-500/10 text-red-400 border-red-500/20"
                : "bg-green-500/10 text-green-400 border-green-500/20"
            }`}
          >
            {paused ? "Paused" : "Active"}
          </span>

        </div>
      </div>

      {/* ALERT */}
      {paused && (
        <div className="max-w-7xl mx-auto mb-6">
          <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-xl text-sm">
            Certificate issuance is currently disabled
          </div>
        </div>
      )}

      {/* STATS */}
      <div className="max-w-7xl mx-auto grid md:grid-cols-3 gap-6 mb-10">

        <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-6 rounded-2xl">
          <p className="text-xs text-gray-400 mb-2">Certificates Issued</p>
          <p className="text-2xl font-semibold">--</p>
          <p className="text-xs text-gray-500 mt-1">Coming soon</p>
        </div>

        <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-6 rounded-2xl">
          <p className="text-xs text-gray-400 mb-2">Allowed Degrees</p>
          <p className="text-2xl font-semibold">--</p>
          <p className="text-xs text-gray-500 mt-1">Auto fetched</p>
        </div>

        <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-6 rounded-2xl">
          <p className="text-xs text-gray-400 mb-2">Batch Efficiency</p>
          <p className="text-2xl font-semibold">High</p>
          <p className="text-xs text-gray-500 mt-1">Optimized</p>
        </div>

      </div>

      {/* INFO GRID */}
      <div className="max-w-7xl mx-auto grid lg:grid-cols-3 gap-6 mb-10">

        <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
          <h2 className="text-sm text-gray-400 mb-4">Workflow</h2>

          <ul className="space-y-2 text-sm text-gray-300">
            <li>Upload certificate file</li>
            <li>Generate signature</li>
            <li>Submit to backend</li>
            <li>Board verification</li>
            <li>Blockchain issuance</li>
            <li>Public verification enabled</li>
          </ul>
        </div>

        <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
          <h2 className="text-sm text-gray-400 mb-4">Best Practices</h2>

          <ul className="space-y-2 text-sm text-gray-300">
            <li>Verify student wallet address</li>
            <li>Use correct degree mapping</li>
            <li>Prefer batch upload</li>
            <li>Avoid duplicates</li>
            <li>Keep file size optimized</li>
          </ul>
        </div>

        <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
          <h2 className="text-sm text-gray-400 mb-4">Security Status</h2>

          <ul className="space-y-2 text-sm text-gray-300">
            <li>Wallet authentication active</li>
            <li>Signature required</li>
            <li>On-chain validation enabled</li>
            <li>Replay protection active</li>
            <li>Backend sync online</li>
          </ul>
        </div>

      </div>

      {/* SUBMIT PANEL */}
      <div className="max-w-7xl mx-auto">
        <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
          <SubmitCertificate paused={paused} />
        </div>
      </div>

    </div>
  );
}