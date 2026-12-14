import re
import pytest
from playwright.sync_api import Page, expect
from pages.report_page import ReportPage

# Sử dụng Session 6 (phiên đã hoàn thành thật trên CSDL với đầy đủ video và 25 sự kiện AI)
VALID_SESSION_ID = "6"
INVALID_SESSION_ID = "999999"

@pytest.mark.web_report
def test_tc_web_009_report_page_success_render(student_page: Page, base_url: str):
    """TC_WEB_009: Tải trang Báo cáo chi tiết của bài tập COMPLETED hiển thị đầy đủ thông tin"""
    report_page = ReportPage(student_page, base_url)
    report_page.open(VALID_SESSION_ID)

    # 1. Bắt chặt: Header hiển thị đúng badge "Báo cáo hoàn chỉnh" và tiêu đề phiên không rỗng
    expect(report_page.badge_complete).to_be_visible(timeout=5000)
    expect(report_page.report_title).to_be_visible()
    title_text = report_page.report_title.inner_text().strip()
    assert len(title_text) > 0, "Report title cannot be empty"

    # 2. Bắt chặt: Trình phát video bắt buộc phải hiển thị (không chấp nhận lỗi đen màn hình)
    expect(report_page.video).to_be_visible(timeout=5000)

    # 3. Bắt chặt: Điểm số Overall Score phải là số nguyên hợp lệ trong thang 0-100
    score = report_page.get_overall_score()
    assert score.isdigit(), f"Overall score is not a valid number: '{score}'"
    score_int = int(score)
    assert 0 <= score_int <= 100, f"Overall score {score_int} is out of bounds [0, 100]"


@pytest.mark.web_report
def test_tc_web_010_handle_non_existent_session_id(student_page: Page, base_url: str):
    """TC_WEB_010: Xử lý ngoại lệ khi truy cập Session ID không tồn tại (Empty State)"""
    report_page = ReportPage(student_page, base_url)
    report_page.open(INVALID_SESSION_ID)

    # 1. Bắt chặt: Màn hình Empty State thân thiện phải hiển thị
    expect(report_page.empty_state_title).to_be_visible(timeout=5000)
    assert report_page.is_empty_state_visible() is True

    # 2. Bắt chặt: Thông báo lỗi phải chỉ rõ mã Session ID 999999 không tồn tại
    expect(student_page.locator(f"text={INVALID_SESSION_ID}")).to_be_visible()

    # 3. Bắt chặt: Không render trình phát video ở trạng thái báo lỗi
    expect(report_page.video).not_to_be_visible()

    # 4. Bắt chặt: Bấm nút quay lại an toàn chuyển đúng về danh sách lịch sử (/history)
    expect(report_page.empty_state_btn_back).to_be_visible()
    report_page.empty_state_btn_back.click()
    student_page.wait_for_timeout(800)
    assert student_page.url.endswith("/history") or "history" in student_page.url


@pytest.mark.web_report
def test_tc_web_011_radar_chart_multimodal_axes(student_page: Page, base_url: str):
    """TC_WEB_011: Kiểm tra vẽ Biểu đồ Radar SVG đủ 5 trục tiêu chí kỹ năng"""
    report_page = ReportPage(student_page, base_url)
    report_page.open(VALID_SESSION_ID)

    # 1. Cuộn mượt mà đến khu vực Biểu đồ Radar để người dùng và thầy quan sát
    radar_heading = student_page.locator("text=Phân tích đa chiều (Biểu đồ Radar)")
    expect(radar_heading).to_be_visible(timeout=5000)
    radar_heading.evaluate("el => el.scrollIntoView({ behavior: 'smooth', block: 'center' })")
    student_page.wait_for_timeout(1500)

    # 2. Bắt chặt: Biểu đồ Radar SVG tồn tại và có đường vẽ đa giác polygon thực tế (d > 20 ký tự)
    expect(report_page.radar_svg).to_be_visible(timeout=5000)
    data_polygon = report_page.radar_svg.locator("path[stroke='#276749']")
    expect(data_polygon).to_be_visible()
    path_d = data_polygon.get_attribute("d")
    assert path_d and len(path_d) > 20, f"Radar chart polygon data path is missing or invalid: {path_d}"

    # 3. Bắt chặt: Đủ 5 nhãn tiêu chuẩn kèm số liệu phần trăm: WPM, Mắt, Cảm xúc, Cơ thể, Âm lượng
    radar_container = student_page.locator("div.grid.grid-cols-5")
    for metric_name in ["WPM", "Mắt", "Cảm xúc", "Cơ thể", "Âm lượng"]:
        metric_box = radar_container.locator(f"div:has-text('{metric_name}')")
        expect(metric_box).to_be_visible()
        box_text = metric_box.inner_text()
        assert "%" in box_text or any(c.isdigit() for c in box_text), f"Metric {metric_name} missing percentage score: {box_text}"

    student_page.wait_for_timeout(1500)


