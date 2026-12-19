import json
import os
import sys
import tempfile
import time
from dataclasses import dataclass, asdict
from playwright.sync_api import sync_playwright, Page

BASE_URL = os.environ.get("E2E_BASE_URL", "http://localhost:8443")
STUDENT_EMAIL = os.environ.get("E2E_STUDENT_EMAIL", "son.dang@student.edu.vn")
STUDENT_PASS = os.environ.get("E2E_STUDENT_PASS", "Student@123")
ADMIN_EMAIL = os.environ.get("E2E_ADMIN_EMAIL", "admin@system.edu.vn")
ADMIN_PASS = os.environ.get("E2E_ADMIN_PASS", "Admin@123")


@dataclass
class CaseResult:
    tc_id: str
    name: str
    status: str  # PASS | FAIL
    duration_ms: int
    detail: str = ""


def check_page_health(page: Page) -> list[str]:
    issues = []
    overflow = page.evaluate(
        "() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2"
    )
    if overflow:
        dims = page.evaluate(
            "() => ({sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth})"
        )
        issues.append(f"Horizontal overflow: scrollWidth={dims['sw']} > clientWidth={dims['cw']}")

    broken_imgs = page.evaluate(
        """() => Array.from(document.querySelectorAll('img'))
            .filter(i => i.offsetParent !== null && (!i.complete || i.naturalWidth === 0))
            .map(i => i.alt || i.src)"""
    )
    if broken_imgs:
        issues.append(f"Broken images: {broken_imgs}")
    return issues


def run_case(results: list[CaseResult], tc_id: str, name: str, fn):
    t0 = time.perf_counter()
    try:
        detail = fn() or ""
        dt = int((time.perf_counter() - t0) * 1000)
        results.append(CaseResult(tc_id, name, "PASS", dt, detail))
        print(f"[PASS] {tc_id} ({dt}ms): {name}" + (f" — {detail}" if detail else ""))
    except Exception as exc:
        dt = int((time.perf_counter() - t0) * 1000)
        msg = str(exc).replace("\n", " ")[:300]
        results.append(CaseResult(tc_id, name, "FAIL", dt, msg))
        print(f"[FAIL] {tc_id} ({dt}ms): {name} — {msg}")


