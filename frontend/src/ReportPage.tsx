import { useState, useEffect, useRef } from "react";
import { useParams } from "react-router-dom";
import Sidebar, { UserRole } from "./Sidebar";
import { Button, Card, Badge } from "./components/common";
import { getReportBySessionId, DetailedSessionReport } from "./mocks/mockHistory";
import { presentationService } from "./services";
import { useAuth } from "./context/AuthContext";
import { getScoreTheme, useAnimatedNumber } from "./utils/scoreTheme";

/* ── Dynamic Radar Chart (Color-Coded Axes + Bloom Animation) ─ */
function RadarChart({
  metrics,
  overallScore,
  activeAxis,
  onHoverAxis,
}: {
  metrics: DetailedSessionReport["radarMetrics"];
  overallScore: number;
  activeAxis: number | null;
  onHoverAxis: (idx: number | null) => void;
}) {
  const cx = 150,
    cy = 112,
    r = 72;
  const overallTheme = getScoreTheme(overallScore);

  const axes = [
    { label: "Tốc độ (WPM)", angle: -90, value: metrics.wpmPercent },
    { label: "Giao tiếp mắt", angle: -18, value: metrics.eyeContactPercent },
    { label: "Biểu cảm mặt", angle: 54, value: metrics.emotionPercent },
    { label: "Tư thế đầu", angle: 126, value: metrics.bodyLanguagePercent },
    { label: "Năng lượng giọng", angle: 198, value: metrics.volumePercent },
  ];

  const toXY = (angle: number, radius: number) => ({
    x: cx + radius * Math.cos((angle * Math.PI) / 180),
    y: cy + radius * Math.sin((angle * Math.PI) / 180),
  });

  const rings = [0.25, 0.5, 0.75, 1];
  const dataPoints = axes.map((a) => toXY(a.angle, r * a.value));
  const dataPath =
    dataPoints
      .map(
        (p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`
      )
      .join(" ") + " Z";

  return (
    <svg viewBox="0 0 300 224" className="w-full max-w-[288px] overflow-visible">
      <defs>
        <linearGradient id="radarFill" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={overallTheme.hex} stopOpacity="0.28" />
          <stop offset="100%" stopColor={overallTheme.hexLight} stopOpacity="0.06" />
        </linearGradient>
      </defs>

      {/* Grid rings */}
      {rings.map((s) => {
        const pts = axes.map((a) => toXY(a.angle, r * s));
        const d =
          pts
            .map(
              (p, i) =>
                `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`
            )
            .join(" ") + " Z";
        return (
          <path
            key={s}
            d={d}
            fill="none"
            stroke="#DCE5DF"
            strokeWidth="1"
            strokeDasharray={s === 1 ? undefined : "2 3"}
          />
        );
      })}

      {/* Axis spokes */}
      {axes.map((a, i) => {
        const end = toXY(a.angle, r);
        const isActive = activeAxis === i;
        return (
          <line
            key={a.label}
            x1={cx}
            y1={cy}
            x2={end.x.toFixed(1)}
            y2={end.y.toFixed(1)}
            stroke={isActive ? getScoreTheme(Math.round(a.value * 100)).hex : "#DCE5DF"}
            strokeWidth={isActive ? "1.6" : "1"}
            style={{ transition: "stroke 0.2s ease, stroke-width 0.2s ease" }}
          />
        );
      })}

      {/* Data polygon with bloom entrance */}
      <g className="animate-radar-bloom">
        <path
          d={dataPath}
          fill="url(#radarFill)"
          stroke={overallTheme.hex}
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {/* Color-coded data dots per axis */}
        {dataPoints.map((p, i) => {
          const scoreVal = Math.round(axes[i].value * 100);
          const dotTheme = getScoreTheme(scoreVal);
          const isActive = activeAxis === i;
          return (
            <g
              key={i}
              className="cursor-pointer"
              onMouseEnter={() => onHoverAxis(i)}
              onMouseLeave={() => onHoverAxis(null)}
            >
              {isActive && (
                <circle
                  cx={p.x}
                  cy={p.y}
                  r="9"
                  fill={dotTheme.hex}
                  fillOpacity="0.22"
                />
              )}
              <circle
                cx={p.x}
                cy={p.y}
                r={isActive ? "5.2" : "4"}
                fill={dotTheme.hex}
                stroke="white"
                strokeWidth="1.8"
                style={{ transition: "all 0.2s ease" }}
              />
            </g>
          );
        })}
      </g>

      {/* Labels */}
      {axes.map((a, i) => {
        const pos = toXY(a.angle, r + 16);
        const isActive = activeAxis === i;
        const axisTheme = getScoreTheme(Math.round(a.value * 100));
        return (
          <text
            key={a.label}
            x={pos.x}
            y={pos.y}
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize={isActive ? "9.8" : "9"}
            fontWeight={isActive ? "700" : "500"}
            fill={isActive ? axisTheme.textHex : "#69766F"}
            fontFamily="Plus Jakarta Sans, sans-serif"
            className="cursor-pointer"
            onMouseEnter={() => onHoverAxis(i)}
            onMouseLeave={() => onHoverAxis(null)}
          >
            {a.label}
          </text>
        );
      })}
    </svg>
  );
}

/* ── Animated Score Ring (Dynamic Red / Amber / Green) ──────── */
function ScoreRing({ score }: { score: number }) {
  const [animatedScore, setAnimatedScore] = useState(0);
  const displayNum = useAnimatedNumber(score, 850);
  const theme = getScoreTheme(score);

  useEffect(() => {
    const id = requestAnimationFrame(() => setAnimatedScore(score));
    return () => cancelAnimationFrame(id);
  }, [score]);

  const R = 48,
    sw = 7;
  const circ = 2 * Math.PI * (R - sw / 2);
  const dash = (Math.min(100, Math.max(0, animatedScore)) / 100) * circ;

  return (
    <div className="relative flex-shrink-0 flex items-center justify-center">
      {/* Ambient pulsing halo matched to score color */}
      <div
        aria-hidden="true"
        className="absolute inset-1 rounded-full animate-score-halo pointer-events-none"
        style={{
          background: `radial-gradient(circle, ${theme.glowRgba} 0%, transparent 70%)`,
        }}
      />
      <svg
        width={R * 2}
        height={R * 2}
        viewBox={`0 0 ${R * 2} ${R * 2}`}
        className="-rotate-90 relative z-10"
      >
        <circle
          cx={R}
          cy={R}
          r={R - sw / 2}
          fill="none"
          stroke={theme.softBg}
          strokeWidth={sw}
        />
        <circle
          cx={R}
          cy={R}
          r={R - sw / 2}
          fill="none"
          stroke={theme.hex}
          strokeWidth={sw}
          strokeDasharray={`${dash} ${circ}`}
          strokeLinecap="round"
          style={{
            transition: "stroke-dasharray 0.9s cubic-bezier(0.22, 1, 0.36, 1)",
            filter: `drop-shadow(0 0 6px ${theme.glowRgba})`,
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center z-20">
        <span
          className="text-[25px] font-extrabold leading-none tabular-nums tracking-tight"
          style={{ color: theme.textHex }}
        >
          {displayNum}
        </span>
        <span className="text-[10.5px] font-semibold text-[#75817b] mt-0.5">
          / 100
        </span>
      </div>
    </div>
  );
}

/* ── Unified Color-Coded Metric Bar with Liquid Fill ────────── */
function MetricBar({
  label,
  value,
  max = 100,
  unit = "%",
  delayMs = 0,
}: {
  label: string;
  value: number;
  max?: number;
  unit?: string;
  delayMs?: number;
}) {
  const [mounted, setMounted] = useState(false);
  const pct = Math.min(100, Math.max(0, (value / max) * 100));
  const theme = getScoreTheme(pct);

  useEffect(() => {
    const t = window.setTimeout(() => setMounted(true), delayMs);
    return () => window.clearTimeout(t);
  }, [delayMs, value]);

  return (
    <div className="space-y-1">
      <div className="flex justify-between items-center text-[12.5px]">
        <span className="font-medium text-[#54645c]">{label}</span>
        <span
          className="font-bold tabular-nums"
          style={{ color: theme.textHex }}
        >
          {value}
          {unit}
        </span>
      </div>
      <div className="h-2 bg-[#edf2ef] rounded-full overflow-hidden">
        <div
          className="h-full rounded-full bar-sheen"
          style={{
            width: mounted ? `${pct}%` : "0%",
            background: theme.barGradient,
            transition: "width 0.85s cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        />
      </div>
    </div>
  );
}

/* ── Main Report Page ─────────────────────────────────────── */
interface ReportPageProps {
  onNav: (view: string) => void;
  userRole: UserRole;
}

export default function ReportPage({ onNav, userRole }: ReportPageProps) {
  const { sessionId } = useParams<{ sessionId: string }>();
  const { currentUser } = useAuth();
  const [report, setReport] = useState<DetailedSessionReport | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [hoverMarker, setHoverMarker] = useState<number | null>(null);
  const [playhead, setPlayhead] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [videoDuration, setVideoDuration] = useState(180);
  const [currentTime, setCurrentTime] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [videoError, setVideoError] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [useNativeControls, setUseNativeControls] = useState(false);
  const [showCaptions, setShowCaptions] = useState(true);
  const [copiedTranscript, setCopiedTranscript] = useState(false);
  const [transcriptView, setTranscriptView] = useState<"segments" | "full">("full");
  const [activeRadarAxis, setActiveRadarAxis] = useState<number | null>(null);
  const [markerFilter, setMarkerFilter] = useState<"ALL" | "Cần lưu ý" | "Từ đệm" | "Nhịp điệu">("ALL");
  const videoRef = useRef<HTMLVideoElement>(null);

  // Phím tắt điều khiển video thông minh: Space (Play/Pause), Left/Right (Tua 5s)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      const vid = videoRef.current;
      if (!vid) return;

      if (e.code === "Space") {
        e.preventDefault();
        if (vid.paused) {
          vid.play().then(() => setIsPlaying(true)).catch(() => {});
        } else {
          vid.pause();
          setIsPlaying(false);
        }
      } else if (e.code === "ArrowRight") {
        e.preventDefault();
        const next = Math.min(vid.duration || videoDuration, vid.currentTime + 5);
        vid.currentTime = next;
        setCurrentTime(next);
      } else if (e.code === "ArrowLeft") {
        e.preventDefault();
        const next = Math.max(0, vid.currentTime - 5);
        vid.currentTime = next;
        setCurrentTime(next);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [videoDuration]);

  useEffect(() => {
    if (!sessionId) {
      setLoading(false);
      return;
    }

    let isSubscribed = true;
    setLoading(true);

    presentationService
      .getReport(sessionId)
      .then((data) => {
        if (!isSubscribed) return;
        setVideoError(false);
        const durSeconds = data.duration_sec && data.duration_sec > 0 ? Math.round(data.duration_sec) : 180;
        setVideoDuration(durSeconds);
        const durMinutes = Math.floor(durSeconds / 60);
        const durSecRemainder = Math.floor(durSeconds % 60);
        const formattedDuration = `${String(durMinutes).padStart(2, "0")}:${String(durSecRemainder).padStart(2, "0")}`;

        const scenarioMap: Record<string, string> = {
          ACADEMIC: "Bảo vệ đồ án",
          PITCHING: "Gọi vốn",
          INTERVIEW: "Hùng biện",
        };
        const eyeScore = data.radar_scores?.eye_contact ?? 0;
        const postureScore = data.radar_scores?.body_language ?? 0;
        const speechScore = data.radar_scores?.speech_rate ?? 0;
        const emotionScore = data.radar_scores?.facial_expression ?? data.radar_scores?.pitch ?? 0;
        const volumeScore = data.radar_scores?.voice_energy ?? data.radar_scores?.pitch ?? 0;
        const fillerScore =
          data.radar_scores?.filler_control ??
          data.radar_scores?.content ??
          Math.max(0, 100 - (data.audio_metrics?.filler_words_count ?? 0) * 10);
        const totalScoreVal = data.total_score ?? 0;

        const mapped: DetailedSessionReport = {
          sessionId: data.presentation_id,
          title: data.title || "Bài thuyết trình",
          date: new Date(data.created_at).toLocaleDateString("vi-VN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          }),
          duration: formattedDuration,
          context: (data.scenario && scenarioMap[data.scenario]) || "Bảo vệ đồ án",
          overallScore: Math.round(totalScoreVal),
          trendScore: Math.round(data.trend_score ?? 0),
          grade:
            totalScoreVal >= 90
              ? "A+"
              : totalScoreVal >= 80
              ? "A"
              : totalScoreVal >= 70
              ? "B+"
              : totalScoreVal >= 55
              ? "B"
              : "C",
          gradeDescription: data.badge_title || "Diễn giả Tiềm Năng",
          radarMetrics: {
            wpmPercent: Math.min(100, Math.max(0, Math.round(speechScore))) / 100,
            eyeContactPercent: Math.min(100, Math.max(0, Math.round(eyeScore))) / 100,
            emotionPercent: Math.min(100, Math.max(0, Math.round(emotionScore))) / 100,
            bodyLanguagePercent: Math.min(100, Math.max(0, Math.round(postureScore))) / 100,
            volumePercent: Math.min(100, Math.max(0, Math.round(volumeScore))) / 100,
          },
          metricBars: {
            eyeContact: Math.round(eyeScore),
            facialExpression: Math.round(emotionScore),
            wpmSpeed: Math.round(speechScore),
            confidence: Math.round(postureScore),
            fillerWordControl: Math.round(fillerScore),
          },
          rawMetrics: {
            eyeContact: Math.round(data.radar_scores?.eye_contact_pct ?? eyeScore),
            wpm: data.audio_metrics?.wpm ?? 0,
            fillerWords: data.audio_metrics?.filler_words_count ?? 0,
            faceCoveragePct: data.radar_scores?.face_coverage_pct ?? null,
            eyeContactPct: data.radar_scores?.eye_contact_pct ?? null,
            headStabilityPct: data.radar_scores?.head_stability_pct ?? null,
            smilePct: data.radar_scores?.smile_pct ?? null,
          },
          timelineMarkers: (data.timeline_errors || []).map((err) => {
            const errType = (err.type || "").toUpperCase();
            const isCritical =
              errType.includes("LOST") ||
              errType.includes("FACE") ||
              errType.includes("POSTURE");
            const isFiller = errType.includes("FILLER");
            const cleanLabel = (err.message || "")
              .replace(/\s*\((?:nonlexical_filler|discourse_filler|độ lệch ánh nhìn[^)]*)\)/gi, "")
              .trim();
            return {
              pct: Math.min(95, Math.max(5, (err.timestamp / durSeconds) * 100)),
              timestamp: err.timestamp,
              color: isCritical ? "#C24141" : isFiller ? "#B7791F" : "#3B82F6",
              symbol: isCritical ? "⚠️" : isFiller ? "💬" : "⚡",
              label: cleanLabel || err.message,
              severity: isCritical ? "Cần lưu ý" : isFiller ? "Từ đệm" : "Nhịp điệu",
            };
          }),
          transcript:
            typeof data.transcript?.full_text === "string"
              ? data.transcript.full_text
              : "Bản bóc băng lời nói đang được hoàn thiện...",
          transcriptSource:
            typeof data.transcript?.source === "string" ? data.transcript.source : undefined,
          transcriptSegments: Array.isArray(data.transcript?.segments)
            ? data.transcript.segments.filter(
                (seg) => seg && typeof seg.text === "string" && seg.text.trim().length > 0
              )
            : [],
          strengths: {
            title: "Điểm mạnh",
            description: data.ai_feedback?.strengths?.join(". ") || "Giữ vững giao tiếp mắt tốt và phong thái đĩnh đạc.",
            items: (data.ai_feedback?.strengths || []).filter((s) => Boolean(s && s.trim())),
          },
          improvements: {
            title: "Cần cải thiện",
            description: data.ai_feedback?.weaknesses?.join(". ") || "Cần điều tiết nhịp thở và giảm các khoảng dừng ngập ngừng.",
            items: (data.ai_feedback?.weaknesses || []).filter((s) => Boolean(s && s.trim())),
          },
          recommendation: {
            title: "Khuyến nghị từ AI Coach",
            description: data.ai_feedback?.action_items?.join(". ") || "Luyện tập ngẩng cao đầu duy trì ánh mắt ngay cả khi suy nghĩ.",
            items: (data.ai_feedback?.action_items || []).filter((s) => Boolean(s && s.trim())),
          },
        };

        setReport(mapped);
        if (data.video_url) {
          setVideoUrl(presentationService.resolveVideoUrl(data.video_url));
        }
        setLoading(false);
      })
      .catch((err) => {
        console.warn("[ReportPage] Lấy báo cáo từ API không thành công, sử dụng dữ liệu mẫu:", err);
        const fallback = getReportBySessionId(sessionId);
        setReport(fallback || null);
        // Luôn luôn kết nối luồng video thật từ backend để người dùng phát lại được video
        if (sessionId) {
          setVideoUrl(presentationService.resolveVideoUrl(`/presentations/${sessionId}/video`));
        }
        setLoading(false);
      });

    return () => {
      isSubscribed = false;
    };
  }, [sessionId]);

  const formatTime = (seconds: number): string => {
    if (!seconds || isNaN(seconds) || seconds < 0) return "00:00";
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  const handleSeek = (newPct: number) => {
    setPlayhead(newPct);
    if (videoRef.current && videoDuration > 0) {
      const targetTime = (newPct / 100) * videoDuration;
      videoRef.current.currentTime = targetTime;
      setCurrentTime(targetTime);
    }
  };

  const handleMarkerClick = (marker: { pct: number; timestamp?: number }) => {
    if (videoRef.current) {
      let targetTime = marker.timestamp;
      if (targetTime === undefined) {
        targetTime = (marker.pct / 100) * (videoDuration || 180);
      }
      videoRef.current.currentTime = targetTime;
      setCurrentTime(targetTime);
      setPlayhead(videoDuration > 0 ? (targetTime / videoDuration) * 100 : marker.pct);
      videoRef.current.play().catch(() => { });
      setIsPlaying(true);
    } else {
      setPlayhead(marker.pct);
    }
  };

  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      const dur = videoRef.current.duration;
      if (dur && !isNaN(dur) && isFinite(dur)) {
        setVideoDuration(dur);
      }
      // Nạp frame đầu tiên để không bị đen màn hình khi tải trang
      if (videoRef.current.currentTime === 0) {
        try {
          videoRef.current.currentTime = 0.001;
        } catch (_) { }
      }
    }
  };

  const handleLoadedData = () => {
    if (videoRef.current && videoRef.current.currentTime === 0) {
      try {
        videoRef.current.currentTime = 0.001;
      } catch (_) { }
    }
  };

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      const cur = videoRef.current.currentTime;
      const dur = videoRef.current.duration || videoDuration || 180;
      setCurrentTime(cur);
      if (dur > 0) {
        setPlayhead((cur / dur) * 100);
      }
    }
  };

  const toggleMute = () => {
    if (videoRef.current) {
      const nextMuted = !videoRef.current.muted;
      videoRef.current.muted = nextMuted;
      setIsMuted(nextMuted);
    }
  };

  const toggleFullscreen = () => {
    if (videoRef.current) {
      if (!document.fullscreenElement) {
        videoRef.current.requestFullscreen().catch(() => { });
      } else {
        document.exitFullscreen().catch(() => { });
      }
    }
  };

  const togglePlay = () => {
    if (!videoRef.current) return;
    if (videoRef.current.paused) {
      const playPromise = videoRef.current.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            setIsPlaying(true);
            setVideoError(false);
          })
          .catch((err) => {
            console.warn("[ReportPage] Trình duyệt chặn autoplay có tiếng, thử chế độ tắt tiếng:", err);
            if (videoRef.current) {
              videoRef.current.muted = true;
              setIsMuted(true);
              videoRef.current
                .play()
                .then(() => setIsPlaying(true))
                .catch(() => setVideoError(true));
            }
          });
      }
    } else {
      videoRef.current.pause();
      setIsPlaying(false);
    }
  };

  const changeRate = (rate: number) => {
    setPlaybackRate(rate);
    if (videoRef.current) {
      videoRef.current.playbackRate = rate;
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen bg-[#F5F7F6] overflow-hidden  text-[#24312B]">
        <Sidebar userRole={userRole} activeItem="history" onNav={onNav} />
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="flex flex-col items-center gap-3">
            <div className="w-8 h-8 rounded-full border-3 border-[#276749] border-t-transparent animate-spin" />
            <p className="text-[13.5px] font-medium text-[#69766F]">Đang tải báo cáo phân tích...</p>
          </div>
        </main>
      </div>
    );
  }

  /* Trạng thái khi không tìm thấy phiên hoặc ID không hợp lệ */
  if (!report) {
    return (
      <div className="flex h-screen bg-[#F5F7F6] overflow-hidden  text-[#24312B]">
        <Sidebar userRole={userRole} activeItem="history" onNav={onNav} />
        <main className="flex-1 flex items-center justify-center p-6">
          <Card className="max-w-md w-full p-8 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-[#FEE2E2] text-[#C24141] flex items-center justify-center mx-auto text-xl font-bold">
              !
            </div>
            <div className="space-y-1">
              <h2 className="text-[16px] font-bold text-[#24312B]">
                Không tìm thấy phiên luyện tập
              </h2>
              <p className="text-[12px] text-[#69766F] leading-relaxed">
                Phiên luyện tập với mã nhận diện "{sessionId || "chưa xác định"}" không tồn tại hoặc đã bị gỡ bỏ khỏi hệ thống.
              </p>
            </div>
            <div className="pt-2">
              <Button
                variant="primary"
                size="md"
                onClick={() => onNav("history")}
                className="w-full justify-center"
              >
                Quay lại danh sách lịch sử
              </Button>
            </div>
          </Card>
        </main>
      </div>
    );
  }

  const handleSeekToTime = (sec: number) => {
    const safeSec = Math.max(0, sec);
    if (videoRef.current) {
      videoRef.current.currentTime = safeSec;
      setCurrentTime(safeSec);
      setPlayhead(videoDuration > 0 ? Math.min(100, (safeSec / videoDuration) * 100) : 0);
      videoRef.current.play().catch(() => {});
      setIsPlaying(true);
    } else {
      setCurrentTime(safeSec);
      setPlayhead(videoDuration > 0 ? Math.min(100, (safeSec / videoDuration) * 100) : 0);
    }
  };

  const renderHighlightedTranscript = (text: string) => {
    const fillerRegex =
      /(?<![\p{L}\p{N}_])(ừm|ờ|à|ơ|ưm|thì là|kiểu như|nói chung là|tức là|nghĩa là)(?![\p{L}\p{N}_])/giu;
    const parts = text.split(fillerRegex);
    return parts.map((part, idx) =>
      idx % 2 === 1 ? (
        <mark
          key={idx}
          className="px-1 py-0.5 mx-0.5 rounded bg-[#FEF3C7] text-[#92400E] font-semibold"
          title="Từ đệm phát hiện"
        >
          {part}
        </mark>
      ) : (
        <span key={idx}>{part}</span>
      )
    );
  };

  const handleCopyTranscript = () => {
    if (!report?.transcript) return;
    navigator.clipboard?.writeText(report.transcript).then(() => {
      setCopiedTranscript(true);
      window.setTimeout(() => setCopiedTranscript(false), 2000);
    });
  };

  const activeCaptionSegment = report?.transcriptSegments?.find(
    (seg) => currentTime >= seg.start_sec && currentTime <= seg.end_sec + 0.5
  );
  const activeCaptionText =
    activeCaptionSegment?.text ||
    (report?.transcriptSegments && report.transcriptSegments.length > 0
      ? report.transcriptSegments[0].text
      : report?.transcript || "");

  const handleExportPdf = () => {
    if (!report) return;
    const esc = (str: string) =>
      String(str || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");

    const markersHtml =
      report.timelineMarkers.length > 0
        ? report.timelineMarkers
            .map(
              (m) =>
                `<li><strong>${formatTime(m.timestamp ?? (m.pct / 100) * videoDuration)}</strong> (${esc(
                  m.severity
                )}): ${esc(m.label)}</li>`
            )
            .join("")
        : "<li>Không ghi nhận mốc lỗi nổi bật.</li>";

    const html = `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <title>Báo cáo Đánh giá Thuyết trình - ${esc(report.title)}</title>
  <style>
    body { font-family: Arial, sans-serif; color: #24312B; margin: 28px; line-height: 1.55; }
    h1 { color: #276749; font-size: 22px; margin-bottom: 4px; }
    .meta { color: #69766F; font-size: 13px; margin-bottom: 20px; }
    .score-box { display: flex; gap: 18px; align-items: center; padding: 14px 18px; border: 1px solid #DCE5DF; border-radius: 10px; background: #F5F7F6; margin-bottom: 20px; }
    .score-num { font-size: 36px; font-weight: 700; color: #276749; }
    .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 20px; }
    .card { border: 1px solid #DCE5DF; border-radius: 8px; padding: 12px; }
    .card .label { font-size: 11px; color: #69766F; text-transform: uppercase; }
    .card .val { font-size: 18px; font-weight: 700; margin-top: 4px; }
    h2 { font-size: 15px; color: #276749; border-bottom: 1px solid #DCE5DF; padding-bottom: 4px; margin-top: 20px; }
    ul { padding-left: 18px; }
    li { margin-bottom: 4px; font-size: 13px; }
    p { font-size: 13px; }
  </style>
</head>
<body>
  <h1>${esc(report.title)}</h1>
  <div class="meta">Ngữ cảnh: ${esc(report.context)} · Ngày: ${esc(report.date)} · Thời lượng: ${esc(report.duration)}</div>
  <div class="score-box">
    <div class="score-num">${report.overallScore}/100</div>
    <div>
      <div style="font-weight:700;font-size:15px;">${esc(report.grade)} — ${esc(report.gradeDescription)}</div>
      <div style="font-size:12px;color:#69766F;">Báo cáo phân tích kỹ năng thuyết trình — oravue</div>
    </div>
  </div>
  <div class="grid">
    <div class="card"><div class="label">Giao tiếp mắt</div><div class="val">${report.rawMetrics.eyeContact}%</div></div>
    <div class="card"><div class="label">Tốc độ nói</div><div class="val">${report.rawMetrics.wpm} WPM</div></div>
    <div class="card"><div class="label">Từ đệm phát hiện</div><div class="val">${report.rawMetrics.fillerWords} từ</div></div>
  </div>
  <h2>Nhận xét từ AI Coach</h2>
  <p><strong>${esc(report.strengths.title)}:</strong> ${esc(report.strengths.description)}</p>
  <p><strong>${esc(report.improvements.title)}:</strong> ${esc(report.improvements.description)}</p>
  <p><strong>${esc(report.recommendation.title)}:</strong> ${esc(report.recommendation.description)}</p>
  <h2>Các mốc thời gian cần lưu ý</h2>
  <ul>${markersHtml}</ul>
  <h2>Nội dung tóm tắt / Transcript</h2>
  <p>${esc(report.transcript)}</p>
</body>
</html>`;

    const printWin = window.open("", "_blank", "width=900,height=700");
    if (printWin) {
      printWin.document.open();
      printWin.document.write(html);
      printWin.document.close();
      printWin.focus();
      setTimeout(() => {
        printWin.print();
      }, 250);
    } else {
      window.print();
    }
  };

  return (
    <div
      className="flex h-screen overflow-hidden  text-[#172b25]"
      style={{
        background:
          "radial-gradient(ellipse at 80% 0%, #e7f7ee 0%, #f5faf7 38%, #f4faf6 75%)",
      }}
    >
      <Sidebar userRole={userRole} activeItem="history" onNav={onNav} />

      {/* ── MAIN CONTENT ──────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Header */}
        <header className="h-16 flex-shrink-0 bg-white/85 backdrop-blur-sm border-b border-[#e5eee9] flex items-center justify-between px-6 z-10">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onNav("history")}
              className="p-1.5 rounded-xl text-[#68766f] hover:text-[#176b4b] hover:bg-[#edf7f1] transition-colors"
              title="Quay lại lịch sử"
              aria-label="Quay lại lịch sử"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <path
                  d="M15 19l-7-7 7-7"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-[17.5px] font-bold text-[#172b25] leading-tight">
                  {report.title}
                </h1>
                <Badge variant="primary">Báo cáo hoàn chỉnh</Badge>
              </div>
              <p className="text-[12.5px] text-[#75817b] mt-0.5">
                Ngày ghi: {report.date} · Thời lượng: {report.duration} · Ngữ cảnh: {report.context}
              </p>
            </div>
          </div>

          <Button
            variant="secondary"
            size="sm"
            onClick={handleExportPdf}
            leftIcon={
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 3v12M7 10l5 5 5-5M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            }
          >
            Xuất PDF
          </Button>
        </header>

        {/* Body Layout: 60 / 40 Split */}
        <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
          {/* ── LEFT: Video, Timeline & Transcript (60%) ───── */}
          <div className="flex-1 lg:flex-[6] min-w-0 flex flex-col overflow-y-auto p-5 space-y-4 border-r border-[#e5eee9]">
            {/* Video Player Box */}
            <div className="w-full aspect-video min-h-[300px] max-h-[520px] rounded-2xl overflow-hidden bg-black border border-[#DCE5DF] relative group select-none shadow-md flex items-center justify-center">
              {videoUrl ? (
                <>
                  <video
                    ref={videoRef}
                    src={videoUrl}
                    crossOrigin="anonymous"
                    controls={useNativeControls}
                    className="w-full h-full object-contain bg-black cursor-pointer"
                    onClick={togglePlay}
                    onTimeUpdate={handleTimeUpdate}
                    onLoadedMetadata={handleLoadedMetadata}
                    onLoadedData={handleLoadedData}
                    onPlay={() => setIsPlaying(true)}
                    onPause={() => setIsPlaying(false)}
                    onEnded={() => setIsPlaying(false)}
                    onError={(e) => {
                      console.warn("[ReportPage] Trình duyệt báo lỗi giải mã video:", e);
                      setVideoError(true);
                    }}
                    playsInline
                    preload="auto"
                  />

                  {/* Lớp gradient đáy - chỉ ở 1/3 dưới để text và thanh điều khiển dễ đọc, không che mờ video */}
                  {!useNativeControls && (
                    <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/85 via-black/35 to-transparent pointer-events-none z-10" />
                  )}

                  {/* Nút bật/tắt phụ đề trực tiếp (CC) góc trên phải khung video */}
                  {!videoError && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowCaptions((v) => !v);
                      }}
                      title={showCaptions ? "Ẩn bản ghi lời nói trên video" : "Hiện bản ghi lời nói trên video"}
                      className={`absolute top-3 right-3 z-20 px-2.5 py-1 rounded-lg text-[11px] font-bold tracking-wide border transition-all cursor-pointer backdrop-blur-sm ${
                        showCaptions
                          ? "bg-[#276749]/90 text-white border-white/30"
                          : "bg-black/55 text-white/75 border-white/20 hover:bg-black/75"
                      }`}
                    >
                      CC {showCaptions ? "BẬT" : "TẮT"}
                    </button>
                  )}

                  {/* Phụ đề / Bản ghi lời nói trực tiếp trên khung Video */}
                  {showCaptions && !videoError && activeCaptionText && (
                    <div
                      className={`absolute inset-x-4 z-20 flex justify-center pointer-events-none ${
                        useNativeControls ? "bottom-14" : "bottom-16"
                      }`}
                    >
                      <div className="max-w-[92%] px-3.5 py-2 rounded-xl bg-black/75 backdrop-blur-sm text-white text-[13px] leading-snug text-center shadow-lg border border-white/10 line-clamp-2">
                        {activeCaptionText}
                      </div>
                    </div>
                  )}

                  {/* Nút Play to ở tâm khi video dừng - Trong suốt không phủ rèm đen */}
                  {!isPlaying && !videoError && !useNativeControls && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
                      <button
                        type="button"
                        onClick={togglePlay}
                        className="pointer-events-auto w-16 h-16 rounded-full bg-[#276749]/95 hover:bg-[#276749] text-white flex items-center justify-center shadow-2xl hover:scale-110 active:scale-95 transition-all cursor-pointer border-2 border-white/30 backdrop-blur-xs"
                        aria-label="Phát video"
                      >
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="white" className="ml-1">
                          <polygon points="5 3 19 12 5 21 5 3" />
                        </svg>
                      </button>
                    </div>
                  )}

                  {/* Cảnh báo và giải pháp khi trình duyệt không giải mã được video */}
                  {videoError && (
                    <div className="absolute inset-0 z-30 bg-black/90 flex flex-col items-center justify-center p-6 text-center text-white space-y-3">
                      <div className="w-12 h-12 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center">
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                          <line x1="12" y1="9" x2="12" y2="13" />
                          <line x1="12" y1="17" x2="12.01" y2="17" />
                        </svg>
                      </div>
                      <div className="space-y-1">
                        <p className="font-semibold text-[14px]">Không thể giải mã trực tiếp khung hình video</p>
                        <p className="text-[12px] text-white/70 max-w-md">
                          Video đã được nộp và phân tích AI thành công. Vui lòng mở video trong tab mới hoặc bật trình phát gốc của trình duyệt.
                        </p>
                      </div>
                      <div className="flex items-center gap-3 pt-1">
                        <a
                          href={videoUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="px-4 py-2 rounded-lg bg-[#276749] text-white text-[12px] font-medium hover:bg-[#1f533a] transition-all"
                        >
                          Mở video trong tab mới ↗
                        </a>
                        <button
                          type="button"
                          onClick={() => {
                            setVideoError(false);
                            setUseNativeControls(true);
                          }}
                          className="px-4 py-2 rounded-lg bg-white/20 text-white text-[12px] font-medium hover:bg-white/30 transition-all"
                        >
                          Dùng trình phát gốc
                        </button>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center bg-[#1A231F] text-white/70 relative">
                  <img
                    src="https://images.unsplash.com/photo-1758876020207-67890de8aa73?w=900&h=506&fit=crop&auto=format"
                    alt="Recorded presentation session"
                    className="w-full h-full object-cover opacity-60 absolute inset-0"
                  />
                  <div className="relative z-10 flex flex-col items-center gap-2">
                    <div className="w-12 h-12 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="white">
                        <polygon points="5 3 19 12 5 21 5 3" />
                      </svg>
                    </div>
                    <span className="text-xs text-white/80 font-medium">Video lưu trữ (Mô phỏng dữ liệu)</span>
                  </div>
                </div>
              )}

              {/* Top Session Info Pill và Controls toggle */}
              {!useNativeControls && (
                <>
                  <div className="absolute top-3 left-3 z-20 pointer-events-none">
                    <span className="bg-black/60 backdrop-blur-sm text-white text-[11px] font-medium px-2.5 py-1 rounded-md border border-white/10 flex items-center gap-1.5 shadow-sm">
                      <span className="w-2 h-2 rounded-full bg-[#276749] animate-pulse" />
                      Phiên #{report.sessionId} — {videoUrl ? "Video bài thuyết trình" : "Video lưu trữ"}
                    </span>
                  </div>

                  <div className="absolute top-3 right-3 z-20 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setUseNativeControls(true)}
                      className="bg-black/60 backdrop-blur-sm text-white/90 hover:text-white text-[11px] font-medium px-2 py-1 rounded-md border border-white/10 hover:bg-black/80 transition-all cursor-pointer shadow-sm"
                      title="Bật trình phát gốc của trình duyệt (HTML5 Controls)"
                    >
                      Điều khiển gốc
                    </button>
                    <div className="bg-black/60 backdrop-blur-sm text-white text-[11.5px] font-mono font-medium px-2.5 py-1 rounded-md border border-white/10 shadow-sm">
                      {formatTime(videoDuration)}
                    </div>
                  </div>
                </>
              )}

              {/* Bottom Playback Controls */}
              {!useNativeControls && (
                <div className="absolute bottom-0 left-0 right-0 px-4 py-3 flex flex-col gap-2 z-20">
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={0.1}
                    value={playhead}
                    onChange={(e) => handleSeek(Number(e.target.value))}
                    className="w-full h-1.5 accent-[#276749] bg-white/30 rounded cursor-pointer transition-all"
                    aria-label="Tua video"
                  />
                  <div className="flex items-center justify-between text-[12px] text-white">
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={togglePlay}
                        className="w-8 h-8 rounded-md bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors cursor-pointer"
                        aria-label={isPlaying ? "Tạm dừng video" : "Phát video"}
                      >
                        {isPlaying ? (
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="white">
                            <rect x="6" y="4" width="4" height="16" />
                            <rect x="14" y="4" width="4" height="16" />
                          </svg>
                        ) : (
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="white">
                            <polygon points="5 3 19 12 5 21 5 3" />
                          </svg>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={toggleMute}
                        className="w-8 h-8 rounded-md bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors cursor-pointer"
                        aria-label={isMuted ? "Bật âm thanh" : "Tắt âm thanh"}
                        title={isMuted ? "Bật âm thanh" : "Tắt âm thanh"}
                      >
                        {isMuted ? (
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="white" />
                            <line x1="23" y1="9" x2="17" y2="15" />
                            <line x1="17" y1="9" x2="23" y2="15" />
                          </svg>
                        ) : (
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="white" />
                            <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07" />
                          </svg>
                        )}
                      </button>

                      <span className="font-mono text-white/90 text-[12px]">
                        {formatTime(currentTime)} / {formatTime(videoDuration)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1.5 text-[11.5px] text-white/80">
                        {[0.5, 1, 1.5, 2].map((rate) => (
                          <button
                            key={rate}
                            type="button"
                            onClick={() => changeRate(rate)}
                            className={`px-2 py-0.5 rounded transition-colors cursor-pointer ${playbackRate === rate
                                ? "text-white font-semibold bg-[#276749]"
                                : "hover:text-white hover:bg-white/20"
                              }`}
                          >
                            {rate}×
                          </button>
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={toggleFullscreen}
                        className="w-8 h-8 rounded-md bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors cursor-pointer text-white"
                        aria-label="Toàn màn hình"
                        title="Toàn màn hình"
                      >
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Thanh phụ trợ video: Mở tab mới, tải về máy, chuyển controls */}
            {videoUrl && (
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-[12.5px] bg-white rounded-[14px] border border-[#e5eee9]">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-2 h-2 rounded-full bg-[#176b4b] flex-shrink-0" />
                  <span className="font-semibold text-[#172b25] flex-shrink-0">
                    Video bài thuyết trình
                  </span>
                  <span className="text-[#75817b] text-[12px] hidden sm:inline">
                    · Phiên #{report.sessionId}
                  </span>
                </div>
                <div className="flex items-center gap-3 flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => setUseNativeControls(!useNativeControls)}
                    className="text-[#176b4b] font-medium hover:underline cursor-pointer"
                  >
                    {useNativeControls ? "Ẩn điều khiển gốc" : "Dùng điều khiển gốc"}
                  </button>
                  <span className="text-[#dce6e0]">|</span>
                  <a
                    href={videoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#176b4b] font-medium hover:underline"
                  >
                    Mở tab mới
                  </a>
                  <span className="text-[#dce6e0]">|</span>
                  <a
                    href={videoUrl}
                    download
                    className="text-[#176b4b] font-medium hover:underline"
                  >
                    Tải về
                  </a>
                </div>
              </div>
            )}

            {/* Event Timeline & Warnings */}
            <div className="bg-white border border-[#e5eee9] rounded-[19px] p-5 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[13px] font-bold text-[#172b25]">
                  Dòng thời gian sự kiện
                </p>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {(
                    [
                      { key: "ALL", label: "Tất cả", dot: null },
                      { key: "Cần lưu ý", label: "Cần lưu ý", dot: "#C24141" },
                      { key: "Từ đệm", label: "Từ đệm", dot: "#B7791F" },
                      { key: "Nhịp điệu", label: "Nhịp điệu", dot: "#3B82F6" },
                    ] as const
                  ).map(({ key, label, dot }) => {
                    const count =
                      key === "ALL"
                        ? report.timelineMarkers.length
                        : report.timelineMarkers.filter((m) => m.severity === key).length;
                    const active = markerFilter === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setMarkerFilter(key)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-semibold border transition-all cursor-pointer ${
                          active
                            ? "bg-[#176b4b] text-white border-[#176b4b]"
                            : "bg-[#f5faf7] text-[#54645c] border-[#dcefe4] hover:border-[#176b4b]/40"
                        }`}
                      >
                        {dot && <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: dot }} />}
                        <span>{label}</span>
                        <span className={active ? "text-white/75" : "text-[#75817b]"}>({count})</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Timeline Track with Markers */}
              <div className="relative h-7 flex items-center">
                <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-1.5 bg-[#DCE5DF] rounded-full" />
                <div
                  className="absolute left-0 top-1/2 -translate-y-1/2 h-1.5 bg-[#276749] rounded-full transition-all duration-100"
                  style={{ width: `${playhead}%` }}
                />
                <div
                  className="absolute top-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-[#276749] border-2 border-white shadow z-20 transition-all duration-100"
                  style={{ left: `calc(${playhead}% - 7px)` }}
                />

                {report.timelineMarkers.map((m, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleMarkerClick(m)}
                    className="absolute top-1/2 -translate-y-1/2 z-10 cursor-pointer focus:outline-none group/marker"
                    style={{ left: `calc(${m.pct}% - 7px)` }}
                    onMouseEnter={() => setHoverMarker(i)}
                    onMouseLeave={() => setHoverMarker(null)}
                    aria-label={`Chuyển đến mốc: ${m.label}`}
                  >
                    <div
                      className="w-3.5 h-3.5 rounded-full border-2 border-white shadow transition-transform hover:scale-125"
                      style={{ background: m.color }}
                    />
                    {hoverMarker === i && (
                      <div
                        className={`absolute bottom-6 bg-[#24312B] text-white text-[11px] font-medium px-2.5 py-1 rounded-md whitespace-nowrap z-30 pointer-events-none shadow-lg max-w-[320px] truncate ${
                          m.pct < 22
                            ? "left-0"
                            : m.pct > 78
                              ? "right-0"
                              : "left-1/2 -translate-x-1/2"
                        }`}
                      >
                        {m.symbol} {m.severity}: {m.label} ({formatTime(m.timestamp ?? (m.pct / 100) * videoDuration)})
                      </div>
                    )}
                  </button>
                ))}
              </div>

              {/* Marker Legend Detailed List */}
              <div
                className="flex flex-col gap-1 pt-2.5 border-t border-[#e5eee9] max-h-[220px] overflow-y-auto overscroll-contain pr-1 custom-scroll"
                style={{
                  overscrollBehavior: "contain",
                }}
              >
                {(() => {
                  const visibleMarkers =
                    markerFilter === "ALL"
                      ? report.timelineMarkers
                      : report.timelineMarkers.filter((m) => m.severity === markerFilter);
                  if (visibleMarkers.length === 0) {
                    return (
                      <p className="text-center py-3 text-[12.5px] text-[#75817b] italic">
                        Không có sự kiện nào trong mục này.
                      </p>
                    );
                  }
                  return visibleMarkers.map((m, i) => (
                    <div
                      key={i}
                      onClick={() => handleMarkerClick(m)}
                      className="flex items-center justify-between gap-3 text-[13px] px-3 py-2 rounded-xl hover:bg-[#f4faf6] cursor-pointer transition-colors group/item"
                      title="Nhấn để tua video đến thời điểm này"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-2 h-2 rounded-full flex-shrink-0 ${
                            m.severity === "Cần lưu ý"
                              ? "bg-[#C24141]"
                              : m.severity === "Từ đệm"
                                ? "bg-[#B7791F]"
                                : "bg-[#3B82F6]"
                          }`}
                        />
                        <span
                          className={`font-semibold flex-shrink-0 ${
                            m.severity === "Cần lưu ý"
                              ? "text-[#C24141]"
                              : m.severity === "Từ đệm"
                                ? "text-[#B7791F]"
                                : "text-[#3B82F6]"
                          }`}
                        >
                          {m.severity}:
                        </span>
                        <span className="text-[#172b25] truncate">{m.label}</span>
                      </div>
                      <span className="text-[11.5px] font-mono text-[#68766f] group-hover/item:text-[#176b4b] font-medium bg-[#edf7f1] px-2.5 py-0.5 rounded-lg flex-shrink-0 tabular-nums">
                        {formatTime(m.timestamp ?? (m.pct / 100) * videoDuration)}
                      </span>
                    </div>
                  ));
                })()}
              </div>
            </div>

            {/* Speech Transcript */}
            <div className="bg-white border border-[#e5eee9] rounded-[19px] p-5 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <p className="text-[13px] font-bold text-[#172b25] uppercase tracking-wider">
                    Bản ghi lời nói (Transcript)
                  </p>
                  {report.transcriptSource && (
                    <Badge variant="neutral">
                      {report.transcriptSource.startsWith("phowhisper_lora")
                        ? "PhoWhisper LoRA ASR"
                        : report.transcriptSource.startsWith("phowhisper_fad")
                        ? "PhoWhisper-FAD ASR"
                        : report.transcriptSource.startsWith("phowhisper")
                        ? "PhoWhisper ASR"
                        : report.transcriptSource === "gemini_audio_asr"
                        ? "Gemini Audio ASR"
                        : report.transcriptSource === "whisper_small_vi_asr"
                        ? "Whisper Small ASR"
                        : "Tóm tắt âm học"}
                    </Badge>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {report.transcriptSegments && report.transcriptSegments.length > 0 && (
                    <div className="inline-flex rounded-lg border border-[#dce6e0] p-0.5 bg-[#f5faf7]">
                      <button
                        type="button"
                        onClick={() => setTranscriptView("full")}
                        className={`px-2 py-0.5 rounded-md text-[11.5px] font-medium transition-colors cursor-pointer ${
                          transcriptView === "full"
                            ? "bg-[#176b4b] text-white"
                            : "text-[#68766f] hover:text-[#172b25]"
                        }`}
                      >
                        Toàn văn
                      </button>
                      <button
                        type="button"
                        onClick={() => setTranscriptView("segments")}
                        className={`px-2 py-0.5 rounded-md text-[11.5px] font-medium transition-colors cursor-pointer ${
                          transcriptView === "segments"
                            ? "bg-[#176b4b] text-white"
                            : "text-[#68766f] hover:text-[#172b25]"
                        }`}
                      >
                        Theo mốc giây
                      </button>
                    </div>
                  )}
                  <Badge variant={report.rawMetrics.fillerWords > 6 ? "warning" : "success"}>
                    Phát hiện {report.rawMetrics.fillerWords} từ đệm
                  </Badge>
                  <button
                    type="button"
                    onClick={handleCopyTranscript}
                    className="text-[12px] font-medium px-2.5 py-1 rounded-lg border border-[#dce6e0] text-[#68766f] hover:text-[#172b25] hover:bg-[#f4faf6] transition-colors cursor-pointer"
                  >
                    {copiedTranscript ? "Đã sao chép" : "Sao chép"}
                  </button>
                </div>
              </div>

              {transcriptView === "segments" && report.transcriptSegments && report.transcriptSegments.length > 0 ? (
                <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                  {report.transcriptSegments.map((seg, idx) => {
                    const isActive =
                      currentTime >= seg.start_sec && currentTime <= seg.end_sec + 0.5;
                    return (
                      <button
                        key={`${seg.start_sec}-${idx}`}
                        type="button"
                        onClick={() => handleSeekToTime(seg.start_sec)}
                        className={`w-full text-left flex items-start gap-3 px-3 py-2 rounded-xl border transition-all cursor-pointer ${
                          isActive
                            ? "bg-[#edf7f1] border-[#176b4b]/35 text-[#172b25]"
                            : "bg-[#f6faf8] border-transparent hover:bg-[#edf7f1]/70 hover:border-[#dcefe4]"
                        }`}
                      >
                        <span className="font-mono text-[11.5px] font-semibold text-[#176b4b] bg-white border border-[#dce6e0] rounded-md px-1.5 py-0.5 flex-shrink-0 mt-0.5">
                          {formatTime(seg.start_sec)}
                        </span>
                        <span className="text-[13.5px] leading-relaxed text-[#172b25]">
                          {renderHighlightedTranscript(seg.text)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="max-h-64 overflow-y-auto rounded-xl bg-[#f6faf8] border border-[#e5eee9] p-3.5 text-[13.5px] text-[#172b25] leading-relaxed whitespace-pre-line">
                    {renderHighlightedTranscript(report.transcript)}
                  </div>
                  {report.transcriptSource === "acoustic_syllable_envelope" && (
                    <p className="text-[12px] text-[#75817b]">
                      Phiên này chưa có bản bóc băng lời nói từ PhoWhisper ASR (chỉ hiển thị tóm tắt âm học). Hãy chạy lại phân tích sau khi bật PhoWhisper ASR để xem nguyên văn bài nói.
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* ── RIGHT: Prioritized Evaluation & Analysis (40%) ─── */}
          {(() => {
            const overallTheme = getScoreTheme(report.overallScore);
            const radarSummary = [
              { label: "WPM", score: Math.round(report.radarMetrics.wpmPercent * 100) },
              { label: "Ánh mắt", score: Math.round(report.radarMetrics.eyeContactPercent * 100) },
              { label: "Biểu cảm", score: Math.round(report.radarMetrics.emotionPercent * 100) },
              { label: "Tư thế", score: Math.round(report.radarMetrics.bodyLanguagePercent * 100) },
              { label: "Giọng nói", score: Math.round(report.radarMetrics.volumePercent * 100) },
            ];
            return (
              <div className="flex-1 lg:flex-[4] min-w-0 flex flex-col gap-4 overflow-y-auto p-5">
                {/* Tổng quan điểm số */}
                <div
                  className="bg-white border border-[#e5eee9] rounded-[19px] p-5 space-y-4 surface-card animate-enter"
                  style={{ animationDelay: "40ms" }}
                >
                  <div className="flex items-center justify-between">
                    <p className="text-[13.5px] font-bold text-[#172b25]">
                      Tổng quan điểm số
                    </p>
                    <Badge variant={overallTheme.badgeVariant} withDot>
                      {overallTheme.label}
                    </Badge>
                  </div>

                  <div className="flex items-center gap-5">
                    <ScoreRing score={report.overallScore} />

                    <div className="flex-1 space-y-2.5">
                      <MetricBar label="Giao tiếp mắt" value={report.metricBars.eyeContact} delayMs={80} />
                      <MetricBar
                        label="Biểu cảm & Nụ cười"
                        value={
                          report.metricBars.facialExpression ??
                          Math.round(report.radarMetrics.emotionPercent * 100)
                        }
                        delayMs={140}
                      />
                      <MetricBar label="Tư thế đầu & Phong thái" value={report.metricBars.confidence} delayMs={200} />
                      <MetricBar label="Tốc độ nói" value={report.metricBars.wpmSpeed} delayMs={260} />
                      <MetricBar label="Hạn chế từ đệm" value={report.metricBars.fillerWordControl} delayMs={320} />
                    </div>
                  </div>

                  {report.rawMetrics.faceCoveragePct !== null &&
                    report.rawMetrics.faceCoveragePct !== undefined && (
                      <div
                        className={`rounded-xl px-3 py-2 text-[12px] border ${
                          report.rawMetrics.faceCoveragePct < 50
                            ? "bg-[#FDF2F2] border-[#F5C6C6] text-[#9B2C2C]"
                            : "bg-[#f5faf7] border-[#dcefe4] text-[#495a53]"
                        }`}
                      >
                        {report.rawMetrics.faceCoveragePct < 50 ? (
                          <span>
                            ⚠️ Độ phủ nhận diện khuôn mặt thấp ({report.rawMetrics.faceCoveragePct}%) — cần đặt camera ngang tầm mắt và đủ sáng hơn.
                          </span>
                        ) : (
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span>
                              Nhận diện mặt: <strong className="text-[#172b25]">{report.rawMetrics.faceCoveragePct}%</strong>
                            </span>
                            {report.rawMetrics.eyeContactPct !== null &&
                              report.rawMetrics.eyeContactPct !== undefined && (
                                <span>
                                  Nhìn camera: <strong className="text-[#172b25]">{report.rawMetrics.eyeContactPct}%</strong>
                                </span>
                              )}
                            {report.rawMetrics.smilePct !== null &&
                              report.rawMetrics.smilePct !== undefined && (
                                <span>
                                  Biểu cảm cười: <strong className="text-[#172b25]">{report.rawMetrics.smilePct}%</strong>
                                </span>
                              )}
                          </div>
                        )}
                      </div>
                    )}

                  {/* Grade Banner matched to score threshold */}
                  <div
                    className="flex items-center gap-3 rounded-xl px-3.5 py-3 text-[13px] border transition-colors"
                    style={{
                      backgroundColor: overallTheme.softBg,
                      borderColor: overallTheme.borderHex,
                    }}
                  >
                    <div
                      className={`px-3 py-1.5 rounded-lg font-extrabold text-[13px] leading-none flex items-center justify-center flex-shrink-0 whitespace-nowrap text-white ${
                        report.overallScore >= 85 ? "btn-shine" : ""
                      }`}
                      style={{ backgroundColor: overallTheme.hex }}
                    >
                      {report.grade && report.grade.length <= 3
                        ? report.grade
                        : report.overallScore >= 90
                        ? "A+"
                        : report.overallScore >= 80
                        ? "A"
                        : report.overallScore >= 70
                        ? "B+"
                        : report.overallScore >= 55
                        ? "B"
                        : "C"}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-bold leading-snug" style={{ color: overallTheme.textHex }}>
                        {report.gradeDescription}
                      </p>
                    </div>
                    {report.trendScore !== null && report.trendScore !== 0 && (
                      <div
                        className={`ml-auto font-bold text-right whitespace-nowrap flex-shrink-0 ${
                          report.trendScore > 0 ? "text-[#176b4b]" : "text-[#DC2626]"
                        }`}
                      >
                        {report.trendScore > 0 ? "+" : ""}
                        {report.trendScore} điểm
                      </div>
                    )}
                  </div>

                  {/* Target WPM Comparison */}
                  {currentUser?.targetWpm && (
                    <div className="flex items-center justify-between text-[12.5px] px-3 py-2 rounded-xl bg-[#f5faf7] border border-[#dcefe4]">
                      <span className="text-[#68766f]">
                        Tốc độ: <strong className="text-[#172b25]">{report.rawMetrics.wpm} WPM</strong> / mục tiêu {currentUser.targetWpm}
                      </span>
                      <span
                        className={`font-semibold ${
                          Math.abs(report.rawMetrics.wpm - currentUser.targetWpm) <= 15
                            ? "text-[#176b4b]"
                            : "text-[#D97706]"
                        }`}
                      >
                        {Math.abs(report.rawMetrics.wpm - currentUser.targetWpm) <= 15
                          ? "Đạt mục tiêu"
                          : `${report.rawMetrics.wpm > currentUser.targetWpm ? "+" : ""}${
                              report.rawMetrics.wpm - currentUser.targetWpm
                            } WPM`}
                      </span>
                    </div>
                  )}
                </div>

                {/* Điểm mạnh */}
                <div
                  className="bg-white border border-[#e5eee9] rounded-[19px] p-5 space-y-2.5 surface-card animate-enter"
                  style={{ animationDelay: "110ms" }}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[13.5px] font-bold text-[#172b25]">
                      Điểm mạnh
                    </span>
                    <Badge variant="success">Tốt</Badge>
                  </div>

                  {report.strengths.items && report.strengths.items.length > 0 ? (
                    <ul className="space-y-1.5 text-[13px] text-[#495a53] leading-relaxed">
                      {report.strengths.items.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#176b4b] mt-2 flex-shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-[13px] text-[#68766f] leading-relaxed">
                      {report.strengths.description}
                    </p>
                  )}
                </div>

                {/* Cần cải thiện */}
                <div
                  className="bg-white border border-[#e5eee9] rounded-[19px] p-5 space-y-2.5 surface-card animate-enter"
                  style={{ animationDelay: "180ms" }}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[13.5px] font-bold text-[#172b25]">
                      Cần cải thiện
                    </span>
                    <Badge variant={report.overallScore < 50 ? "danger" : "warning"}>
                      Ưu tiên
                    </Badge>
                  </div>

                  {report.improvements.items && report.improvements.items.length > 0 ? (
                    <ul className="space-y-1.5 text-[13px] text-[#495a53] leading-relaxed">
                      {report.improvements.items.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span
                            className="w-1.5 h-1.5 rounded-full mt-2 flex-shrink-0"
                            style={{
                              backgroundColor: report.overallScore < 50 ? "#DC2626" : "#D97706",
                            }}
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-[13px] text-[#68766f] leading-relaxed">
                      {report.improvements.description}
                    </p>
                  )}
                </div>

                {/* Biểu đồ năng lực */}
                <div
                  className="bg-white border border-[#e5eee9] rounded-[19px] p-5 space-y-3 surface-card animate-enter"
                  style={{ animationDelay: "250ms" }}
                >
                  <p className="text-[13.5px] font-bold text-[#172b25]">
                    Biểu đồ năng lực
                  </p>
                  <div className="flex flex-col items-center gap-3">
                    <RadarChart
                      metrics={report.radarMetrics}
                      overallScore={report.overallScore}
                      activeAxis={activeRadarAxis}
                      onHoverAxis={setActiveRadarAxis}
                    />
                    <div className="grid grid-cols-5 gap-1.5 w-full pt-2.5 border-t border-[#e5eee9] text-center">
                      {radarSummary.map(({ label, score }, idx) => {
                        const axisTheme = getScoreTheme(score);
                        const isActive = activeRadarAxis === idx;
                        return (
                          <div
                            key={label}
                            onMouseEnter={() => setActiveRadarAxis(idx)}
                            onMouseLeave={() => setActiveRadarAxis(null)}
                            className="rounded-xl py-1.5 px-1 cursor-pointer transition-all"
                            style={{
                              backgroundColor: isActive ? axisTheme.softBg : "transparent",
                            }}
                          >
                            <span
                              className="text-[13.5px] font-bold block tabular-nums"
                              style={{ color: axisTheme.textHex }}
                            >
                              {score}đ
                            </span>
                            <span className="text-[11px] text-[#68766f] font-medium">
                              {label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Gợi ý luyện tập */}
                <div
                  className="bg-white border border-[#e5eee9] rounded-[19px] p-5 space-y-2.5 surface-card animate-enter"
                  style={{ animationDelay: "320ms" }}
                >
                  <span className="text-[13.5px] font-bold text-[#172b25] block">
                    Gợi ý luyện tập
                  </span>

                  {report.recommendation.items && report.recommendation.items.length > 0 ? (
                    <ul className="space-y-1.5 text-[13px] text-[#495a53] leading-relaxed">
                      {report.recommendation.items.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#176b4b] mt-2 flex-shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-[13px] text-[#68766f] leading-relaxed">
                      {report.recommendation.description}
                    </p>
                  )}
                </div>
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
}