@pytest.mark.web_report
def test_tc_web_012_speech_transcript_and_filler_words_badge(student_page: Page, base_url: str):
    """TC_WEB_012: Kiểm tra widget thống kê Âm thanh & Từ đệm trong bản ghi lời nói"""
    report_page = ReportPage(student_page, base_url)
    report_page.open(VALID_SESSION_ID)

    # 1. Cuộn mượt mà xuống khối Bản ghi lời nói (Transcript) ở cột bên trái
    transcript_heading = student_page.locator("text=Bản ghi lời nói (Transcript)")
    expect(transcript_heading).to_be_visible(timeout=5000)
    transcript_heading.evaluate("el => el.scrollIntoView({ behavior: 'smooth', block: 'center' })")
    student_page.wait_for_timeout(1500)

    # 2. Bắt chặt: Huy hiệu từ đệm phải hiển thị số lượng cụ thể (không chấp nhận rỗng)
    expect(report_page.filler_words_badge).to_be_visible()
    badge_text = report_page.filler_words_badge.inner_text()
    assert "từ đệm" in badge_text.lower(), f"Badge text missing 'từ đệm': {badge_text}"
    assert re.search(r'\d+', badge_text) is not None, f"Badge missing numerical count: {badge_text}"

    # 3. Bắt chặt: Nội dung bóc băng Transcript phải chứa văn bản thực tế dài > 30 ký tự
    transcript_p = student_page.locator("p.text-\\[13px\\]").first
    expect(transcript_p).to_be_visible()
    transcript_content = transcript_p.inner_text().strip()
    assert len(transcript_content) > 30, f"Transcript content too short: '{transcript_content}'"

    # 4. Bắt chặt theo SRS: Vị trí các từ đệm vi phạm ('ờ, à, thì, là') trong văn bản phải được bôi vàng (highlight)
    highlighted_fillers = report_page.highlighted_filler_words
    assert highlighted_fillers.count() > 0, "Khung Transcript chưa bôi vàng vị trí các từ đệm vi phạm do trường filler_words_timestamps từ API chưa khớp prop (Known Issue - Low)"
    student_page.wait_for_timeout(1500)


@pytest.mark.web_report
def test_tc_web_013_video_timeline_marker_sync_when_paused(student_page: Page, base_url: str):
    """TC_WEB_013: Click mốc sự kiện trên timeline để video tự động tua đến đúng giây lỗi"""
    report_page = ReportPage(student_page, base_url)
    report_page.open(VALID_SESSION_ID)

    # 1. Cuộn mượt mà xuống danh sách sự kiện trên timeline ở cột bên trái
    timeline_heading = student_page.locator("text=Dòng thời gian sự kiện")
    expect(timeline_heading).to_be_visible(timeout=5000)
    timeline_heading.evaluate("el => el.scrollIntoView({ behavior: 'smooth', block: 'center' })")
    student_page.wait_for_timeout(1200)

    timeline_items = report_page.timeline_event_items
    expect(timeline_items.first).to_be_visible(timeout=5000)
    assert timeline_items.count() >= 3, f"Expected at least 3 AI event markers, got {timeline_items.count()}"

    # 2. Lấy thông tin mốc lỗi thứ 3 và trích xuất số giây kỳ vọng
    marker = timeline_items.nth(2)
    marker_text = marker.inner_text()
    time_match = re.search(r'(\d+):(\d+)', marker_text)
    if time_match:
        expected_seconds = int(time_match.group(1)) * 60 + int(time_match.group(2))
    else:
        expected_seconds = 15.0

    marker.evaluate("el => el.scrollIntoView({ behavior: 'smooth', block: 'nearest' })")
    student_page.wait_for_timeout(1000)
    marker.click()
    
    # Tạm dừng video ngay khi vừa click tua để bắt chính xác mốc giây đã tua tới, tránh bị trôi thời gian do video tự động play
    report_page.video.evaluate("el => el.pause()")
    student_page.wait_for_timeout(500)

    # 3. Cuộn mượt mà trở lại khung video để quan sát thời gian đã tua đồng bộ
    report_page.video.evaluate("el => el.scrollIntoView({ behavior: 'smooth', block: 'center' })")
    student_page.wait_for_timeout(1000)

    # BẮT CHẶT: currentTime bắt buộc phải lớn hơn 0 và nhảy khớp với mốc thời gian của lỗi (dung sai +- 2.5s)
    new_time = report_page.get_video_current_time()
    assert new_time > 0, f"Video currentTime did not change (remained {new_time}s)"
    assert abs(new_time - expected_seconds) <= 2.5, f"Expected video to jump to ~{expected_seconds}s, but got {new_time}s"

    student_page.wait_for_timeout(1500)