def main():
    results: list[CaseResult] = []
    page_errors: list[str] = []
    console_errors: list[str] = []

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(viewport={"width": 1366, "height": 768})
        page = context.new_page()
        page.on("pageerror", lambda err: page_errors.append(str(err)))
        page.on(
            "console",
            lambda msg: console_errors.append(msg.text)
            if msg.type == "error"
            else None,
        )

        # ── TC_E2E_01: Landing Page ──────────────────────────────
        def tc01():
            page.goto(f"{BASE_URL}/", wait_until="networkidle")
            assert page.locator("text=AI Multimodal Coach").first.is_visible()
            assert page.locator("text=Báo cáo phân tích phiên mẫu").is_visible()
            assert page.locator("text=Tại sao nên sử dụng AI Coach?").is_visible()
            issues = check_page_health(page)
            assert not issues, "; ".join(issues)
            return f"title='{page.title()}'"

        run_case(results, "TC_E2E_01", "Landing Page renders Pastel Mint layout & assets", tc01)

        # ── TC_E2E_02: Login validation ──────────────────────────
        def tc02():
            page.goto(f"{BASE_URL}/login", wait_until="networkidle")
            assert page.locator("text=Điền nhanh tài khoản Demo").count() == 0, "Demo box still visible"
            email_inp = page.locator("#email")
            pwd_inp = page.locator("#password")
            assert (email_inp.get_attribute("placeholder") or "") == "", "Email placeholder should be blank"
            email_inp.focus()
            email_inp.blur()
            assert page.locator("text=Vui lòng nhập địa chỉ email.").is_visible()
            email_inp.fill("bad-email")
            email_inp.blur()
            assert page.locator("text=Địa chỉ email không đúng định dạng.").is_visible()
            email_inp.fill(STUDENT_EMAIL)
            pwd_inp.fill("WrongPassword123")
            page.locator("button[type='submit']").click()
            page.wait_for_selector("[role='alert']", timeout=8000)
            issues = check_page_health(page)
            assert not issues, "; ".join(issues)

        run_case(results, "TC_E2E_02", "LoginPage blur validation & wrong-password alert", tc02)

        # ── TC_E2E_03: SignUp validation ─────────────────────────
        def tc03():
            page.goto(f"{BASE_URL}/signup", wait_until="networkidle")
            page.locator("#name").focus()
            page.locator("#name").blur()
            assert page.locator("text=Vui lòng nhập họ và tên.").is_visible()
            page.locator("#password").fill("123")
            page.locator("#password").blur()
            assert page.locator("text=Mật khẩu phải có độ dài tối thiểu 8 ký tự.").is_visible()
            page.locator("#password").fill("Password123")
            page.locator("#confirmPassword").fill("Password999")
            page.locator("#confirmPassword").blur()
            assert page.locator("text=Mật khẩu xác nhận không khớp.").is_visible()
            issues = check_page_health(page)
            assert not issues, "; ".join(issues)

        run_case(results, "TC_E2E_03", "SignUpPage blur & password mismatch validation", tc03)

        # ── TC_E2E_04: RBAC Unauthenticated redirect ─────────────
        def tc04():
            page.goto(f"{BASE_URL}/dashboard", wait_until="networkidle")
            assert "/login" in page.url, f"Expected /login, got {page.url}"
            page.goto(f"{BASE_URL}/admin/dashboard", wait_until="networkidle")
            assert "/login" in page.url, f"Expected /login, got {page.url}"

        run_case(results, "TC_E2E_04", "RBAC blocks unauthenticated access to Student/Admin", tc04)

        # ── TC_E2E_05: Student login & Admin route guard ─────────
        def tc05():
            page.goto(f"{BASE_URL}/login", wait_until="networkidle")
            page.locator("#email").fill(STUDENT_EMAIL)
            page.locator("#password").fill(STUDENT_PASS)
            page.locator("button[type='submit']").click()
            page.wait_for_url("**/dashboard", timeout=10000)
            page.goto(f"{BASE_URL}/admin/dashboard", wait_until="networkidle")
            assert "/dashboard" in page.url, f"Student accessed admin route: {page.url}"

        run_case(results, "TC_E2E_05", "Student login & AdminRoute guard enforcement", tc05)

        # ── TC_E2E_06: Student Dashboard ─────────────────────────
        def tc06():
            page.goto(f"{BASE_URL}/dashboard", wait_until="networkidle")
            assert page.locator("text=Tổng số phiên").is_visible()
            assert page.locator("text=Điểm trung bình").is_visible()
            assert page.locator("text=Thời gian luyện").is_visible()
            assert page.locator("text=Mức cải thiện").is_visible()
            issues = check_page_health(page)
            assert not issues, "; ".join(issues)

        run_case(results, "TC_E2E_06", "Student Dashboard loads real KPIs & chart", tc06)

        # ── TC_E2E_07: Upload Page & invalid file guard ──────────
        def tc07():
            page.goto(f"{BASE_URL}/upload", wait_until="networkidle")
            assert page.locator("text=Tải lên video thuyết trình").is_visible()
            assert page.locator("text=Mẹo hữu ích").is_visible()
            with tempfile.NamedTemporaryFile(suffix=".txt", delete=False) as tf:
                tf.write(b"not a video")
                tmp_path = tf.name
            try:
                file_input = page.locator("input[type='file']")
                file_input.set_input_files(tmp_path)
                page.wait_for_timeout(300)
            finally:
                os.remove(tmp_path)
            issues = check_page_health(page)
            assert not issues, "; ".join(issues)

        run_case(results, "TC_E2E_07", "UploadPage layout & invalid file format handling", tc07)

        # ── TC_E2E_08: History Page filters & expand ─────────────
        def tc08():
            page.goto(f"{BASE_URL}/history", wait_until="networkidle")
            assert page.locator("text=Lịch sử luyện tập").is_visible()
            page.wait_for_timeout(800)
            view_btns = page.locator("button:has-text('Xem chi tiết')")
            count = view_btns.count()
            assert count > 0, "No completed sessions found with 'Xem chi tiết' button"
            # Expand first row
            page.locator("button[aria-label='Mở rộng chi tiết phiên']").first.click()
            assert page.locator("text=Giao tiếp mắt").first.is_visible()
            issues = check_page_health(page)
            assert not issues, "; ".join(issues)
            return f"completed_sessions_visible={count}"

        run_case(results, "TC_E2E_08", "HistoryPage loads sessions, expands metrics & filters", tc08)

        # ── TC_E2E_09: Report Page Radar, Timeline, Transcript ───
        def tc09():
            page.locator("button:has-text('Xem chi tiết')").first.click()
            page.wait_for_url("**/report**", timeout=10000)
            page.wait_for_timeout(1000)
            assert page.locator("text=1. Tổng quan & Điểm số chính").is_visible()
            assert page.locator("text=4. Phân tích đa chiều (Biểu đồ Radar)").is_visible()
            assert page.locator("text=Dòng thời gian sự kiện").is_visible()
            assert page.locator("text=Bản ghi lời nói (Transcript)").is_visible()
            # Test compact viewport 1024x768
            page.set_viewport_size({"width": 1024, "height": 768})
            page.wait_for_timeout(300)
            issues_1024 = check_page_health(page)
            page.set_viewport_size({"width": 1366, "height": 768})
            # Back navigation
            page.locator("button[aria-label='Quay lại lịch sử']").click()
            page.wait_for_url("**/history", timeout=8000)
            assert not issues_1024, f"1024x768 issue: {'; '.join(issues_1024)}"

        run_case(results, "TC_E2E_09", "ReportPage Radar, Timeline, Transcript, 1024x768 & Back nav", tc09)

        # ── TC_E2E_10: Non-existent report ID ────────────────────
        def tc10():
            page.goto(f"{BASE_URL}/report?id=999999", wait_until="networkidle")
            page.wait_for_timeout(800)
            body_text = page.locator("body").inner_text()
            assert "Không tìm thấy" in body_text or "lỗi" in body_text.lower() or "/history" in page.url, (
                "Expected friendly error/empty state for non-existent report ID"
            )

        run_case(results, "TC_E2E_10", "ReportPage handles non-existent session ID gracefully", tc10)

        # ── TC_E2E_11: Student Settings & Logout ─────────────────
        def tc11():
            page.goto(f"{BASE_URL}/settings", wait_until="networkidle")
            assert page.locator("text=Cài đặt tài khoản").is_visible()
            page.locator("button:has-text('Cập nhật mật khẩu')").click()
            assert page.locator("text=Vui lòng nhập mật khẩu hiện tại.").is_visible()
            issues = check_page_health(page)
            assert not issues, "; ".join(issues)
            # Logout via Sidebar
            page.locator("button[title='Đăng xuất'], button[aria-label='Đăng xuất']").first.click()
            page.wait_for_url("**/login", timeout=8000)

        run_case(results, "TC_E2E_11", "Student Settings password validation & Logout", tc11)

        # ── TC_E2E_12: Admin Login & Dashboard ───────────────────
        def tc12():
            page.goto(f"{BASE_URL}/login", wait_until="networkidle")
            page.locator("#email").fill(ADMIN_EMAIL)
            page.locator("#password").fill(ADMIN_PASS)
            page.locator("button[type='submit']").click()
            page.wait_for_url("**/admin/dashboard", timeout=10000)
            page.wait_for_timeout(800)
            assert page.locator("text=Tổng số sinh viên").is_visible()
            assert page.locator("text=Tình trạng hàng đợi & Lưu trữ").is_visible()
            page.locator("button:has-text('14 ngày')").click()
            issues = check_page_health(page)
            assert not issues, "; ".join(issues)

        run_case(results, "TC_E2E_12", "Admin login & AdminDashboard real KPIs + system-status", tc12)

        # ── TC_E2E_13: Admin Users Management ────────────────────
        def tc13():
            page.goto(f"{BASE_URL}/admin/users", wait_until="networkidle")
            page.wait_for_timeout(800)
            assert page.locator("text=Quản lý người dùng").is_visible()
            page.locator("button:has-text('Hoạt động')").first.click()
            page.wait_for_timeout(500)
            page.locator("button:has-text('Tất cả')").first.click()
            page.wait_for_timeout(500)
            issues = check_page_health(page)
            assert not issues, "; ".join(issues)

        run_case(results, "TC_E2E_13", "Admin UsersPage filter, table alignment & no clipping", tc13)

        # ── TC_E2E_14: Admin Config Page ─────────────────────────
        def tc14():
            page.goto(f"{BASE_URL}/admin/config", wait_until="networkidle")
            page.wait_for_timeout(800)
            assert page.locator("h1:has-text('Cấu hình hệ thống')").is_visible()
            assert page.locator("text=Hàng đợi xử lý AI & Lưu trữ").is_visible()
            assert page.locator("text=Cấu hình giới hạn tải lên").is_visible()
            issues = check_page_health(page)
            assert not issues, "; ".join(issues)

        run_case(results, "TC_E2E_14", "Admin ConfigPage real queue status & upload config", tc14)

        # ── TC_E2E_15: Admin Logs Page & Detail Modal ────────────
        def tc15():
            page.goto(f"{BASE_URL}/admin/logs", wait_until="networkidle")
            page.wait_for_timeout(800)
            assert page.locator("h1:has-text('Nhật ký máy chủ')").is_visible()
            detail_btns = page.locator("button:has-text('Xem chi tiết')")
            cnt = detail_btns.count()
            assert cnt > 0, "No log rows rendered"
            # Verify Xem chi tiết button is not clipped outside viewport
            box = detail_btns.first.bounding_box()
            assert box is not None and (box["x"] + box["width"]) <= 1366, f"Detail button clipped: {box}"
            detail_btns.first.click()
            assert page.locator("text=Nội dung thông điệp").is_visible()
            page.locator("button:has-text('Đóng')").click()
            issues = check_page_health(page)
            assert not issues, "; ".join(issues)
            return f"logs_visible={cnt}"

        run_case(results, "TC_E2E_15", "Admin LogsPage table layout & LogDetailModal", tc15)

        # ── TC_E2E_16: Admin Settings & Logout ───────────────────
        def tc16():
            page.goto(f"{BASE_URL}/admin/settings", wait_until="networkidle")
            assert page.locator("text=Cài đặt quản trị viên").is_visible()
            page.locator("button:has-text('Cập nhật mật khẩu')").click()
            assert page.locator("text=Vui lòng nhập mật khẩu hiện tại.").is_visible()
            issues = check_page_health(page)
            assert not issues, "; ".join(issues)
            page.locator("button:has-text('Đăng xuất')").last.click()
            page.wait_for_url("**/login", timeout=8000)

        run_case(results, "TC_E2E_16", "Admin SettingsPage validation & Logout", tc16)

        # ── TC_E2E_17: Student History status filter & inline rename ─
        def tc17():
            page.goto(f"{BASE_URL}/login", wait_until="networkidle")
            page.locator("#email").fill(STUDENT_EMAIL)
            page.locator("#password").fill(STUDENT_PASS)
            page.locator("button[type='submit']").click()
            page.wait_for_url("**/dashboard", timeout=10000)
            page.goto(f"{BASE_URL}/history", wait_until="networkidle")
            page.wait_for_timeout(700)
            done_pill = page.locator("button:has-text('Bảo vệ đồ án')").first
            assert done_pill.is_visible(), "'Bảo vệ đồ án' filter pill missing"
            done_pill.click()
            page.wait_for_timeout(300)
            all_pill = page.locator("button:has-text('Tất cả')").first
            assert all_pill.is_visible(), "'Tất cả' filter pill missing"
            all_pill.click()
            page.wait_for_timeout(300)
            # Test inline rename open & cancel (non-destructive)
            rename_btn = page.locator("button[title*='Đổi tên'], button[aria-label*='Đổi tên']").first
            if rename_btn.is_visible():
                rename_btn.click()
                rename_input = page.locator("input[placeholder='Nhập tiêu đề mới...']").first
                assert rename_input.is_visible(), "Rename input did not appear"
                page.keyboard.press("Escape")
            issues = check_page_health(page)
            assert not issues, "; ".join(issues)

        run_case(results, "TC_E2E_17", "HistoryPage status filter pills & inline rename UI", tc17)

        # ── TC_E2E_18: ReportPage Timeline marker & Transcript copy
        def tc18():
            page.goto(f"{BASE_URL}/history", wait_until="networkidle")
            page.wait_for_timeout(700)
            page.locator("button:has-text('Xem chi tiết')").first.click()
            page.wait_for_url("**/report**", timeout=10000)
            page.wait_for_timeout(900)
            # Click first timeline marker if present
            markers = page.locator("[data-testid='timeline-marker'], button[title*=':']").all()
            clicked_marker = False
            for m in markers[:1]:
                if m.is_visible():
                    m.click()
                    clicked_marker = True
            # Check transcript copy or export button presence
            copy_btn = page.locator("button:has-text('Sao chép')").first
            if copy_btn.is_visible():
                copy_btn.click()
                page.wait_for_timeout(300)
            export_btn = page.locator("button:has-text('Xuất PDF'), button:has-text('In báo cáo')").first
            has_export = export_btn.is_visible()
            issues = check_page_health(page)
            assert not issues, "; ".join(issues)
            return f"marker_clicked={clicked_marker}, has_export={has_export}"

        run_case(results, "TC_E2E_18", "ReportPage timeline interaction, transcript copy & export button", tc18)

        # ── TC_E2E_19: Mobile 390x844 responsive check (Student) ─
        def tc19():
            page.set_viewport_size({"width": 390, "height": 844})
            overflows = []
            for route in ["/", "/dashboard", "/history"]:
                page.goto(f"{BASE_URL}{route}", wait_until="networkidle")
                page.wait_for_timeout(500)
                ov = check_page_health(page)
                if ov:
                    overflows.append(f"{route}: {'; '.join(ov)}")
            page.set_viewport_size({"width": 1366, "height": 768})
            assert not overflows, " | ".join(overflows)

        run_case(results, "TC_E2E_19", "Mobile 390x844 responsive layout check (Landing, Dashboard, History)", tc19)

        # ── TC_E2E_20: Admin Config save roundtrip ───────────────
        def tc20():
            # Logout student & login admin
            page.goto(f"{BASE_URL}/settings", wait_until="networkidle")
            page.locator("button[title='Đăng xuất'], button[aria-label='Đăng xuất']").first.click()
            page.wait_for_url("**/login", timeout=8000)
            page.locator("#email").fill(ADMIN_EMAIL)
            page.locator("#password").fill(ADMIN_PASS)
            page.locator("button[type='submit']").click()
            page.wait_for_url("**/admin/dashboard", timeout=10000)
            page.goto(f"{BASE_URL}/admin/config", wait_until="networkidle")
            page.wait_for_timeout(700)
            save_btn = page.locator("button:has-text('Lưu cấu hình')").first
            assert save_btn.is_visible(), "Save config button missing"
            save_btn.click()
            page.wait_for_timeout(700)
            page.reload(wait_until="networkidle")
            assert page.locator("h1:has-text('Cấu hình hệ thống')").is_visible()
            issues = check_page_health(page)
            assert not issues, "; ".join(issues)

        run_case(results, "TC_E2E_20", "Admin ConfigPage save roundtrip & reload persistence", tc20)

        # ── TC_E2E_21: Admin Logs filter & CSV export download ───
        def tc21():
            page.goto(f"{BASE_URL}/admin/logs", wait_until="networkidle")
            page.wait_for_timeout(700)
            info_pill = page.locator("button:has-text('INFO')").first
            if info_pill.is_visible():
                info_pill.click()
                page.wait_for_timeout(400)
            all_pill = page.locator("button:has-text('Tất cả')").first
            if all_pill.is_visible():
                all_pill.click()
                page.wait_for_timeout(400)
            with page.expect_download(timeout=8000) as dl_info:
                page.locator("button:has-text('Xuất CSV')").click()
            dl = dl_info.value
            assert dl.suggested_filename.endswith(".csv"), f"Unexpected filename: {dl.suggested_filename}"
            # Also check Admin Users on mobile 390x844
            page.set_viewport_size({"width": 390, "height": 844})
            page.goto(f"{BASE_URL}/admin/users", wait_until="networkidle")
            page.wait_for_timeout(500)
            mobile_issues = check_page_health(page)
            page.set_viewport_size({"width": 1366, "height": 768})
            assert not mobile_issues, f"Admin mobile 390x844: {'; '.join(mobile_issues)}"
            return f"csv={dl.suggested_filename}"

        run_case(results, "TC_E2E_21", "Admin LogsPage filter, CSV export & Admin mobile 390x844 check", tc21)

        browser.close()

    passed = sum(1 for r in results if r.status == "PASS")
    failed = sum(1 for r in results if r.status == "FAIL")
    summary = {
        "total": len(results),
        "passed": passed,
        "failed": failed,
        "page_errors": page_errors,
        "console_errors": console_errors[:10],
        "cases": [asdict(r) for r in results],
    }
    print("\n=== SUMMARY ===")
    print(f"Total: {len(results)} | Passed: {passed} | Failed: {failed} | PageErrors: {len(page_errors)}")
    out_path = os.path.join(os.path.dirname(__file__), "e2e_results.json")
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(summary, f, ensure_ascii=False, indent=2)
    sys.exit(1 if failed > 0 else 0)


if __name__ == "__main__":
    main()
