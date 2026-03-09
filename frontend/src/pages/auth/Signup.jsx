import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

export default function Signup() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [wallet, setWallet] = useState("");
  const [role, setRole] = useState("student");
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  const handleSignup = async () => {

    if (!email || !password || !wallet || !role) {
      alert("Please fill all fields");
      return;
    }

    /* 🔐 EMAIL VALIDATION */
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email.trim())) {
      alert("Please enter a valid email address");
      return;
    }

    /* 🔐 PASSWORD VALIDATION */
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

    if (!passwordRegex.test(password)) {
      alert(
        "Password must be at least 8 characters with uppercase, lowercase and number"
      );
      return;
    }

    /* 🔐 ETHEREUM WALLET VALIDATION */
    const walletRegex = /^0x[a-fA-F0-9]{40}$/;

    if (!walletRegex.test(wallet.trim())) {
      alert("Invalid Ethereum wallet address");
      return;
    }

    try {
      setLoading(true);

      const API_BASE = "http://localhost:5000";

      const res = await axios.post(`${API_BASE}/auth/signup`, {
        email: email.trim(),
        password,
        wallet: wallet.trim(),
        role,
      });

      alert(res.data.message || "Signup successful! Please login.");
      navigate("/login");

    } catch (err) {
      alert(err.response?.data?.message || err.message || "Signup failed");
      console.error("Signup Error:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-black via-[#0f172a] to-[#020617] flex items-center justify-center px-4">

      <div className="w-full max-w-md bg-[#0b1220] border border-green-500/20 rounded-xl shadow-2xl p-8">

        {/* Title */}
        <h2 className="text-3xl font-bold text-white text-center mb-2">
          Create Account on <span className="text-green-400">Blockchain Network</span>
        </h2>

        <p className="text-gray-400 text-center mb-8">
          Register to issue, approve or verify certificates securely
        </p>

        {/* Email */}
        <div className="mb-4">
          <label className="text-gray-300 text-sm block mb-2">Email</label>
          <input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-3 rounded-lg bg-[#111827] text-white border border-gray-700
                       focus:outline-none focus:ring-2 focus:ring-green-500 transition"
          />
        </div>

        {/* Password */}
        <div className="mb-4">
          <label className="text-gray-300 text-sm block mb-2">Password</label>
          <input
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-3 rounded-lg bg-[#111827] text-white border border-gray-700
                       focus:outline-none focus:ring-2 focus:ring-green-500 transition"
          />
        </div>

        {/* Wallet */}
        <div className="mb-4">
          <label className="text-gray-300 text-sm block mb-2">Wallet Address</label>
          <input
            placeholder="0xABC...123"
            value={wallet}
            onChange={(e) => setWallet(e.target.value)}
            className="w-full px-4 py-3 rounded-lg bg-[#111827] text-white border border-gray-700
                       focus:outline-none focus:ring-2 focus:ring-green-500 transition"
          />
        </div>

        {/* Role */}
        <div className="mb-6">
          <label className="text-gray-300 text-sm block mb-2">Role</label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="w-full px-4 py-3 rounded-lg bg-[#111827] text-white border border-gray-700
                       focus:outline-none focus:ring-2 focus:ring-green-500 transition"
          >
            <option value="board">Board</option>
            <option value="hei">HEI</option>
            <option value="student">Student</option>
            <option value="verifier">Verifier</option>
          </select>
        </div>

        {/* Signup Button */}
        <button
          onClick={handleSignup}
          disabled={loading}
          className={`w-full py-3 rounded-lg font-semibold text-black
            bg-green-500 hover:bg-green-400 transition
            ${loading ? "opacity-60 cursor-not-allowed" : ""}
          `}
        >
          {loading ? "Creating Account..." : "Sign Up"}
        </button>

        {/* Login Link */}
        <p className="text-gray-400 text-sm mt-6 text-center">
          Already have an account?{" "}
          <span
            className="text-green-400 cursor-pointer hover:underline"
            onClick={() => navigate("/login")}
          >
            Login
          </span>
        </p>

      </div>
    </div>
  );
}