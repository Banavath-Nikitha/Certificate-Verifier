import { useEffect, useState, useCallback } from "react";
import { ethers } from "ethers";
import axios from "axios";

// ABIs
import SupremeABI from "../../../../Blockchain/artifacts/contracts/SupremeAuthority.sol/SupremeAuthority.json";
import BoardABI from "../../../../Blockchain/artifacts/contracts/BoardAuthority.sol/BoardAuthority.json";
import StorageABI from "../../../../Blockchain/artifacts/contracts/CertificateStorage.sol/CertificateStorage.json";

// Contract Addresses
import {
  SUPREME_AUTHORITY_ADDRESS,
  BOARD_AUTHORITY_ADDRESS,
  CERTIFICATE_STORAGE_ADDRESS,
  CERTIFICATE_ISSUER_ADDRESS,
} from "../../config/Contract";

export default function SubmitCertificate({ paused }) {
  const [mode, setMode] = useState("single");
  const [studentWallet, setStudentWallet] = useState("");
  const [selectedDegree, setSelectedDegree] = useState("");
  const [file, setFile] = useState(null);
  const [batchData, setBatchData] = useState([]);
  const [degrees, setDegrees] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [studentName, setStudentName] = useState("");

  // ============================================================
  // FETCH ALLOWED DEGREES
  // ============================================================
  const fetchDegrees = useCallback(async () => {
    try {
      if (!window.ethereum) return;

      setFetching(true);

      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const college = await signer.getAddress();

      const supreme = new ethers.Contract(
        SUPREME_AUTHORITY_ADDRESS,
        SupremeABI.abi,
        provider
      );

      const board = new ethers.Contract(
        BOARD_AUTHORITY_ADDRESS,
        BoardABI.abi,
        provider
      );

      const systemPaused = await supreme.isSystemPaused();
      if (systemPaused) {
        setDegrees([]);
        return;
      }

      const boardAddr = await board.getCollegeBoard(college);
      if (boardAddr === ethers.ZeroAddress) {
        setDegrees([]);
        return;
      }

      const allDegrees = await supreme.getAllDegrees();
      const allowed = [];

      for (let d of allDegrees) {
        const isAllowed = await board.isCollegeAllowedForDegree(
          boardAddr,
          college,
          d.degreeId
        );

        if (isAllowed) {
          allowed.push({
            degreeId: d.degreeId,
            name: d.name,
          });
        }
      }

      setDegrees(allowed);
    } catch (err) {
      console.error(err);
      setDegrees([]);
    } finally {
      setFetching(false);
    }
  }, []);

  useEffect(() => {
    fetchDegrees();
  }, [fetchDegrees]);

  // ============================================================
  // SINGLE SUBMIT
  // ============================================================
  const handleSingle = async () => {
    if (paused) return alert("System paused ❌");
    if (!studentWallet || !selectedDegree || !file)
      return alert("All fields required ❌");

    try {
      setLoading(true);

      const token = localStorage.getItem("btcnv_token");

      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const college = await signer.getAddress();

      const board = new ethers.Contract(
        BOARD_AUTHORITY_ADDRESS,
        BoardABI.abi,
        provider
      );

      const storage = new ethers.Contract(
        CERTIFICATE_STORAGE_ADDRESS,
        StorageABI.abi,
        provider
      );

      const boardAddr = await board.getCollegeBoard(college);
      const nonce = await storage.boardNonce(boardAddr);

      // Upload File to IPFS
      const formData = new FormData();
      formData.append("file", file);

      const upload = await axios.post(
        "http://localhost:5000/college/upload-ipfs",
        formData,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const cid = upload.data.cid;

      const network = await provider.getNetwork();

      const hash = ethers.keccak256(
        ethers.AbiCoder.defaultAbiCoder().encode(
          ["uint256", "address", "address", "address", "address", "bytes32", "string", "uint256"],
          [
            network.chainId,
            CERTIFICATE_ISSUER_ADDRESS,
            boardAddr,
            studentWallet,
            college,
            selectedDegree,
            cid,
            nonce
          ]
        )
      );

      console.log("Hash for signing:", hash);
      const signature = await signer.signMessage(ethers.getBytes(hash));

      // Submit certificate data to the backend
      await axios.post(
        "http://localhost:5000/college/submit-certificate",
        {
          studentWallet,
          studentName,
          degreeId: selectedDegree,
          cid,
          collegeSignature: signature,
          boardAddress: boardAddr,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      alert("Certificate Issued ✅");
      setStudentWallet("");
      setSelectedDegree("");
      setFile(null);
    } catch (err) {
      console.error(err);
      alert("Submission failed ❌");
    } finally {
      setLoading(false);
    }
  };

  // ============================================================
  // BATCH SUBMIT
  // ============================================================
  const handleBatch = async () => {
    if (paused) return alert("System paused ❌");
    if (!batchData.length) return alert("No batch data ❌");

    try {
      setLoading(true);

      const token = localStorage.getItem("btcnv_token");

      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const college = await signer.getAddress();

      const board = new ethers.Contract(
        BOARD_AUTHORITY_ADDRESS,
        BoardABI.abi,
        provider
      );

      const storage = new ethers.Contract(
        CERTIFICATE_STORAGE_ADDRESS,
        StorageABI.abi,
        provider
      );

      const boardAddr = await board.getCollegeBoard(college);
      let nonce = await storage.boardNonce(boardAddr);

      const network = await provider.getNetwork();
      const processed = [];

      for (let item of batchData) {
        const hash = ethers.keccak256(
          ethers.AbiCoder.defaultAbiCoder().encode(
            ["uint256", "address", "address", "address", "address", "bytes32", "string", "uint256"],
            [
              network.chainId,
              CERTIFICATE_ISSUER_ADDRESS,
              boardAddr,
              item.studentWallet,
              college,
              selectedDegree,
              item.cid,
              nonce
            ]
          )
        );

        const signature = await signer.signMessage(ethers.getBytes(hash));

        processed.push({
          ...item,
          signature,
          nonce: Number(nonce),
        });

        nonce++;
      }

      await axios.post(
        "http://localhost:5000/college/batch-submit",
        { certificates: processed },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      alert("Batch Issued ✅");
    } catch (err) {
      console.error(err);
      alert("Batch failed ❌");
    } finally {
      setLoading(false);
    }
  };

  // ============================================================
  // UI
  // ============================================================
  return (
    <div className="max-w-3xl mx-auto bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-8 space-y-8">
      {/* HEADER */}
      <div>
        <h2 className="text-xl font-semibold">Certificate Issuance</h2>
        <p className="text-sm text-gray-400 mt-1">Issue certificates individually or in batch mode</p>
      </div>

      {/* MODE SWITCH */}
      <div className="flex gap-2 bg-white/5 p-1 rounded-xl border border-white/10">
        <button
          onClick={() => setMode("single")}
          className={`flex-1 py-2 rounded-lg text-sm ${mode === "single" ? "bg-white text-black" : "text-gray-400"}`}
        >
          Single
        </button>

        <button
          onClick={() => setMode("batch")}
          className={`flex-1 py-2 rounded-lg text-sm ${mode === "batch" ? "bg-white text-black" : "text-gray-400"}`}
        >
          Batch
        </button>
      </div>

      {/* LOADING */}
      {fetching && <p className="text-sm text-gray-400">Fetching allowed degrees...</p>}

      {/* SINGLE MODE */}
      {mode === "single" && (
        <div className="space-y-5">
          {/* STUDENT */}
          <div>
            <label className="text-xs text-gray-400">Student Wallet</label>
            <input
              value={studentWallet}
              onChange={(e) => setStudentWallet(e.target.value)}
              className="w-full mt-1 px-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:outline-none focus:border-white/30"
              placeholder="0x..."
            />
          </div>

          <div>
            <label className="text-xs text-gray-400">Student Name</label>
            <input
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              className="w-full mt-1 px-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:outline-none focus:border-white/30"
              placeholder="Enter student name"
            />
          </div>

          {/* DEGREE */}
          <div>
            <label className="text-xs text-gray-400">Degree</label>
            <select
              value={selectedDegree}
              onChange={(e) => setSelectedDegree(e.target.value)}
              className="w-full mt-1 px-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:outline-none"
            >
              <option value="">Select degree</option>
              {degrees.map((d) => (
                <option key={d.degreeId} value={d.degreeId}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          {/* FILE */}
          <div>
            <label className="text-xs text-gray-400">Certificate File</label>
            <div className="mt-2 border border-dashed border-white/20 rounded-xl p-6 text-center text-sm text-gray-400">
              <input
                type="file"
                onChange={(e) => setFile(e.target.files[0])}
                className="w-full text-sm"
              />
              <p className="mt-2">Upload PDF or image</p>
            </div>
          </div>

          {/* ACTION */}
          <button
            onClick={handleSingle}
            disabled={loading || paused}
            className="w-full py-3 rounded-xl bg-white text-black font-medium hover:opacity-90 transition disabled:opacity-50"
          >
            {loading ? "Processing..." : "Submit Certificate"}
          </button>
        </div>
      )}

      {/* BATCH MODE */}
      {mode === "batch" && (
        <div className="space-y-5">
          <div>
            <label className="text-xs text-gray-400">Batch JSON</label>
            <textarea
              placeholder='[{"student":"0x...","degreeId":"0x...","cid":"Qm..."}]'
              onChange={(e) => {
                try {
                  setBatchData(JSON.parse(e.target.value || "[]"));
                } catch {
                  setBatchData([]);
                }
              }}
              className="w-full mt-1 h-40 p-4 rounded-xl bg-white/5 border border-white/10 focus:outline-none"
            />
          </div>

          <button
            onClick={handleBatch}
            disabled={loading || paused}
            className="w-full py-3 rounded-xl bg-white text-black font-medium hover:opacity-90 transition disabled:opacity-50"
          >
            {loading ? "Processing..." : "Submit Batch"}
          </button>
        </div>
      )}
    </div>
  );
}