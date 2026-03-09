import { useEffect, useState, useCallback } from "react";
import { ethers } from "ethers";
import { QRCodeCanvas } from "qrcode.react";
import { motion } from "framer-motion";

import StorageABI from "../../../../Blockchain/artifacts/contracts/CertificateStorage.sol/CertificateStorage.json";
import { CERTIFICATE_STORAGE_ADDRESS } from "../../config/Contract";

export default function Certificates() {
  const [certificates, setCertificates] = useState([]);
  const [wallet, setWallet] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchCertificates = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      if (!window.ethereum) {
        setError("MetaMask not detected");
        return;
      }

      const provider = new ethers.BrowserProvider(window.ethereum);
      const accounts = await provider.listAccounts();

      if (!accounts.length) {
        setError("Connect wallet first");
        return;
      }

      const studentWallet = accounts[0].address;
      setWallet(studentWallet);

      const contract = new ethers.Contract(
        CERTIFICATE_STORAGE_ADDRESS,
        StorageABI.abi,
        provider
      );

      // 1. Get the array of certificate IDs for this student
      const certIds = await contract.getStudentCertificates(studentWallet);

      // 2. Fetch the actual certificate data for each ID
      const certPromises = certIds.map((id) => contract.getCertificate(id));
      const certData = await Promise.all(certPromises);

      // 3. Map the data using strict array indices to avoid ABI naming issues
      // Struct Layout: 0: certId, 1: student, 2: board, 3: college, 4: degreeId, 5: cid, 6: issuedAt, 7: revoked
      const formatted = certData.map((cert) => ({
        certId: cert[0].toString(),
        studentWallet: cert[1],
        boardWallet: cert[2],
        collegeWallet: cert[3],
        degreeId: cert[4],
        ipfsCID: cert[5],
        issuedAt: Number(cert[6]),
        revoked: cert[7], 
      }));

      setCertificates(formatted);

    } catch (err) {
      console.error(err);
      setError("Failed to fetch certificates");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCertificates();

    if (window.ethereum) {
      window.ethereum.on("accountsChanged", fetchCertificates);
    }

    return () => {
      if (window.ethereum) {
        window.ethereum.removeListener("accountsChanged", fetchCertificates);
      }
    };
  }, [fetchCertificates]);

  const filteredCertificates = certificates.filter((c) => {
    if (filter === "ACTIVE") return c.revoked === false;
    if (filter === "REVOKED") return c.revoked === true;
    return true;
  });

  const shorten = (addr) =>
    addr ? `${addr.slice(0, 6)}...${addr.slice(-4)}` : "";

  const copyCID = async (cid) => {
    await navigator.clipboard.writeText(cid);
    alert("CID copied!");
  };

  const downloadFromIPFS = (cid) => {
    window.open(`https://ipfs.io/ipfs/${cid}`, "_blank");
  };

  return (
    <div className="bg-white/10 backdrop-blur-lg border border-white/20 rounded-2xl shadow-2xl p-8">

      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-3xl font-bold text-white">
            My Certificates
          </h2>
          <p className="text-sm text-gray-300">
            Wallet: {shorten(wallet)}
          </p>
        </div>

        <div className="flex gap-3">
          {["ALL", "ACTIVE", "REVOKED"].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-1 rounded-lg text-sm font-semibold transition ${
                filter === f
                  ? "bg-indigo-600 text-white"
                  : "bg-white/20 text-gray-200 hover:bg-white/30"
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {loading && (
        <div className="text-center text-gray-300 py-10">
          Loading certificates...
        </div>
      )}

      {error && (
        <div className="text-center text-red-300 py-4">
          {error}
        </div>
      )}

      {!loading && !error && filteredCertificates.length === 0 && (
        <div className="text-center text-gray-300">
          No certificates found.
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {filteredCertificates.map((cert, index) => (
          <motion.div
            key={cert.certId}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            whileHover={{ scale: 1.05 }}
            className="bg-white/5 border border-white/10 rounded-2xl p-6 shadow-xl"
          >
            {/* Added truncate so long degree hashes don't break the layout */}
            <h3 className="text-xl font-semibold text-white mb-2 truncate" title={cert.degreeId}>
              {cert.degreeId}
            </h3>

            <p className="text-sm text-gray-300">
              ID: {cert.certId}
            </p>

            <p className="text-sm text-gray-300">
              Issued: {new Date(cert.issuedAt * 1000).toLocaleDateString()}
            </p>

            <p className="text-sm text-gray-300">
              Board: {shorten(cert.boardWallet)}
            </p>

            <p className="text-sm text-gray-300 mb-3">
              College: {shorten(cert.collegeWallet)}
            </p>

            <span
              className={`inline-block px-3 py-1 rounded-full text-xs font-bold mb-4 ${
                cert.revoked
                  ? "bg-red-500/20 text-red-400"
                  : "bg-emerald-500/20 text-emerald-400"
              }`}
            >
              {cert.revoked ? "REVOKED" : "ACTIVE"}
            </span>

            <div className="flex justify-center bg-white rounded-xl p-3 mb-4">
              <QRCodeCanvas
                value={`https://ipfs.io/ipfs/${cert.ipfsCID}`}
                size={120}
              />
            </div>

            <p className="text-xs text-gray-400 break-all text-center mb-2">
              {cert.ipfsCID}
            </p>

            <div className="flex gap-2">
              <button
                onClick={() => copyCID(cert.ipfsCID)}
                className="w-1/2 py-2 text-xs rounded-lg bg-gray-600 hover:bg-gray-700 text-white"
              >
                Copy CID
              </button>

              <button
                onClick={() => downloadFromIPFS(cert.ipfsCID)}
                className="w-1/2 py-2 text-xs rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white"
              >
                Download
              </button>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}