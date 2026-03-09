import { Link } from "react-router-dom";

export default function Landing() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-black via-gray-900 to-black text-white">

      {/* NAVBAR */}
      <header className="border-b border-white/10 backdrop-blur bg-black/60 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <h1 className="text-xl font-bold text-green-400">
            Blockchain Certificate Network
          </h1>

          <Link
            to="/login"
            className="px-6 py-3 rounded bg-green-500 text-black font-semibold hover:bg-green-400 transition duration-300 ease-in-out"
          >
            Login
          </Link>
        </div>
      </header>

      {/* HERO SECTION */}
      <section className="max-w-7xl mx-auto px-6 py-20 grid md:grid-cols-2 gap-12 items-center">
        
        {/* LEFT */}
        <div>
          <h2 className="text-4xl md:text-5xl font-extrabold leading-tight mb-6">
            Verify Academic Certificates <br />
            <span className="text-green-400">On Blockchain</span>
          </h2>

          <p className="text-gray-300 mb-6">
            A decentralized platform where colleges issue certificates,
            boards approve them, and anyone can verify authenticity
            instantly using blockchain & IPFS.
          </p>

          <div className="flex gap-6">
            <Link
              to="/login"
              className="px-6 py-3 rounded bg-green-500 text-black font-semibold hover:bg-green-400 transition duration-300 ease-in-out"
            >
              Get Started
            </Link>

            <a
              href="#how-it-works"
              className="px-6 py-3 rounded border border-white/20 text-white hover:bg-white/10 transition duration-300 ease-in-out"
            >
              Learn More
            </a>
          </div>
        </div>

        {/* RIGHT (IMAGE) */}
        <div className="flex justify-center">
          <img
            src="/blockchain-certificate.png"
            alt="Blockchain Certificate"
            className="w-full max-w-md rounded-xl shadow-lg transform transition-all duration-500 hover:scale-105"
          />
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section
        id="how-it-works"
        className="bg-black/40 border-t border-white/10 py-20"
      >
        <div className="max-w-6xl mx-auto px-6 text-center">
          <h3 className="text-3xl font-bold text-green-400 mb-10">
            How It Works
          </h3>

          <div className="grid md:grid-cols-4 gap-6 text-sm">
            <div className="p-6 border border-white/10 rounded-lg hover:bg-gray-800 transition-all duration-300">
              <h4 className="font-semibold text-green-400 mb-2">
                College
              </h4>
              <p className="text-gray-300">
                Uploads certificate to IPFS
              </p>
            </div>

            <div className="p-6 border border-white/10 rounded-lg hover:bg-gray-800 transition-all duration-300">
              <h4 className="font-semibold text-green-400 mb-2">
                Board
              </h4>
              <p className="text-gray-300">
                Verifies & issues on-chain
              </p>
            </div>

            <div className="p-6 border border-white/10 rounded-lg hover:bg-gray-800 transition-all duration-300">
              <h4 className="font-semibold text-green-400 mb-2">
                Student
              </h4>
              <p className="text-gray-300">
                Views certificates securely
              </p>
            </div>

            <div className="p-6 border border-white/10 rounded-lg hover:bg-gray-800 transition-all duration-300">
              <h4 className="font-semibold text-green-400 mb-2">
                Verifier
              </h4>
              <p className="text-gray-300">
                Scans QR & verifies instantly
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="text-center text-xs text-gray-500 py-6 border-t border-white/10">
        © {new Date().getFullYear()} Blockchain Certificate Network • Built on Ethereum
      </footer>
    </div>
  );
}
