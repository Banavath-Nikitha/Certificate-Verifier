import { useEffect, useState } from "react";
import axios from "axios";

export default function BoardsList({ refresh }) {
  const [boards, setBoards] = useState([]);
  const [filtered, setFiltered] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const API = "http://localhost:5000/api/supreme-board";

  /* ============================================================
      FETCH
  ============================================================ */
  const fetchBoards = async () => {
    try {
      setLoading(true);
      setError(null);

      const token = localStorage.getItem("btcnv_token");
      if (!token) throw new Error("Login required");

      const res = await axios.get(API, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = Array.isArray(res.data) ? res.data : [];

      setBoards(data);
      setFiltered(data);

    } catch (err) {
      setError(err.response?.data?.message || err.message);
      setBoards([]);
      setFiltered([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBoards();
  }, [refresh]);

  /* ============================================================
      FILTER LOGIC
  ============================================================ */
  useEffect(() => {
    let temp = [...boards];

    if (search) {
      temp = temp.filter(
        (b) =>
          b.name.toLowerCase().includes(search.toLowerCase()) ||
          b.wallet.toLowerCase().includes(search.toLowerCase())
      );
    }

    if (statusFilter !== "all") {
      temp = temp.filter((b) => b.status === statusFilter);
    }

    setFiltered(temp);
  }, [search, statusFilter, boards]);

  /* ============================================================
      COPY WALLET
  ============================================================ */
  const copyWallet = (wallet) => {
    navigator.clipboard.writeText(wallet);
    alert("Copied!");
  };

  /* ============================================================
      UI
  ============================================================ */
  return (
    <div className="bg-gray-900 border border-green-500 rounded-2xl p-6 shadow-lg space-y-6">

      <h2 className="text-2xl font-bold text-green-400 text-center">
        Boards Registry
      </h2>

      {/* FILTERS */}
      <div className="flex flex-col md:flex-row gap-3">

        <input
          placeholder="Search by name or wallet..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 p-2 bg-gray-800 text-white rounded"
        />

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="p-2 bg-gray-800 text-white rounded"
        >
          <option value="all">All</option>
          <option value="approved">Approved</option>
          <option value="revoked">Revoked</option>
        </select>

      </div>

      {/* STATES */}
      {loading ? (
        <p className="text-gray-400 text-center">Loading boards...</p>
      ) : error ? (
        <p className="text-red-400 text-center">{error}</p>
      ) : filtered.length === 0 ? (
        <p className="text-gray-400 text-center">
          No boards found.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">

            <thead className="text-gray-400 border-b border-gray-700">
              <tr>
                <th className="py-2">Name</th>
                <th className="py-2">Wallet</th>
                <th className="py-2">Status</th>
                <th className="py-2 text-center">Action</th>
              </tr>
            </thead>

            <tbody>
              {filtered.map((b) => (
                <tr
                  key={b.wallet}
                  className="border-b border-gray-800 hover:bg-gray-800 transition"
                >
                  <td className="py-3">{b.name}</td>

                  <td className="py-3 font-mono text-xs">
                    {b.wallet.slice(0, 6)}...{b.wallet.slice(-4)}
                  </td>

                  <td className="py-3">
                    {b.status === "approved" ? (
                      <span className="text-green-400 font-semibold">
                        ● Approved
                      </span>
                    ) : (
                      <span className="text-red-400 font-semibold">
                        ● Revoked
                      </span>
                    )}
                  </td>

                  <td className="py-3 text-center">
                    <button
                      onClick={() => copyWallet(b.wallet)}
                      className="bg-gray-700 hover:bg-gray-600 px-3 py-1 rounded text-xs"
                    >
                      Copy
                    </button>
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