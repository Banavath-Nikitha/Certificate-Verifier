import { useEffect, useState } from "react";
import axios from "axios";
import { FaSync, FaCopy } from "react-icons/fa";

export default function CollegeList() {
  const [colleges, setColleges] = useState([]);
  const [filtered, setFiltered] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [filter, setFilter] = useState("all");

  /* ================= FETCH ================= */
  const fetchColleges = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("btcnv_token");

      const res = await axios.get(
        "http://localhost:5000/board/colleges",
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      setColleges(res.data);
      setFiltered(res.data);

    } catch (err) {
      console.error(err);
      setError("Failed to load colleges. Backend might be down.");
      setColleges([]);
      setFiltered([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchColleges();
  }, []);

  /* ================= FILTER ================= */
  useEffect(() => {
    if (filter === "all") {
      setFiltered(colleges);
    } else {
      setFiltered(colleges.filter((c) => c.status === filter));
    }
  }, [filter, colleges]);

  /* ================= COPY ================= */
  const copyWallet = (wallet) => {
    navigator.clipboard.writeText(wallet);
    alert("Copied!");
  };

  /* ================= UI ================= */
  return (
    <div className="w-full space-y-6">

      {/* ===== HEADER ===== */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-blue-400">
          🎓 Your Colleges
        </h2>

        <button
          onClick={fetchColleges}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg text-white text-sm"
        >
          <FaSync />
          Refresh
        </button>
      </div>

      {/* ===== FILTERS ===== */}
      <div className="flex gap-3 flex-wrap">
        {["all", "approved", "pending", "revoked"].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-full text-sm font-semibold transition ${
              filter === f
                ? "bg-blue-500 text-white"
                : "bg-gray-700 text-gray-300 hover:bg-gray-600"
            }`}
          >
            {f.toUpperCase()}
          </button>
        ))}
      </div>

      {/* ===== STATES ===== */}
      {loading && (
        <div className="text-center py-10 text-gray-400 animate-pulse">
          Loading colleges...
        </div>
      )}

      {error && (
        <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-4 rounded-xl text-center">
          {error}
        </div>
      )}

      {!loading && filtered.length === 0 && (
        <div className="text-center py-12 text-gray-400">
          No colleges found.
        </div>
      )}

      {/* ===== TABLE ===== */}
      {!loading && filtered.length > 0 && (
        <div className="overflow-x-auto bg-gray-900 border border-blue-500/30 rounded-2xl shadow-xl">
          <table className="w-full text-left">

            <thead className="bg-gray-800 text-gray-300 text-xs uppercase">
              <tr>
                <th className="px-6 py-4">College</th>
                <th className="px-6 py-4">Wallet</th>
                <th className="px-6 py-4">Status</th>
              </tr>
            </thead>

            <tbody>
              {filtered.map((c, i) => (
                <tr
                  key={c.wallet}
                  className="border-b border-gray-800 hover:bg-gray-800/60 transition"
                >
                  {/* NAME */}
                  <td className="px-6 py-4 text-white font-semibold">
                    {c.name}
                  </td>

                  {/* WALLET */}
                  <td className="px-6 py-4 text-gray-400 font-mono text-sm flex items-center gap-2">
                    {c.wallet.slice(0, 6)}...{c.wallet.slice(-4)}

                    <FaCopy
                      className="cursor-pointer hover:text-white"
                      onClick={() => copyWallet(c.wallet)}
                    />
                  </td>

                  {/* STATUS */}
                  <td className="px-6 py-4">
                    {c.status === "approved" && (
                      <span className="px-3 py-1 text-xs rounded-full bg-green-500/20 text-green-400 font-semibold">
                        Approved
                      </span>
                    )}

                    {c.status === "pending" && (
                      <span className="px-3 py-1 text-xs rounded-full bg-yellow-500/20 text-yellow-400 font-semibold">
                        Pending
                      </span>
                    )}

                    {c.status === "revoked" && (
                      <span className="px-3 py-1 text-xs rounded-full bg-red-500/20 text-red-400 font-semibold">
                        Revoked
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>

          </table>
        </div>
      )}
    </div>
  );
}