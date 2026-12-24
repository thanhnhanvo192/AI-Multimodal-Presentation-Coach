import { useState } from "react";
import { BrandLogo } from "./components/common";
import { InteractiveEyeVoicePanel } from "./components/common/InteractiveEyeVoicePanel";
import { useAuth } from "./context/AuthContext";
import { UserRole } from "./types";

function EyeOpenIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
      <path
        d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

function EyeClosedIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
      <path
        d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <line x1="1" y1="1" x2="23" y2="23" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

interface LoginPageProps {
  onBack: () => void;
  onSignUp?: () => void;
  onLoginSuccess?: (role: UserRole) => void;
}

export default function LoginPage({ onBack, onSignUp, onLoginSuccess }: LoginPageProps) {
  const { login } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [isPasswordFocused, setIsPasswordFocused] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validateEmail = (value: string): string | null => {
    const trimmed = value.trim();
    if (!trimmed) return "Vui lòng nhập địa chỉ email.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      return "Địa chỉ email không đúng định dạng.";
    }
    return null;
  };

  const validatePassword = (value: string): string | null => {
    if (!value) return "Vui lòng nhập mật khẩu.";
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const nextEmailError = validateEmail(email);
    const nextPasswordError = validatePassword(password);
    setEmailError(nextEmailError);
    setPasswordError(nextPasswordError);

    if (nextEmailError || nextPasswordError) return;

    setIsSubmitting(true);

    try {
      const result = await login(email.trim(), password);
      setIsSubmitting(false);

      if (result.success && result.user) {
        onLoginSuccess?.(result.user.role);
      } else {
        setErrorMessage(result.message || "Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin.");
      }
    } catch {
      setIsSubmitting(false);
      setErrorMessage("Đã xảy ra lỗi không xác định. Vui lòng thử lại sau.");
    }
  };

  return (
    <div className="min-h-screen stage-backdrop flex items-center justify-center p-4 sm:p-8 text-[#11241E]">
      {/* Unified Floating Bento Auth Card */}
      <div
        className="w-full max-w-[960px] min-h-[580px] bg-white rounded-[32px] overflow-hidden flex border border-[#dcebe2] animate-enter"
        style={{
          boxShadow:
            "0 32px 64px -26px rgba(17, 36, 30, 0.22), 0 4px 14px rgba(17, 36, 30, 0.04)",
        }}
      >
        {/* Left: Interactive Eye-Tracking + Voice Studio */}
        <InteractiveEyeVoicePanel
          isPrivateMode={isPasswordFocused && !showPassword}
          headline="Chào mừng trở lại."
          onBack={onBack}
        />

        {/* Right: Clean Form Surface */}
        <div className="w-full lg:w-[54%] p-8 sm:p-11 flex flex-col justify-between">
          {/* Top Bar: Mobile Logo + Switcher + Back */}
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onBack}
              className="lg:hidden inline-flex items-center cursor-pointer"
              aria-label="Về trang chủ"
            >
              <BrandLogo height={32} />
            </button>

            <div className="inline-flex items-center p-1 rounded-full bg-[#f1f7f4] border border-[#e2eee7]">
              <span className="px-3.5 py-1.5 rounded-full bg-white text-[#11241E] text-[12.5px] font-semibold shadow-xs">
                Đăng nhập
              </span>
              <button
                type="button"
                onClick={onSignUp}
                className="px-3.5 py-1.5 rounded-full text-[12.5px] font-semibold text-[#607068] hover:text-[#11241E] transition-colors cursor-pointer"
              >
                Đăng ký
              </button>
            </div>

            <button
              type="button"
              onClick={onBack}
              className="hidden lg:inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#68766f] hover:text-[#11241E] transition-colors cursor-pointer"
            >
              <span>Trang chủ</span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                <path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>

          {/* Form Content */}
          <div className="my-auto py-8 space-y-6">
            <h1 className="text-[28px] font-bold text-[#11241E] tracking-[-0.02em]">
              Đăng nhập tài khoản
            </h1>

            {errorMessage && (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-[13px] flex items-start gap-2.5 toast-enter"
              >
                <svg className="w-4 h-4 flex-shrink-0 mt-0.5 text-[#DC2626]" viewBox="0 0 20 20" fill="currentColor">
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.28 7.22a.75.75 0 00-1.06 1.06L8.94 10l-1.72 1.72a.75.75 0 101.06 1.06L10 11.06l1.72 1.72a.75.75 0 101.06-1.06L11.06 10l1.72-1.72a.75.75 0 00-1.06-1.06L10 8.94 8.28 7.22z"
                    clipRule="evenodd"
                  />
                </svg>
                <div className="flex-1 font-medium leading-relaxed">{errorMessage}</div>
              </div>
            )}

            <form className="space-y-4" onSubmit={handleSubmit} noValidate>
              <div className="space-y-1.5">
                <label className="block text-[13px] font-semibold text-[#11241E]" htmlFor="email">
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (emailError) setEmailError(null);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  onBlur={() => setEmailError(validateEmail(email))}
                  className={`w-full h-11 px-4 text-[14px] font-medium text-[#11241E] placeholder:text-[#98a69f] bg-[#f6faf8] focus:bg-white rounded-xl border outline-none transition-all ${
                    emailError
                      ? "border-[#DC2626] focus:border-[#DC2626] focus:ring-2 focus:ring-[#DC2626]/15"
                      : "border-[#dbeae1] focus:border-[#176b4b] focus:ring-2 focus:ring-[#176b4b]/15"
                  }`}
                />
                {emailError && <p className="text-[12px] font-medium text-[#DC2626]">{emailError}</p>}
              </div>

              <div className="space-y-1.5">
                <label className="block text-[13px] font-semibold text-[#11241E]" htmlFor="password">
                  Mật khẩu
                </label>
                <div className="relative flex items-center">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    value={password}
                    onFocus={() => setIsPasswordFocused(true)}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (passwordError) setPasswordError(null);
                      if (errorMessage) setErrorMessage(null);
                    }}
                    onBlur={() => {
                      setIsPasswordFocused(false);
                      setPasswordError(validatePassword(password));
                    }}
                    className={`w-full h-11 px-4 pr-11 text-[14px] font-medium text-[#11241E] placeholder:text-[#98a69f] bg-[#f6faf8] focus:bg-white rounded-xl border outline-none transition-all ${
                      passwordError
                        ? "border-[#DC2626] focus:border-[#DC2626] focus:ring-2 focus:ring-[#DC2626]/15"
                        : "border-[#dbeae1] focus:border-[#176b4b] focus:ring-2 focus:ring-[#176b4b]/15"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 p-1 text-[#68766f] hover:text-[#11241E] transition-colors cursor-pointer"
                    aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  >
                    {showPassword ? <EyeClosedIcon /> : <EyeOpenIcon />}
                  </button>
                </div>
                {passwordError && (
                  <p className="text-[12px] font-medium text-[#DC2626]">{passwordError}</p>
                )}
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="btn-shine w-full h-11 rounded-xl bg-[#176b4b] hover:bg-[#13573d] disabled:opacity-60 text-white text-[14.5px] font-semibold transition-all cursor-pointer"
                  style={{ boxShadow: "0 12px 22px -10px rgba(23, 107, 75, 0.45)" }}
                >
                  {isSubmitting ? "Đang đăng nhập..." : "Đăng nhập"}
                </button>
              </div>
            </form>
          </div>

          <p className="text-center text-[13px] text-[#68766f]">
            Chưa có tài khoản?{" "}
            <button
              type="button"
              onClick={onSignUp}
              className="font-semibold text-[#176b4b] hover:underline cursor-pointer"
            >
              Đăng ký ngay
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
