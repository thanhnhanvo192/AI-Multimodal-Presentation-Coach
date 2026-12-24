import { useState, useRef, useCallback, useEffect } from "react";
import Sidebar, { UserRole } from "./Sidebar";
import { Button } from "./components/common";
import { SparkleFieldCanvas } from "./components/common/SparkleFieldCanvas";
import { presentationService, PresentationScenario } from "./services";

type UploadState = "idle" | "selected" | "uploading" | "done";

interface FileInfo {
  name: string;
  size: string;
  duration?: string;
}

const SCENARIO_OPTIONS: {
  label: string;
  value: PresentationScenario;
  icon: React.ReactNode;
}[] = [
  {
    label: "Bảo vệ đồ án",
    value: "ACADEMIC",
    icon: (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 10L12 5 2 10l10 5 10-5z" />
        <path d="M6 12.5v4.5c0 1.6 2.7 3 6 3s6-1.4 6-3v-4.5" />
      </svg>
    ),
  },
  {
    label: "Gọi vốn",
    value: "PITCHING",
    icon: (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 17l6-6 4 4 8-8" />
        <path d="M14 7h7v7" />
      </svg>
    ),
  },
  {
    label: "Hùng biện",
    value: "INTERVIEW",
    icon: (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z" />
        <path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v3" />
      </svg>
    ),
  },
];

const UPLOAD_TIPS = [
  {
    title: "Ánh sáng đều, rõ khuôn mặt",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
        <circle cx="12" cy="13" r="4" />
      </svg>
    ),
  },
  {
    title: "Không gian yên tĩnh",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
        <path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v4" />
      </svg>
    ),
  },
  {
    title: "Nói tốc độ tự nhiên",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="18" y1="20" x2="18" y2="10" />
        <line x1="12" y1="20" x2="12" y2="4" />
        <line x1="6" y1="20" x2="6" y2="14" />
      </svg>
    ),
  },
  {
    title: "Phông nền gọn gàng",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="18" height="18" rx="3" />
        <circle cx="8.5" cy="8.5" r="1.5" />
        <path d="M21 15l-5-5L5 21" />
      </svg>
    ),
  },
];

function toScenario(ctx: string): PresentationScenario {
  if (ctx.includes("Hùng biện")) return "INTERVIEW";
  if (ctx.includes("Gọi vốn") || ctx.includes("Pitching")) return "PITCHING";
  return "ACADEMIC";
}

interface UploadPageProps {
  onNav: (view: string) => void;
  onAnalyze: (id?: number | string) => void;
  userRole: UserRole;
}

