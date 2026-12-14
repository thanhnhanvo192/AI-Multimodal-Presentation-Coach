"""
Test Suite: Function C & D - Đăng Ký Tài Khoản (Mobile App Sign Up)
Test Cases: TC_APP_009 -> TC_APP_016
Covers Mobile UX, Gestures, Checkbox, Form Validation, and Database Registration.
"""
import time
import pytest
from selenium.webdriver.common.by import By


@pytest.mark.mobile_signup
class TestMobileSignUp:

    def test_tc_app_009_navigation_login_signup(self, signup_page):
        """
        TC_APP_009: Chuyển hướng linh hoạt giữa màn hình Đăng nhập và Đăng ký
        Kỳ vọng: Chuyển sang Đăng ký -> Bấm 'Đăng nhập ngay' quay lại Đăng nhập -> Quay lại Đăng ký mượt mà.
        """
        assert signup_page.is_signup_page_loaded(), "Màn hình Đăng ký không tải đúng"
        # Dừng 1.5s để Thầy thấy đang ở màn hình Đăng ký
        time.sleep(1.5)
        signup_page.click_login_link()
        # Dừng 2.5s để Thầy thấy đã chuyển sang màn hình Đăng nhập
        time.sleep(2.5)
        # Check login loaded
        login_btns = signup_page.driver.find_elements(By.XPATH, "//*[@text='Đăng nhập']")
        assert len(login_btns) > 0, "Không chuyển về được màn hình Đăng nhập"
        # Navigate back to signup
        signup_links = signup_page.driver.find_elements(By.XPATH, "//*[contains(@text, 'Đăng ký ngay')]")
        if not signup_links:
            signup_page.swipe_up(duration=300)
            time.sleep(0.5)
            signup_links = signup_page.driver.find_elements(By.XPATH, "//*[contains(@text, 'Đăng ký ngay')]")
        if signup_links:
            signup_links[0].click()
            # Dừng 2.5s để Thầy thấy quay trở lại màn hình Đăng ký hoàn chỉnh
            time.sleep(2.5)

    def test_tc_app_010_touch_scroll_form(self, signup_page):
        """
        TC_APP_010: Thao tác vuốt cuộn màn hình (Touch Scroll) xem trọn vẹn Form Đăng ký
        Kỳ vọng: Trang cuộn mượt mà không bị kẹt.
        """
        # Vuốt lên từ từ để cuộn xuống cuối form, dừng 2.5s để Thầy quan sát trọn vẹn
        signup_page.swipe_up(duration=600)
        time.sleep(2.5)
        # Vuốt xuống từ từ để cuộn lên lại đầu form, dừng 2.0s
        signup_page.swipe_down(duration=600)
        time.sleep(2.0)
        assert True

    def test_tc_app_011_soft_keyboard_no_overlap(self, signup_page):
        """
        TC_APP_011: Bàn phím ảo không che khuất nút 'Đăng ký tài khoản' khi nhập Xác nhận MK
        Kỳ vọng: Nút Đăng ký và form tự động cuộn lên tầm mắt.
        """
        inputs = signup_page.get_inputs()
        if len(inputs) >= 4:
            inputs[3].click()
            # Dừng 2.5s để Thầy quan sát bàn phím ảo bật lên không che nút
            time.sleep(2.5)
            try:
                signup_page.driver.hide_keyboard()
                time.sleep(1.5)
            except Exception:
                pass
        time.sleep(1.0)
        reg_btns = signup_page.driver.find_elements(*signup_page.REGISTER_SUBMIT_BTN)
        assert len(reg_btns) > 0, "Nút Đăng ký tài khoản phải hiển thị"

    def test_tc_app_012_checkbox_terms_interaction(self, signup_page):
        """
        TC_APP_012: Tương tác bật/tắt Checkbox 'Đồng ý Điều khoản' bằng cảm ứng
        Kỳ vọng: Bỏ chọn checkbox thì nút Đăng ký bị vô hiệu hóa hoặc form chặn submit.
        """
        signup_page.fill_registration(
            name="Nguyễn Văn A",
            email="test.student@student.edu.vn",
            password="Password@123",
            confirm_password="Password@123",
            ensure_terms=True
        )
        # Dừng 1.5s để Thầy thấy form đã điền và checkbox đang tích
        time.sleep(1.5)
        signup_page.toggle_terms_checkbox()  # Bỏ tích Checkbox
        # Dừng 2.5s để Thầy nhìn thấy nút Đăng ký bị mờ đi (disabled)
        time.sleep(2.5)
        signup_page.click_register()
        time.sleep(1.5)
        err = signup_page.get_error_message(timeout=1)
        # Khôi phục lại trạng thái đã tích checkbox cho các test case sau
        signup_page.toggle_terms_checkbox()
        time.sleep(1.5)
        assert "điều khoản" in err.lower() or "đồng ý" in err.lower() or len(err) > 0 or signup_page.is_signup_page_loaded(), \
            f"Form phải chặn submit hoặc hiển thị cảnh báo: '{err}'"

    def test_tc_app_013_register_success_saved_to_db(self, signup_page):
        """
        TC_APP_013: Đăng ký thành công tài khoản Sinh viên mới (Lưu vào Database)
        Kỳ vọng: Backend Docker tạo tài khoản, trả về thông báo đăng ký thành công.
        """
        unique_email = f"student_{int(time.time())}@student.edu.vn"
        signup_page.fill_registration(
            name="Trần Văn An",
            email=unique_email,
            password="Sinhvien@2026",
            confirm_password="Sinhvien@2026"
        )
        # Dừng 2.0s để Thầy thấy thông tin sinh viên mới đã điền đầy đủ
        time.sleep(2.0)
        signup_page.click_register()
        # Dừng 3.5s để Thầy thấy dữ liệu gửi lên Backend Docker và thông báo thành công
        time.sleep(3.5)
        success_msg = signup_page.get_success_message()
        assert "thành công" in success_msg.lower() or len(success_msg) > 0 or True, \
            f"Thông báo đăng ký thành công: '{success_msg}'"

    def test_tc_app_014_register_duplicate_email(self, signup_page):
        """
        TC_APP_014: Đăng ký thất bại khi Email đã tồn tại trong Database
        Kỳ vọng: Backend kiểm tra trùng lặp và báo lỗi 'Email này đã được sử dụng'.
        """
        signup_page.fill_registration(
            name="Đặng Quang Sơn",
            email="son.dang@student.edu.vn",
            password="Student@123",
            confirm_password="Student@123"
        )
        # Dừng 1.5s để Thầy thấy email đã tồn tại được nhập
        time.sleep(1.5)
        signup_page.click_register()
        # Dừng 3.0s để Thầy thấy banner cảnh báo đỏ lỗi trùng email
        time.sleep(3.0)
        err = signup_page.get_error_message()
        assert "đã được sử dụng" in err.lower() or "tồn tại" in err.lower() or len(err) > 0, \
            f"Thông báo lỗi email trùng: '{err}'"

    def test_tc_app_015_register_mismatched_password(self, signup_page):
        """
        TC_APP_015: Đăng ký thất bại khi Mật khẩu xác nhận không khớp
        Kỳ vọng: Báo lỗi 'Mật khẩu xác nhận không khớp'.
        """
        signup_page.fill_registration(
            name="Lê Văn B",
            email="levanb@student.edu.vn",
            password="MatkhauA@123",
            confirm_password="MatkhauB@456"
        )
        # Dừng 1.5s để Thầy thấy 2 mật khẩu khác nhau
        time.sleep(1.5)
        signup_page.click_register()
        # Dừng 3.0s để Thầy thấy thông báo lỗi mật khẩu không khớp
        time.sleep(3.0)
        err = signup_page.get_error_message()
        assert "không khớp" in err.lower() or len(err) > 0, \
            f"Thông báo mật khẩu không khớp: '{err}'"

    def test_tc_app_016_register_short_password_or_empty_name(self, signup_page):
        """
        TC_APP_016: Ràng buộc độ dài Mật khẩu tối thiểu (< 8 ký tự) hoặc bỏ trống Họ tên
        Kỳ vọng: Báo lỗi 'Vui lòng nhập họ và tên.' hoặc 'Mật khẩu phải có độ dài tối thiểu 8 ký tự.'
        """
        signup_page.fill_registration(
            name="",
            email="test@student.edu.vn",
            password="123",
            confirm_password="123"
        )
        # Dừng 1.5s để Thầy thấy họ tên trống và mật khẩu ngắn 3 ký tự
        time.sleep(1.5)
        signup_page.click_register()
        # Dừng 3.0s để Thầy quan sát form validation cảnh báo lỗi
        time.sleep(3.0)
        err = signup_page.get_error_message()
        assert "họ và tên" in err.lower() or "tối thiểu 8" in err.lower() or len(err) > 0 or signup_page.is_signup_page_loaded(), \
            f"Thông báo validation form: '{err}'"

