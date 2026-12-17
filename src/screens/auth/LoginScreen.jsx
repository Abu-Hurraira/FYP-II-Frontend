/** Login page: email/ARID and password, then opens the user's home page. */
import React, { useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { AuthContext } from "../../context/AuthContext.jsx";
import { loginUser } from "../../api/authApi";
import ThemeToggle from "../../components/ThemeToggle.jsx";
import { showAlert } from "../../utils/dialogs";
import logoUrl from "../../../assets/BIITLogo.png";

/** The login page. */
const LoginScreen = () => {
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);

  // Stops the page from scrolling on large screens while the login page is open.
  useEffect(() => {
    const previousHtmlOverflow = document.documentElement.style.overflow;
    const previousBodyOverflow = document.body.style.overflow;

    // Turns page scrolling off on wide screens and back on for small ones.
    const handleOverflow = () => {
      if (window.innerWidth >= 1024) {
        document.documentElement.style.overflow = "hidden";
        document.body.style.overflow = "hidden";
        window.scrollTo(0, 0);
      } else {
        document.documentElement.style.overflow = "";
        document.body.style.overflow = "";
      }
    };

    handleOverflow();
    window.addEventListener("resize", handleOverflow);

    return () => {
      window.removeEventListener("resize", handleOverflow);
      document.documentElement.style.overflow = previousHtmlOverflow;
      document.body.style.overflow = previousBodyOverflow;
    };
  }, []);

  // Logs in with the API, saves the session and goes to the home page.
  const handleLogin = async (event) => {
    event?.preventDefault?.();

    if (!email.trim() || !password.trim()) {
      showAlert("Missing Information", "Email (or ARID number) and password are required.");
      return;
    }

    try {
      setLoading(true);
      const response = await loginUser(email.trim(), password);

      if (response?.success) {
        const accessToken = response.token || response.Token;
        await login(response.user || response.User, accessToken);
        navigate("/", { replace: true });
      } else {
        showAlert("Login Failed", response?.message || "Invalid login credentials.");
      }
    } catch (error) {
      showAlert("Login Error", error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen min-h-[100dvh] w-full flex-col overflow-x-hidden bg-white font-sans lg:fixed lg:inset-0 lg:h-[100dvh] lg:flex-row lg:overflow-hidden dark:bg-[#071113]">
      {/* ========================================================= */}
      {/* LEFT PANEL: Showcase with wireframe arcs & typography    */}
      {/* ========================================================= */}
      <aside
        className="relative flex w-full shrink-0 flex-col justify-between overflow-hidden px-6 py-5 sm:p-8 lg:p-12 lg:w-[50%] xl:w-[52%] 2xl:w-[54%]"
        style={{
          background: "radial-gradient(circle at 20% 25%, #168042 0%, #126333 45%, #0b3d1f 85%, #072613 100%)",
        }}
      >
        {/* Subtle geometric wireframe cascading arcs - very faint & blended */}
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.06] mix-blend-screen"
          viewBox="0 0 700 800"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <g stroke="white" strokeWidth="1">
            <rect x="190" y="40" width="440" height="600" rx="42" transform="rotate(13 410 340)" />
            <rect x="235" y="55" width="440" height="600" rx="42" transform="rotate(18 455 355)" />
            <rect x="280" y="70" width="440" height="600" rx="42" transform="rotate(23 500 370)" />
            <rect x="325" y="85" width="440" height="600" rx="42" transform="rotate(28 545 385)" />
            <rect x="370" y="100" width="440" height="600" rx="42" transform="rotate(33 590 400)" />
          </g>
        </svg>

        {/* Top Header: Large BIIT Logo at Left Corner (no white background container) */}
        <div className="relative z-10 flex items-center justify-between">
          <div className="inline-flex items-center justify-center drop-shadow-xl">
            <img
              src={logoUrl}
              alt="BIIT Logo"
              className="h-12 w-12 object-contain sm:h-16 sm:w-16 lg:h-24 lg:w-24 drop-shadow-md"
            />
          </div>

          <div className="lg:hidden">
            <ThemeToggle variant="login" />
          </div>
        </div>

        {/* Main Content Area - Shifted higher up */}
        <div className="relative z-10 mt-3 mb-auto sm:mt-5 lg:mt-8 lg:py-2 [@media(max-width:1023px)_and_(max-height:620px)]:hidden">
          {/* Bold Large Title */}
          <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl lg:text-4xl xl:text-[3.25rem] xl:leading-[1.12]">
            Teacher Folder
            <br />
            Management System
          </h1>

          {/* Subtitle from user reference */}
          <p className="mt-4 hidden max-w-md text-sm leading-relaxed text-emerald-100/90 sm:text-base lg:block">
            Organize, manage and access your folders securely and efficiently.
          </p>

          {/* Feature List from user reference */}
          <div className="mt-6 hidden space-y-3.5 sm:mt-7 sm:space-y-4 lg:block">
            {/* 1. Organized Folders */}
            <div className="flex items-center gap-3.5 sm:gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-emerald-400/25 bg-emerald-950/60 text-white shadow-sm sm:h-11 sm:w-11">
                <svg className="h-5 w-5 text-white" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M19.5 21a3 3 0 003-3v-4.5a3 3 0 00-3-3h-1.5V9a3 3 0 00-3-3h-3.379a3 3 0 01-2.121-.879L8.379 4.043A3 3 0 006.257 3.164H4.5A3 3 0 001.5 6.164v11.836A3 3 0 004.5 21h15z" />
                </svg>
              </div>
              <div>
                <h3 className="text-sm font-bold text-white sm:text-base">
                  Organized Folders
                </h3>
                <p className="text-xs text-emerald-200/80 sm:text-sm">
                  Keep everything in its place
                </p>
              </div>
            </div>

            {/* 2. Secure & Private */}
            <div className="flex items-center gap-3.5 sm:gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-emerald-400/25 bg-emerald-950/60 text-white shadow-sm sm:h-11 sm:w-11">
                <svg className="h-5 w-5 text-white" viewBox="0 0 24 24" fill="currentColor">
                  <path fillRule="evenodd" d="M12.516 2.17a.75.75 0 00-1.032 0 11.209 11.209 0 01-7.877 3.08.75.75 0 00-.722.515A12.74 12.74 0 002.25 9.75c0 5.942 4.064 10.933 9.563 12.348a.749.749 0 00.374 0c5.499-1.415 9.563-6.406 9.563-12.348 0-1.39-.223-2.73-.635-3.985a.75.75 0 00-.722-.516l-.143.001c-2.996 0-5.717-1.17-7.734-3.08zm3.094 8.016a.75.75 0 10-1.22-.872l-3.236 4.53L9.53 12.22a.75.75 0 00-1.06 1.06l2.25 2.25a.75.75 0 001.14-.094l3.75-5.25z" clipRule="evenodd" />
                </svg>
              </div>
              <div>
                <h3 className="text-sm font-bold text-white sm:text-base">
                  Secure & Private
                </h3>
                <p className="text-xs text-emerald-200/80 sm:text-sm">
                  Your data is safe with us
                </p>
              </div>
            </div>

            {/* 3. Quick Access */}
            <div className="flex items-center gap-3.5 sm:gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-emerald-400/25 bg-emerald-950/60 text-white shadow-sm sm:h-11 sm:w-11">
                <svg className="h-5 w-5 text-white" viewBox="0 0 24 24" fill="currentColor">
                  <path fillRule="evenodd" d="M14.615 1.595a.75.75 0 01.359.852L12.982 9.75h7.268a.75.75 0 01.548 1.262l-10.5 11.25a.75.75 0 01-1.272-.71l1.992-7.302H3.75a.75.75 0 01-.548-1.262l10.5-11.25a.75.75 0 01.913-.143z" clipRule="evenodd" />
                </svg>
              </div>
              <div>
                <h3 className="text-sm font-bold text-white sm:text-base">
                  Quick Access
                </h3>
                <p className="text-xs text-emerald-200/80 sm:text-sm">
                  Find what you need, instantly
                </p>
              </div>
            </div>

            {/* 4. Automated Reports */}
            <div className="flex items-center gap-3.5 sm:gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-emerald-400/25 bg-emerald-950/60 text-white shadow-sm sm:h-11 sm:w-11">
                <svg className="h-5 w-5 text-white" viewBox="0 0 24 24" fill="currentColor">
                  <path fillRule="evenodd" d="M3 3a2 2 0 012-2h8.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V21a2 2 0 01-2 2H5a2 2 0 01-2-2V3zm7 7a1 1 0 011-1h2a1 1 0 110 2h-2a1 1 0 01-1-1zm-3 4a1 1 0 011-1h6a1 1 0 110 2H8a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H8z" clipRule="evenodd" />
                </svg>
              </div>
              <div>
                <h3 className="text-sm font-bold text-white sm:text-base">
                  Automated Reports
                </h3>
                <p className="text-xs text-emerald-200/80 sm:text-sm">
                  Instant FCAR and CLO calculations
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Copyright */}
        <div className="relative z-10 hidden pt-4 lg:block">
          <p className="text-xs font-medium text-white/60">
            © 2026 Teacher Folder Management System • BIIT. All rights reserved.
          </p>
        </div>
      </aside>

      {/* ========================================================= */}
      {/* RIGHT PANEL: Clean Modern Login Form                      */}
      {/* ========================================================= */}
      <main className="relative flex w-full flex-1 flex-col justify-between overflow-y-auto bg-white px-6 py-5 sm:px-12 sm:py-8 lg:py-10 lg:w-[50%] xl:w-[48%] 2xl:w-[46%] dark:bg-[#071113]">
        {/* Top Header Row with ThemeToggle (removed redundant logo/title as requested) */}
        <div className="hidden items-center justify-end pb-4 lg:flex">
          <div className="hidden lg:block">
            <ThemeToggle variant="login" />
          </div>
        </div>

        {/* Centered Login Card */}
        <div className="my-auto w-full max-w-[420px] self-center py-1 lg:py-4">
          <div className="mb-5 lg:mb-8">
            <h2 className="text-2xl font-black tracking-tight text-gray-900 sm:text-3xl dark:text-white">
              Welcome Back!
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-gray-500 sm:text-sm dark:text-gray-400">
              Please enter your credentials to access your account.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4 lg:space-y-5">
            {/* Email Field */}
            <div>
              <label
                htmlFor="login-email"
                className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300"
              >
                Email or ARID Number
              </label>
              <div className="relative">
                <input
                  id="login-email"
                  type="text"
                  autoComplete="username"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email, or ARID no. for students (2024-Arid-0101)"
                  className="w-full rounded-xl border border-gray-200 bg-gray-50/50 px-4 py-3.5 text-sm font-medium text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-[#15803d] focus:bg-white focus:ring-4 focus:ring-[#15803d]/10 dark:border-gray-800 dark:bg-[#0c181a] dark:text-white dark:placeholder:text-gray-500 dark:focus:border-[#34d399] dark:focus:ring-[#34d399]/15"
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <label
                htmlFor="login-password"
                className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-gray-200 bg-gray-50/50 px-4 py-3.5 pr-11 text-sm font-medium text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-[#15803d] focus:bg-white focus:ring-4 focus:ring-[#15803d]/10 dark:border-gray-800 dark:bg-[#0c181a] dark:text-white dark:placeholder:text-gray-500 dark:focus:border-[#34d399] dark:focus:ring-[#34d399]/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute inset-y-0 right-3.5 flex items-center text-gray-400 transition hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {/* Remember Me Option */}
            <div className="flex items-center justify-between pt-0.5">
              <label className="flex cursor-pointer items-center gap-2 select-none text-xs sm:text-sm text-gray-600 dark:text-gray-400">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-[#15803d] focus:ring-[#15803d] dark:border-gray-700 dark:bg-gray-800"
                />
                Remember me
              </label>
            </div>

            {/* Login Now Button (styled in solid dark matching the reference image) */}
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-[#111827] py-3.5 text-sm font-extrabold text-white shadow-md transition hover:bg-[#1f2937] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 dark:bg-[#15803d] dark:hover:bg-[#166534]"
            >
              {loading ? (
                <span className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
              ) : (
                "Login Now"
              )}
            </button>

            {/* Forgot Password Link (centered right below button like in reference) */}
            <div className="pt-2 text-center">
              <span className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
                Forgot password?{" "}
              </span>
              <button
                type="button"
                onClick={() =>
                  showAlert(
                    "Forgot Password",
                    "Please contact your system administrator or HOD office to reset your password."
                  )
                }
                className="text-xs sm:text-sm font-bold text-gray-900 underline underline-offset-2 transition hover:text-[#15803d] dark:text-white dark:hover:text-[#34d399]"
              >
                Click here
              </button>
            </div>
          </form>
        </div>

        {/* Bottom subtle copyright on right side for balance */}
        <div className="pt-4 text-center text-[11px] text-gray-400 lg:pt-6 dark:text-gray-600 [@media(max-width:1023px)_and_(max-height:620px)]:hidden">
          Version 1.0.0
        </div>
      </main>
    </div>
  );
};

export default LoginScreen;