@pytest.mark.web_report
def test_tc_web_014_video_timeline_scrubbing_interaction(student_page: Page, base_url: str):
    """TC_WEB_014: Tua thời gian trên thanh Timeline (Scrubbing / Seeking) đồng bộ video"""
    report_page = ReportPage(student_page, base_url)
    report_page.open(VALID_SESSION_ID)

    # 1. Cuộn mượt mà đến thanh trượt timeline
    report_page.timeline_slider.evaluate("el => el.scrollIntoView({ behavior: 'smooth', block: 'center' })")
    student_page.wait_for_timeout(1200)

    # 2. Kích hoạt tua thanh trượt timeline đến 50% thời lượng thông qua React event dispatch
    report_page.timeline_slider.evaluate("""el => {
        const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
        nativeSetter.call(el, '50');
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
    }""")
    student_page.wait_for_timeout(1500)

    # 3. BẮT CHẶT: Xác thực thời gian phát đã nhảy đến xấp xỉ 50% thời lượng video
    cur_time = report_page.get_video_current_time()
    assert cur_time > 0, f"Video did not seek: currentTime is {cur_time}s"

    duration = float(report_page.video.evaluate("el => el.duration || 180"))
    if duration > 0:
        expected_target = duration * 0.5
        assert abs(cur_time - expected_target) <= 3.0, f"Expected video at ~{expected_target}s, but got {cur_time}s"

    student_page.wait_for_timeout(2500)


@pytest.mark.web_report
def test_tc_web_015_ai_coach_feedback_rendering(student_page: Page, base_url: str):
    """TC_WEB_015: Hiển thị thẻ Nhận xét cá nhân hóa AI Coach (Điểm mạnh & Cần cải thiện)"""
    report_page = ReportPage(student_page, base_url)
    report_page.open(VALID_SESSION_ID)

    # 1. Cuộn mượt mà xuống khu vực Thẻ nhận xét cá nhân hóa ở cột bên phải
    report_page.strengths_card.evaluate("el => el.scrollIntoView({ behavior: 'smooth', block: 'center' })")
    student_page.wait_for_timeout(1500)

    # 2. Bắt chặt: Thẻ Điểm mạnh hiển thị, có nhãn "Điểm mạnh" và chứa nội dung nhận xét chi tiết
    expect(report_page.strengths_card).to_be_visible()
    expect(student_page.locator("span:has-text('Điểm mạnh')").first).to_be_visible()
    strengths_text = report_page.strengths_card.inner_text().strip()
    assert len(strengths_text) > 30, f"Strengths card feedback content is too short: '{strengths_text}'"

    # 3. Bắt chặt: Thẻ Cần cải thiện hiển thị, có nhãn "Cần tối ưu" và chứa nội dung nhận xét chi tiết
    expect(report_page.improvements_card).to_be_visible()
    expect(student_page.locator("span:has-text('Cần tối ưu')").first).to_be_visible()
    improvements_text = report_page.improvements_card.inner_text().strip()
    assert len(improvements_text) > 30, f"Improvements card feedback content is too short: '{improvements_text}'"

    student_page.wait_for_timeout(1500)


@pytest.mark.web_report
def test_tc_web_016_back_to_history_navigation(student_page: Page, base_url: str):
    """TC_WEB_016: Bấm nút quay lại trên Header điều hướng về trang Lịch sử luyện tập"""
    report_page = ReportPage(student_page, base_url)
    report_page.open(VALID_SESSION_ID)

    # 1. Bắt chặt: Nút '<' trên Header tồn tại và có thể click
    expect(report_page.btn_back).to_be_visible()
    expect(report_page.btn_back).to_be_enabled()
    report_page.btn_back.click()

    # 2. Bắt chặt: Điều hướng chuẩn xác về /history
    student_page.wait_for_timeout(800)
    assert student_page.url.endswith("/history") or "history" in student_page.url

    # 3. Bắt chặt: Màn hình lịch sử phải nạp tiêu đề và danh sách phiên luyện tập
    expect(student_page.locator("text=Lịch sử luyện tập").first).to_be_visible()
