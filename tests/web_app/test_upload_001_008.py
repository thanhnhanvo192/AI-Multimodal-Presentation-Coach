import os
import pytest
from playwright.sync_api import Page, expect
from pages.upload_page import UploadPage

DATA_DIR = os.path.join(os.path.dirname(__file__), "data")
SAMPLE_VIDEO_PATH = os.path.join(DATA_DIR, "sample_presentation.mp4")
LARGE_VIDEO_PATH = os.path.join(DATA_DIR, "large_video_105mb.mp4")

@pytest.mark.web_upload
def test_tc_web_001_upload_page_initial_render(student_page: Page, base_url: str):
    """TC_WEB_001: Kiểm tra hiển thị đầy đủ giao diện Upload ban đầu"""
    upload_page = UploadPage(student_page, base_url)
    upload_page.open()

    # 1. Kiểm tra header và các thanh chỉ báo bước thực hiện
    expect(upload_page.header_title).to_be_visible()
    expect(student_page.locator("text=Tải lên & Xem lại")).to_be_visible()
    expect(student_page.locator("text=Phân tích AI")).to_be_visible()
    expect(student_page.locator("text=Báo cáo chi tiết")).to_be_visible()

    # 2. Kiểm tra Dropdown chọn ngữ cảnh với giá trị mặc định chuẩn SRS
    expect(upload_page.context_select).to_be_visible()
    assert upload_page.get_selected_context() == "Bảo vệ đề án"
    options = upload_page.context_select.locator("option").all_inner_texts()
    assert "Bảo vệ đề án" in options
    assert "Phỏng vấn việc làm" in options
    assert any("Pitching" in opt for opt in options)

    # 3. Kiểm tra khu vực kéo thả Dropzone và nút chọn tệp
    expect(upload_page.dropzone).to_be_visible()
    expect(upload_page.btn_select_file).to_be_visible()

    # 4. Đảm bảo trạng thái ban đầu sạch (không có thông báo lỗi hay video preview thừa)
    expect(upload_page.error_banner).not_to_be_visible()
    expect(upload_page.video_preview).not_to_be_visible()
    expect(upload_page.btn_submit).not_to_be_visible()


@pytest.mark.web_upload
def test_tc_web_002_prevent_submit_without_file(student_page: Page, base_url: str):
    """TC_WEB_002: Kiểm tra ngăn chặn gửi phân tích khi chưa chọn tệp video"""
    upload_page = UploadPage(student_page, base_url)
    upload_page.open()

    # 1. Ở trạng thái ban đầu (idle), nút Gửi phân tích bị ẩn hoàn toàn để ngăn submit rỗng
    expect(upload_page.btn_submit).not_to_be_visible()

    # 2. Vùng Dropzone hiển thị rõ ràng hướng dẫn yêu cầu người dùng nạp video trước
    expect(upload_page.dropzone).to_be_visible()
    expect(student_page.locator("text=Kéo thả video vào đây, hoặc bấm để duyệt tệp")).to_be_visible()
    expect(upload_page.btn_select_file).to_be_visible()

    # 3. Kiểm tra khung video preview và thông báo lỗi không xuất hiện
    expect(upload_page.video_preview).not_to_be_visible()
    expect(upload_page.error_banner).not_to_be_visible()

    # 4. Đảm bảo giao diện vẫn giữ nguyên ở trang /upload, không kích hoạt gửi API bất hợp lệ
    assert student_page.url.endswith("/upload") or "upload" in student_page.url


@pytest.mark.web_upload
def test_tc_web_003_select_valid_video_file(student_page: Page, base_url: str):
    """TC_WEB_003: Chọn file video .mp4 hợp lệ hiển thị đúng tên và dung lượng"""
    upload_page = UploadPage(student_page, base_url)
    upload_page.open()

    upload_page.upload_file(SAMPLE_VIDEO_PATH)

    # 1. Kiểm tra chuyển sang trạng thái "selected"
    expect(student_page.locator("text=Xem lại video vừa chọn")).to_be_visible()
    expect(student_page.locator("span.font-mono:has-text('sample_presentation.mp4')")).to_be_visible()
    expect(student_page.locator("text=9.3 MB")).to_be_visible()

    # 2. Vùng Dropzone ban đầu bị ẩn đi để nhường chỗ cho khung xem lại
    expect(upload_page.dropzone).not_to_be_visible()

    # 3. Nút Gửi phân tích xuất hiện và ở trạng thái sẵn sàng nhấn (enabled)
    expect(upload_page.btn_submit).to_be_visible()
    expect(upload_page.btn_submit).to_be_enabled()
    assert "Gửi để phân tích AI" in upload_page.btn_submit.inner_text()