export default function UploadPage({ onNav, onAnalyze, userRole }: UploadPageProps) {
  const [state, setState] = useState<UploadState>("idle");
  const [dragging, setDragging] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);
  const [file, setFile] = useState<FileInfo>({ name: "", size: "" });
  const [rawFile, setRawFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [context, setContext] = useState("Bảo vệ đồ án");
  const [customTitle, setCustomTitle] = useState("");
  const [maxFileSizeMb, setMaxFileSizeMb] = useState<number>(100);
  const inputRef = useRef<HTMLInputElement>(null);
  const previewVideoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    let mounted = true;
    presentationService
      .getUploadConstraints()
      .then((cfg) => {
        if (mounted && cfg?.max_file_size_mb > 0) {
          setMaxFileSizeMb(cfg.max_file_size_mb);
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const selectFile = useCallback(
    (f: File) => {
      if (f.size > maxFileSizeMb * 1024 * 1024) {
        setErrorMessage(
          `Dung lượng file vượt quá giới hạn (tối đa ${maxFileSizeMb}MB). Vui lòng chọn video nhỏ hơn.`
        );
        return;
      }
      setPreviewUrl((prev) => {
        if (prev && prev.startsWith("blob:")) {
          URL.revokeObjectURL(prev);
        }
        return URL.createObjectURL(f);
      });
      setRawFile(f);
      setFile({
        name: f.name,
        size: `${(f.size / 1024 / 1024).toFixed(1)} MB`,
      });
      setCustomTitle(f.name.replace(/\.[^/.]+$/, "").replace(/[_-]+/g, " ").trim());
      setState("selected");
      setErrorMessage(null);
    },
    [maxFileSizeMb]
  );

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(true);
  }, []);

  const onDragLeave = useCallback(() => setDragging(false), []);

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(false);
      const f = e.dataTransfer.files[0];
      if (f) selectFile(f);
    },
    [selectFile]
  );

  async function handleSend() {
    if (!rawFile) {
      setErrorMessage("Vui lòng chọn tệp video trước khi gửi.");
      return;
    }

    setState("uploading");
    setUploadPct(0);
    setErrorMessage(null);

    const scenario = toScenario(context);
    const title =
      customTitle.trim() ||
      (file.name ? file.name.replace(/\.[^/.]+$/, "") : "Bài thuyết trình");

    try {
      const res = await presentationService.uploadVideo(
        rawFile,
        title,
        scenario,
        (pct) => setUploadPct(pct)
      );
      setState("done");
      setTimeout(() => onAnalyze(res.id), 600);
    } catch (err: any) {
      console.warn("[UploadPage] Lỗi tải lên video:", err);
      setState("selected");
      setErrorMessage(err.message || "Không thể tải lên file video này. Vui lòng thử lại.");
    }
  }

  function handleRemove() {
    if (previewUrl && previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrl);
    }
    setRawFile(null);
    setPreviewUrl(null);
    setFile({ name: "", size: "" });
    setCustomTitle("");
    setState("idle");
    setUploadPct(0);
    setErrorMessage(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  const isUploading = state === "uploading";
  const isDone = state === "done";

  return (
    <div
      className="flex h-screen overflow-hidden text-[#11241E]"
      style={{
        background:
          "radial-gradient(ellipse at 80% 0%, #e7f7ee 0%, #f5faf7 42%, #f4faf6 80%)",
      }}
    >
      <Sidebar userRole={userRole} activeItem="upload" onNav={onNav} />

      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto relative">
        {/* Subtle floating stage sparkles background */}
        <SparkleFieldCanvas />

        {/* Hidden File Input */}
        <input
          ref={inputRef}
          type="file"
          accept=".mp4,.webm,.avi,.mov"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) selectFile(f);
          }}
        />

        {/* Top Header */}
        <header className="relative z-10 max-w-[1200px] w-full mx-auto px-6 sm:px-8 pt-6 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h1 className="text-[24px] sm:text-[26px] font-bold text-[#11241E] tracking-[-0.02em]">
            Tải lên video thuyết trình
          </h1>

          {/* Step Indicator */}
          <div className="hidden sm:flex items-center gap-2.5 bg-white/90 border border-[#e3efe8] rounded-full px-4 py-2">
            {[
              { n: 1, label: "Chọn video", done: state !== "idle" },
              { n: 2, label: "Phân tích", done: isDone },
              { n: 3, label: "Báo cáo", done: false },
            ].map(({ n, label, done }, i) => (
              <div key={n} className="flex items-center gap-2">
                <div className="flex items-center gap-1.5">
                  <div
                    className={`w-5.5 h-5.5 rounded-full flex items-center justify-center text-[11px] font-bold transition-colors ${
                      done
                        ? "bg-[#176b4b] text-white"
                        : "bg-[#edf7f1] text-[#286b50] border border-[#d7e9de]"
                    }`}
                  >
                    {done ? "✓" : n}
                  </div>
                  <span
                    className={`text-[12.5px] ${
                      done ? "text-[#11241E] font-semibold" : "text-[#75817b] font-medium"
                    }`}
                  >
                    {label}
                  </span>
                </div>
                {i < 2 && <div className="w-4 h-px bg-[#dcefe4]" />}
              </div>
            ))}
          </div>
        </header>

        {/* Main Body */}
        <div className="relative z-10 max-w-[1200px] w-full mx-auto px-6 sm:px-8 pb-8 pt-2 flex-1 flex flex-col justify-between gap-6">
          {errorMessage && (
            <div className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-[13px] flex items-center gap-2.5 toast-enter">
              <span>⚠️</span>
              <span className="font-medium">{errorMessage}</span>
            </div>
          )}

          {/* STATE 1: IDLE — Centered Clean Studio Dropzone */}
          {state === "idle" && (
            <div className="my-auto w-full max-w-[820px] mx-auto space-y-5 animate-enter">
              {/* 1-Click Scenario Selector Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {SCENARIO_OPTIONS.map((opt) => {
                  const active = context === opt.label;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => setContext(opt.label)}
                      className={`flex items-center gap-3 px-4 py-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                        active
                          ? "bg-[#176b4b] text-white border-[#176b4b]"
                          : "bg-white/95 text-[#11241E] border-[#e2eee7] hover:border-[#176b4b]/45 hover:bg-white"
                      }`}
                    >
                      <span
                        className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 transition-colors ${
                          active
                            ? "bg-white/20 text-white"
                            : "bg-[#e3f4eb] text-[#176b4b]"
                        }`}
                      >
                        {opt.icon}
                      </span>
                      <span className="text-[14px] font-semibold leading-tight">
                        {opt.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Spacious Magnetic Dropzone */}
              <div
                onDragOver={onDragOver}
                onDragLeave={onDragLeave}
                onDrop={onDrop}
                onClick={() => inputRef.current?.click()}
                className={`relative overflow-hidden rounded-[26px] border-2 border-dashed px-8 py-14 sm:py-16 text-center transition-all group surface-card cursor-pointer ${
                  dragging
                    ? "border-[#176b4b] bg-[#e9f4ed]/85 scale-[1.01]"
                    : "border-[#cde4d6] bg-white/95 hover:bg-white hover:border-[#176b4b]"
                }`}
              >
                <div className="relative z-10 flex flex-col items-center justify-center gap-5">
                  <div className="relative flex items-center justify-center">
                    <span
                      aria-hidden="true"
                      className={`absolute w-20 h-20 rounded-full bg-[#176b4b]/15 ${
                        dragging ? "animate-ripple" : "group-hover:animate-ripple"
                      }`}
                    />
                    <div className="relative w-16 h-16 rounded-2xl bg-[#e3f4eb] text-[#176b4b] flex items-center justify-center transition-transform duration-300 group-hover:-translate-y-1">
                      <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                        <path
                          d="M7 16a4 4 0 0 1-.88-7.903A5 5 0 1 1 15.9 6L16 6a5 5 0 0 1 1 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-[18px] font-bold text-[#11241E]">
                      {dragging ? "Thả tệp video vào đây" : "Kéo thả video thuyết trình vào đây"}
                    </p>
                    <p className="text-[13px] text-[#68766f]">
                      Hỗ trợ MP4, WebM, MOV · Tối đa {maxFileSizeMb} MB
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      inputRef.current?.click();
                    }}
                    className="btn-shine inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#176b4b] hover:bg-[#13573d] text-white text-[14px] font-semibold transition-all cursor-pointer"
                  >
                    <span>Chọn tệp từ máy tính</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STATE 2: SELECTED / UPLOADING / DONE — Balanced 2-Column Studio Review */}
          {(state === "selected" || isUploading || isDone) && (
            <div className="my-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-start animate-enter">
              {/* Left (7 cols): Video Preview Player */}
              <div className="lg:col-span-7 bg-white border border-[#e3efe8] rounded-[24px] p-4 space-y-3">
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[#176b4b] animate-pulse" />
                    <span className="text-[13px] font-bold text-[#11241E]">
                      Xem trước video
                    </span>
                  </div>
                  {state === "selected" && (
                    <button
                      type="button"
                      onClick={handleRemove}
                      className="text-[12.5px] font-semibold text-[#C24141] hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <span>Đổi video khác</span>
                    </button>
                  )}
                </div>

                {previewUrl && (
                  <div className="rounded-2xl overflow-hidden bg-[#0e1b16] border border-[#dce6e0] aspect-video max-h-[420px] flex items-center justify-center">
                    <video
                      ref={previewVideoRef}
                      src={previewUrl}
                      controls
                      playsInline
                      preload="metadata"
                      className="w-full h-full object-contain"
                      onLoadedMetadata={(e) => {
                        const d = e.currentTarget.duration;
                        if (d && !isNaN(d) && isFinite(d)) {
                          const m = Math.floor(d / 60);
                          const s = Math.floor(d % 60);
                          setFile((prev) => ({
                            ...prev,
                            duration: `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`,
                          }));
                        }
                      }}
                    />
                  </div>
                )}

                <div className="flex items-center justify-between text-[12.5px] bg-[#f5faf7] px-3.5 py-2.5 rounded-xl border border-[#e3efe8]">
                  <span className="font-medium text-[#11241E] truncate font-mono">
                    {file.name}
                  </span>
                  <div className="flex items-center gap-2.5 flex-shrink-0 text-[#54645c] font-mono">
                    <span>{file.size}</span>
                    {file.duration && (
                      <>
                        <span>·</span>
                        <span className="text-[#176b4b] font-semibold">{file.duration}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Right (5 cols): Session Setup & Launch */}
              <div className="lg:col-span-5 bg-white border border-[#e3efe8] rounded-[24px] p-6 space-y-5">
                <h2 className="text-[17px] font-bold text-[#11241E]">
                  Thiết lập phiên phân tích
                </h2>

                {/* Title Input */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="presentation-title"
                    className="block text-[12.5px] font-semibold text-[#54645c]"
                  >
                    Tiêu đề bài thuyết trình
                  </label>
                  <input
                    id="presentation-title"
                    type="text"
                    value={customTitle}
                    disabled={isUploading || isDone}
                    onChange={(e) => setCustomTitle(e.target.value)}
                    placeholder="Nhập tiêu đề phiên luyện tập..."
                    className="w-full h-11 px-3.5 rounded-xl bg-[#f5faf7] focus:bg-white border border-[#dcefe4] focus:border-[#176b4b] focus:ring-2 focus:ring-[#176b4b]/15 text-[14px] font-medium text-[#11241E] outline-none transition-all disabled:opacity-60"
                  />
                </div>

                {/* Scenario Pills */}
                <div className="space-y-2">
                  <span className="block text-[12.5px] font-semibold text-[#54645c]">
                    Ngữ cảnh thuyết trình
                  </span>
                  <div className="grid grid-cols-1 gap-2">
                    {SCENARIO_OPTIONS.map((opt) => {
                      const active = context === opt.label;
                      return (
                        <button
                          key={opt.label}
                          type="button"
                          disabled={isUploading || isDone}
                          onClick={() => setContext(opt.label)}
                          className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl border text-left transition-all cursor-pointer disabled:opacity-60 ${
                            active
                              ? "bg-[#e8f5ee] border-[#176b4b] text-[#11241E] font-semibold"
                              : "bg-[#f7fbf9] border-[#e3efe8] text-[#54645c] hover:border-[#176b4b]/40"
                          }`}
                        >
                          <span
                            className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                              active ? "bg-[#176b4b] text-white" : "bg-white text-[#54645c] border border-[#e3efe8]"
                            }`}
                          >
                            {opt.icon}
                          </span>
                          <span className="text-[13.5px]">{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Upload Progress */}
                {(isUploading || isDone) && (
                  <div className="space-y-1.5 pt-1">
                    <div className="flex justify-between text-[12.5px] font-medium">
                      <span className={isDone ? "text-[#176b4b] font-semibold" : "text-[#11241E]"}>
                        {isDone ? "Tải lên thành công!" : `Đang tải lên... ${uploadPct}%`}
                      </span>
                      <span className="text-[#68766f] font-mono">{uploadPct}%</span>
                    </div>
                    <div className="h-2 bg-[#e3efe8] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#176b4b] rounded-full bar-sheen transition-all duration-200"
                        style={{ width: `${uploadPct}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* CTA Button */}
                {state === "selected" && (
                  <Button
                    variant="primary"
                    size="lg"
                    className="btn-shine w-full justify-center text-[14.5px] font-semibold h-12 rounded-xl"
                    onClick={handleSend}
                  >
                    Bắt đầu phân tích
                  </Button>
                )}

                {isDone && (
                  <div className="flex items-center justify-center gap-2.5 bg-[#e8f5ee] border border-[#cde8d8] rounded-xl p-3 text-[13px] text-[#176b4b] font-semibold">
                    <span className="w-2 h-2 rounded-full bg-[#176b4b] animate-pulse" />
                    Đang chuyển sang màn hình phân tích...
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Compact Bottom Tips Strip */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
            {UPLOAD_TIPS.map((tip) => (
              <div
                key={tip.title}
                className="bg-white/85 rounded-2xl border border-[#e3efe8] px-4 py-3 flex items-center gap-3"
              >
                <div className="w-8 h-8 rounded-xl bg-[#e3f4eb] text-[#176b4b] flex items-center justify-center flex-shrink-0">
                  {tip.icon}
                </div>
                <p className="text-[13px] font-semibold text-[#11241E] leading-snug">
                  {tip.title}
                </p>
              </div>
            ))}
          </section>
        </div>
      </main>
    </div>
  );
}
