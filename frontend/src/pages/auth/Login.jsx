import { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { jwtDecode } from "jwt-decode";
import { Eye, EyeOff } from "lucide-react";

export default function Login({ setUser }) {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const login = async () => {
    if (!email || !password) {
      setError("Email and password are required");
      return;
    }

    /* 🔐 EMAIL VALIDATION */
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email.trim())) {
      setError("Please enter a valid email address");
      return;
    }

    /* 🔐 PASSWORD VALIDATION */
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

    if (!passwordRegex.test(password)) {
      setError(
        "Password must be at least 8 characters with uppercase, lowercase and number"
      );
      return;
    }

    try {
      setLoading(true);
      setError("");

      const res = await axios.post("http://localhost:5000/auth/login", {
        email: email.trim(),
        password,
      });

      const token = res.data.token;
      localStorage.setItem("btcnv_token", token);

      const decoded = jwtDecode(token);
      setUser(decoded);

      navigate("/app", { replace: true });

    } catch (err) {
      setError(err.response?.data?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-black via-[#0f172a] to-[#020617] flex items-center justify-center px-4">

      <div className="w-full max-w-md bg-[#0b1220] border border-green-500/20 rounded-xl shadow-2xl p-8">

        <h2 className="text-3xl font-bold text-white text-center mb-2">
          Login to <span className="text-green-400">Blockchain Network</span>
        </h2>

        <p className="text-gray-400 text-center mb-8">
          Access your certificate dashboard securely
        </p>

        {/* Email */}
        <div className="mb-5">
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
        <div className="mb-3 relative">
          <label className="text-gray-300 text-sm block mb-2">Password</label>

          <input
            type={showPassword ? "text" : "password"}
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-3 pr-12 rounded-lg bg-[#111827] text-white border border-gray-700
                       focus:outline-none focus:ring-2 focus:ring-green-500 transition"
          />

          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-10 text-gray-400 hover:text-white"
          >
            {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
          </button>
        </div>

        {/* Forgot Password */}
        <div className="flex justify-end mb-6">
          <button
            onClick={() => navigate("/forgot-password")}
            className="text-sm text-green-400 hover:underline"
          >
            Forgot Password?
          </button>
        </div>

        {/* Login Button */}
        <button
          onClick={login}
          disabled={loading}
          className={`w-full py-3 rounded-lg font-semibold text-black
          bg-green-500 hover:bg-green-400 transition
          ${loading ? "opacity-60 cursor-not-allowed" : ""}`}
        >
          {loading ? "Logging in..." : "Login"}
        </button>

        {/* Signup */}
        <button
          onClick={() => navigate("/signup")}
          className="w-full mt-4 py-3 rounded-lg font-medium text-green-400 border border-green-500/40
                     hover:bg-green-500 hover:text-black transition"
        >
          Create New Account
        </button>

        {/* Error Message */}
        {error && (
          <p className="text-red-400 text-sm mt-4 text-center">
            {error}
          </p>
        )}

      </div>
    </div>
  );
}