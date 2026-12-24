import { useState } from "react";
import { BrandLogo } from "./components/common";
import { InteractiveEyeVoicePanel } from "./components/common/InteractiveEyeVoicePanel";
import { useAuth } from "./context/AuthContext";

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

interface SignUpPageProps {
  onBack: () => void;
  onLogin: () => void;
}

export default function SignUpPage({ onBack, onLogin }: SignUpPageProps) {
  const { register } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isPrivateField, setIsPrivateField] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [agreeTerms, setAgreeTerms] = useState(true);

  const [formError, setFormError] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [confirmPasswordError, setConfirmPasswordError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validateName = (value: string): string | null => {
    if (!value.trim()) return "Vui lòng nhập họ và tên.";
    return null;
  };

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
    if (value.length < 8) return "Mật khẩu phải có độ dài tối thiểu 8 ký tự.";
    return null;
  };

  const validateConfirmPassword = (value: string, passValue: string): string | null => {
    if (!value) return "Vui lòng xác nhận mật khẩu.";
    if (value !== passValue) return "Mật khẩu xác nhận không khớp.";
    return null;
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSuccessMessage(null);

    const nextNameError = validateName(name);
    const nextEmailError = validateEmail(email);
    const nextPasswordError = validatePassword(password);
    const nextConfirmError = validateConfirmPassword(confirmPassword, password);

    setNameError(nextNameError);
    setEmailError(nextEmailError);
    setPasswordError(nextPasswordError);
    setConfirmPasswordError(nextConfirmError);

    if (nextNameError || nextEmailError || nextPasswordError || nextConfirmError) {
      return;
    }

    if (!agreeTerms) {
      setFormError("Vui lòng đồng ý với Điều khoản sử dụng.");
      return;
    }

    setIsSubmitting(true);
    const result = await register(email.trim(), password, name.trim());
    setIsSubmitting(false);

    if (result.success) {
      setSuccessMessage("Đăng ký thành công! Bạn có thể đăng nhập ngay bây giờ.");
    } else {
      setFormError(result.message || "Đăng ký không thành công. Vui lòng thử lại.");
    }
  }

  return (
    <div className="min-h-screen stage-backdrop flex items-center justify-center p-4 sm:p-8 text-[#11241E]">
      {/* Unified Floating Bento Auth Card */}
      <div
        className="w-full max-w-[960px] min-h-[600px] bg-white rounded-[32px] overflow-hidden flex border border-[#dcebe2] animate-enter"
        style={{
          boxShadow:
            "0 32px 64px -26px rgba(17, 36, 30, 0.22), 0 4px 14px rgba(17, 36, 30, 0.04)",
        }}
      >
        {/* Left: Interactive Eye-Tracking + Voice Studio */}
        <InteractiveEyeVoicePanel
          isPrivateMode={isPrivateField && !showPassword && !showConfirm}
          headline="Bắt đầu hành trình mới."
          onBack={onBack}
        />

        {/* Right: Clean Form Surface */}
        <div className="w-full lg:w-[54%] p-7 sm:p-10 flex flex-col justify-between">
          {/* Top Bar */}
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
              <button
                type="button"
                onClick={onLogin}
                className="px-3.5 py-1.5 rounded-full text-[12.5px] font-semibold text-[#607068] hover:text-[#11241E] transition-colors cursor-pointer"
              >
                Đăng nhập
              </button>
              <span className="px-3.5 py-1.5 rounded-full bg-white text-[#11241E] text-[12.5px] font-semibold shadow-xs">
                Đăng ký
              </span>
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
          <div className="my-auto py-5 space-y-4">
            <h1 className="text-[26px] font-bold text-[#11241E] tracking-[-0.02em]">
              Tạo tài khoản mới
            </h1>

            {successMessage && (
              <div className="p-3.5 rounded-xl bg-[#e3f4eb] border border-[#cdebd9] text-[#176b4b] text-[13px] space-y-2.5 toast-enter">
                <div className="leading-relaxed font-medium">{successMessage}</div>
                <button
                  type="button"
                  onClick={onLogin}
                  className="w-full h-9 rounded-xl bg-[#176b4b] hover:bg-[#13573d] text-white text-[13px] font-semibold transition-colors cursor-pointer"
                >
                  Đến trang Đăng nhập
                </button>
              </div>
            )}

            {formError && (
              <div className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-[13px] flex items-start gap-2.5 toast-enter">
                <svg className="w-4 h-4 flex-shrink-0 mt-0.5 text-[#DC2626]" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.28 7.22a.75.75 0 00-1.06 1.06L8.94 10l-1.72 1.72a.75.75 0 101.06 1.06L10 11.06l1.72 1.72a.75.75 0 101.06-1.06L11.06 10l1.72-1.72a.75.75 0 00-1.06-1.06L10 8.94 8.28 7.22z" clipRule="evenodd" />
                </svg>
                <div className="flex-1 font-medium leading-relaxed">{formError}</div>
              </div>
            )}

            <form className="space-y-3.5" onSubmit={handleSubmit} noValidate>
              <div className="space-y-1">
                <label className="block text-[13px] font-semibold text-[#11241E]" htmlFor="name">
                  Họ và tên
                </label>
                <input
                  id="name"
                  type="text"
                  placeholder="Nguyễn Văn A"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (nameError) setNameError(null);
                    if (formError) setFormError(null);
                  }}
                  onBlur={() => setNameError(validateName(name))}
                  className={`w-full h-10.5 px-3.5 text-[14px] font-medium text-[#11241E] placeholder:text-[#98a69f] bg-[#f6faf8] focus:bg-white rounded-xl border outline-none transition-all ${
                    nameError
                      ? "border-[#DC2626] focus:border-[#DC2626] focus:ring-2 focus:ring-[#DC2626]/15"
                      : "border-[#dbeae1] focus:border-[#176b4b] focus:ring-2 focus:ring-[#176b4b]/15"
                  }`}
                />
                {nameError && <p className="text-[12px] font-medium text-[#DC2626]">{nameError}</p>}
              </div>

              <div className="space-y-1">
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
                    if (formError) setFormError(null);
                  }}
                  onBlur={() => setEmailError(validateEmail(email))}
                  className={`w-full h-10.5 px-3.5 text-[14px] font-medium text-[#11241E] placeholder:text-[#98a69f] bg-[#f6faf8] focus:bg-white rounded-xl border outline-none transition-all ${
                    emailError
                      ? "border-[#DC2626] focus:border-[#DC2626] focus:ring-2 focus:ring-[#DC2626]/15"
                      : "border-[#dbeae1] focus:border-[#176b4b] focus:ring-2 focus:ring-[#176b4b]/15"
                  }`}
                />
                {emailError && <p className="text-[12px] font-medium text-[#DC2626]">{emailError}</p>}
              </div>

              <div className="space-y-1">
                <label className="block text-[13px] font-semibold text-[#11241E]" htmlFor="password">
                  Mật khẩu
                </label>
                <div className="relative flex items-center">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Tối thiểu 8 ký tự"
                    value={password}
                    onFocus={() => setIsPrivateField(true)}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (passwordError) setPasswordError(null);
                      if (confirmPasswordError) setConfirmPasswordError(null);
                      if (formError) setFormError(null);
                    }}
                    onBlur={() => {
                      setIsPrivateField(false);
                      setPasswordError(validatePassword(password));
                    }}
                    className={`w-full h-10.5 px-3.5 pr-11 text-[14px] font-medium text-[#11241E] placeholder:text-[#98a69f] bg-[#f6faf8] focus:bg-white rounded-xl border outline-none transition-all ${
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
                {passwordError && <p className="text-[12px] font-medium text-[#DC2626]">{passwordError}</p>}
              </div>

              <div className="space-y-1">
                <label className="block text-[13px] font-semibold text-[#11241E]" htmlFor="confirmPassword">
                  Xác nhận mật khẩu
                </label>
                <div className="relative flex items-center">
                  <input
                    id="confirmPassword"
                    type={showConfirm ? "text" : "password"}
                    placeholder="Nhập lại mật khẩu"
                    value={confirmPassword}
                    onFocus={() => setIsPrivateField(true)}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      if (confirmPasswordError) setConfirmPasswordError(null);
                      if (formError) setFormError(null);
                    }}
                    onBlur={() => {
                      setIsPrivateField(false);
                      setConfirmPasswordError(validateConfirmPassword(confirmPassword, password));
                    }}
                    className={`w-full h-10.5 px-3.5 pr-11 text-[14px] font-medium text-[#11241E] placeholder:text-[#98a69f] bg-[#f6faf8] focus:bg-white rounded-xl border outline-none transition-all ${
                      confirmPasswordError
                        ? "border-[#DC2626] focus:border-[#DC2626] focus:ring-2 focus:ring-[#DC2626]/15"
                        : "border-[#dbeae1] focus:border-[#176b4b] focus:ring-2 focus:ring-[#176b4b]/15"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm(!showConfirm)}
                    className="absolute right-3.5 p-1 text-[#68766f] hover:text-[#11241E] transition-colors cursor-pointer"
                    aria-label={showConfirm ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  >
                    {showConfirm ? <EyeClosedIcon /> : <EyeOpenIcon />}
                  </button>
                </div>
                {confirmPasswordError && (
                  <p className="text-[12px] font-medium text-[#DC2626]">{confirmPasswordError}</p>
                )}
              </div>

              <div className="flex items-center gap-2 pt-0.5">
                <input
                  id="terms"
                  type="checkbox"
                  checked={agreeTerms}
                  onChange={(e) => setAgreeTerms(e.target.checked)}
                  className="w-4 h-4 rounded border-[#dbeae1] accent-[#176b4b] cursor-pointer"
                />
                <label htmlFor="terms" className="text-[12.5px] text-[#68766f] cursor-pointer">
                  Đồng ý với{" "}
                  <a href="#" className="text-[#176b4b] font-semibold hover:underline">
                    Điều khoản
                  </a>{" "}
                  &amp;{" "}
                  <a href="#" className="text-[#176b4b] font-semibold hover:underline">
                    Bảo mật
                  </a>
                </label>
              </div>

              <button
                type="submit"
                disabled={!agreeTerms || isSubmitting}
                className="btn-shine w-full h-11 rounded-xl bg-[#176b4b] hover:bg-[#13573d] disabled:opacity-60 text-white text-[14.5px] font-semibold transition-all cursor-pointer"
                style={{ boxShadow: "0 12px 22px -10px rgba(23, 107, 75, 0.45)" }}
              >
                {isSubmitting ? "Đang tạo tài khoản..." : "Đăng ký"}
              </button>
            </form>
          </div>

          <p className="text-center text-[13px] text-[#68766f]">
            Đã có tài khoản?{" "}
            <button
              type="button"
              onClick={onLogin}
              className="font-semibold text-[#176b4b] hover:underline cursor-pointer"
            >
              Đăng nhập
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