@pytest.mark.web_upload
def test_tc_web_004_video_preview_player_ready(student_page: Page, base_url: str):
    """TC_WEB_004: Kiểm tra trình phát xem trước (Video Preview) hiển thị sau khi chọn file"""
    upload_page = UploadPage(student_page, base_url)
    upload_page.open()

    upload_page.upload_file(SAMPLE_VIDEO_PATH)

    # 1. Thẻ video preview xuất hiện với blob url hợp lệ
    expect(upload_page.video_preview).to_be_visible()
    video_src = upload_page.video_preview.get_attribute("src")
    assert video_src is not None and video_src.startswith("blob:"), f"Invalid blob url: {video_src}"

    # 2. Trình phát video sẵn sàng ở trạng thái pause ban đầu
    is_paused = upload_page.video_preview.evaluate("el => el.paused")
    assert is_paused is True, "Video should be paused initially"

    # 3. Bắt chặt: Xác thực video thực sự giải mã được kích thước khung hình (Width & Height > 0)
    student_page.wait_for_timeout(1000)
    dims = upload_page.video_preview.evaluate("el => ({ w: el.videoWidth, h: el.videoHeight, ready: el.readyState })")
    assert dims["ready"] >= 1, f"Video metadata not ready (readyState: {dims['ready']})"
    assert dims["w"] > 0 and dims["h"] > 0, f"Video has invalid dimensions: {dims['w']}x{dims['h']}"


@pytest.mark.web_upload
def test_tc_web_005_boundary_file_size_limit_exceeded(student_page: Page, base_url: str):
    """TC_WEB_005: Kiểm tra giới hạn biên dung lượng khi chọn file > 100MB"""
    upload_page = UploadPage(student_page, base_url)
    upload_page.open()

    # 1. Tải file lớn 105MB (> 100MB limit theo quy chuẩn SRS)
    upload_page.upload_file(LARGE_VIDEO_PATH)

    # 2. Bắt chặt: Phải hiển thị banner cảnh báo dung lượng vượt mức
    expect(upload_page.error_banner).to_be_visible(timeout=5000)
    error_msg = upload_page.get_error_message()
    assert "vượt quá giới hạn cho phép" in error_msg, f"Error message missing expected phrase: {error_msg}"
    assert "100MB" in error_msg, f"Error message missing 100MB constraint: {error_msg}"

    # 3. Bắt chặt: Tuyệt đối không cho phép tạo khung preview và không hiện nút Gửi
    expect(upload_page.video_preview).not_to_be_visible()
    expect(upload_page.btn_submit).not_to_be_visible()

    # 4. Giao diện vẫn ở trạng thái kéo thả Dropzone ban đầu
    expect(upload_page.dropzone).to_be_visible()


@pytest.mark.web_upload
def test_tc_web_006_change_presentation_context(student_page: Page, base_url: str):
    """TC_WEB_006: Thay đổi ngữ cảnh thuyết trình (Context Selection)"""
    upload_page = UploadPage(student_page, base_url)
    upload_page.open()

    # 1. Đổi sang "Phỏng vấn việc làm"
    upload_page.select_context("Phỏng vấn việc làm")
    assert upload_page.get_selected_context() == "Phỏng vấn việc làm"

    # 2. Đổi sang "Thuyết phục khách hàng (Pitching)"
    upload_page.select_context("Thuyết phục khách hàng (Pitching)")
    assert upload_page.get_selected_context() == "Thuyết phục khách hàng (Pitching)"

    # 3. Đổi ngược lại về "Bảo vệ đề án"
    upload_page.select_context("Bảo vệ đề án")
    assert upload_page.get_selected_context() == "Bảo vệ đề án"


@pytest.mark.web_upload
def test_tc_web_007_cancel_and_reselect_video(student_page: Page, base_url: str):
    """TC_WEB_007: Thao tác hủy chọn video (nút 'Chọn tệp khác') quay về màn hình ban đầu"""
    upload_page = UploadPage(student_page, base_url)
    upload_page.open()

    # 1. Nạp video và kiểm tra giao diện selected
    upload_page.upload_file(SAMPLE_VIDEO_PATH)
    expect(student_page.locator("text=Xem lại video vừa chọn")).to_be_visible()
    expect(upload_page.video_preview).to_be_visible()

    # 2. Nhấn "Chọn tệp khác"
    upload_page.click_remove()

    # 3. Bắt chặt: Toàn bộ thông tin tệp cũ bị dọn dẹp triệt để
    expect(upload_page.dropzone).to_be_visible()
    expect(upload_page.video_preview).not_to_be_visible()
    expect(upload_page.btn_submit).not_to_be_visible()
    expect(student_page.locator("text=sample_presentation.mp4")).not_to_be_visible()
    expect(upload_page.error_banner).not_to_be_visible()


@pytest.mark.web_upload
def test_tc_web_008_submit_video_upload_flow(student_page: Page, base_url: str):
    """TC_WEB_008: Gửi video hợp lệ lên Backend hiển thị tiến độ tải lên"""
    upload_page = UploadPage(student_page, base_url)
    upload_page.open()

    upload_page.upload_file(SAMPLE_VIDEO_PATH)
    expect(upload_page.btn_submit).to_be_visible()
    expect(upload_page.error_banner).not_to_be_visible()

    # 1. Bấm nút gửi phân tích
    upload_page.click_submit()

    # 2. Bắt chặt: Không có bất kỳ banner lỗi nào xuất hiện trong quá trình upload
    student_page.wait_for_timeout(1000)
    expect(upload_page.error_banner).not_to_be_visible()

    # 3. Chờ cho đến khi chuyển tiếp sang màn hình phân tích / hoặc hoàn tất tải lên
    student_page.wait_for_function(
        "() => window.location.pathname.includes('/analyzing') || document.body.innerText.includes('Tải lên máy chủ thành công')",
        timeout=15000
    )
    assert "/analyzing" in student_page.url or student_page.locator("text=Tải lên máy chủ thành công").is_visible()
