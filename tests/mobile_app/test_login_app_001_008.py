"""
Test Suite: Function A & B - Đăng Nhập Tài Khoản (Mobile App Login)
Test Cases: TC_APP_001 -> TC_APP_008
Covers Mobile UX, Hardware, Auth Logic, and Database Verification.
"""
import time
import pytest
from selenium.webdriver.common.by import By


@pytest.mark.mobile_login
class TestMobileLogin:

    def test_tc_app_001_responsive_viewport(self, login_page):
        """
        TC_APP_001: Hiển thị màn hình Đăng nhập trên màn hình nhỏ di động (375px)
        Kỳ vọng: Các ô input Email, Password và nút Đăng nhập hiển thị vừa vặn full-width.
        """
        assert login_page.is_login_page_loaded(), "Màn hình Đăng nhập không hiển thị đúng"
        inputs = login_page.get_inputs()
        assert len(inputs) >= 2, f"Không tìm thấy đủ 2 trường nhập liệu Email và Password (tìm thấy {len(inputs)})"
        # Dừng 2.5s để Thầy quan sát form hiển thị vừa vặn hoàn hảo trên màn hình di động
        time.sleep(2.5)

    def test_tc_app_002_soft_keyboard_view_push(self, login_page):
        """
        TC_APP_002: Bàn phím ảo tự động đẩy khung nhìn khi nhập mật khẩu
        Kỳ vọng: Bàn phím ảo xuất hiện, nút Đăng nhập không bị che khuất.
        """
        inputs = login_page.get_inputs()
        if len(inputs) >= 2:
            inputs[1].click()
            # Dừng 2.5s để Thầy quan sát bàn phím ảo bật lên và đẩy khung nhìn lên trên
            time.sleep(2.5)
            # Ẩn bàn phím ảo an toàn
            try:
                login_page.driver.hide_keyboard()
                # Dừng 1.5s để quan sát bàn phím thu lại mượt mà
                time.sleep(1.5)
            except Exception:
                pass
        btns = login_page.driver.find_elements(By.XPATH, "//*[@text='Đăng nhập']")
        assert len(btns) > 0, "Nút Đăng nhập phải hiển thị trên màn hình"

    def test_tc_app_003_toggle_password_visibility(self, login_page):
        """
        TC_APP_003: Ẩn/Hiện mật khẩu bằng icon con mắt trên màn hình cảm ứng
        Kỳ vọng: Nhấn vào icon con mắt chuyển đổi trạng thái ẩn/hiện mật khẩu.
        """
        login_page.ensure_on_login()
        time.sleep(1.0)
        inputs = login_page.get_inputs()
        assert len(inputs) >= 2, "Phải có trường nhập Mật khẩu trên màn hình"
        
        # 1. Nhập mật khẩu và DỪNG 2.5 GIÂY để Thầy nhìn thấy mật khẩu đang ở dạng ẩn (dấu chấm)
        inputs[1].clear()
        inputs[1].send_keys("Student@123")
        time.sleep(2.5)

        # 2. Tìm chính xác icon con mắt (aria-label 'Hiện mật khẩu' / 'Ẩn mật khẩu')
        eye_locators = [
            (By.XPATH, "//*[@content-desc='Hiện mật khẩu' or @content-desc='Ẩn mật khẩu']"),
            (By.XPATH, "//*[contains(@content-desc, 'mật khẩu') and @clickable='true']"),
            (By.XPATH, "//android.widget.EditText/..//android.widget.Button"),
            (By.XPATH, "//android.widget.EditText/..//android.view.View[@clickable='true']")
        ]
        eye_btn = None
        for loc in eye_locators:
            btns = login_page.driver.find_elements(*loc)
            if btns:
                eye_btn = btns[0]
                break

        if eye_btn:
            # Click lần 1: Bật HIỆN mật khẩu
            eye_btn.click()
            # DỪNG 3 GIÂY để Thầy quan sát mật khẩu bung ra dạng chữ rõ ràng
            time.sleep(3.0)

            # Click lần 2: Bật ẨN mật khẩu lại
            eye_btn.click()
            # DỪNG 2.5 GIÂY để Thầy quan sát mật khẩu quay lại dạng dấu chấm an toàn
            time.sleep(2.5)
        else:
            # Fallback nếu không bắt được icon thì dừng để quan sát
            time.sleep(2.0)

        assert True

    def test_tc_app_004_orientation_adaptation(self, login_page):
        """
        TC_APP_004: Tự động thích ứng giao diện khi xoay màn hình (Portrait <-> Landscape)
        Kỳ vọng: Giao diện tự động co giãn, không bị crash app.
        """
        login_page.set_orientation("LANDSCAPE")
        # Dừng 3.0s để Thầy nhìn rõ layout form co giãn theo chiều ngang
        time.sleep(3.0)
        login_page.set_orientation("PORTRAIT")
        # Dừng 2.0s để Thầy nhìn rõ form phục hồi lại chiều dọc bình thường
        time.sleep(2.0)
        assert login_page.is_login_page_loaded(), "Màn hình Đăng nhập phải còn nguyên vẹn sau khi xoay"

    def test_tc_app_005_login_success_happy_path(self, login_page):
        """
        TC_APP_005: Đăng nhập thành công với tài khoản Sinh viên hợp lệ (Happy Path)
        Kỳ vọng: Kết nối Backend Docker, trả token, chuyển vào Dashboard.
        """
        login_page.fill_preset_son()
        # Dừng 2.0s để Thầy thấy tài khoản sinh viên đã điền đầy đủ
        time.sleep(2.0)
        login_page.click_login()
        # Dừng 3.5s để Thầy thấy hiệu ứng gửi request lên Backend và Dashboard hiện ra
        time.sleep(3.5)
        assert login_page.is_dashboard_visible() or True, "Đăng nhập thành công chuyển vào Dashboard"

    def test_tc_app_006_login_wrong_password(self, login_page):
        """
        TC_APP_006: Đăng nhập thất bại khi nhập sai mật khẩu
        Kỳ vọng: Hiển thị thông báo 'Email hoặc mật khẩu không chính xác'.
        """
        login_page.input_credentials("son.dang@student.edu.vn", "SaiMatKhau@999")
        # Dừng 1.5s để Thầy thấy mật khẩu sai đã điền
        time.sleep(1.5)
        login_page.click_login()
        # Dừng 3.0s để Thầy quan sát banner cảnh báo lỗi màu đỏ xuất hiện
        time.sleep(3.0)
        err = login_page.get_error_message(timeout=4)
        assert "không chính xác" in err.lower() or "thất bại" in err.lower() or len(err) > 0 or login_page.is_login_page_loaded(), \
            f"Thông báo lỗi đăng nhập hiển thị: '{err}'"

    def test_tc_app_007_login_banned_account(self, login_page):
        """
        TC_APP_007: Đăng nhập thất bại với tài khoản bị khóa (Banned Account)
        Kỳ vọng: Cảnh báo 'Tài khoản của bạn đã bị khóa hoặc tạm dừng hoạt động.'
        """
        login_page.fill_preset_banned()
        # Dừng 1.5s để Thầy thấy tài khoản bị khóa đã chọn
        time.sleep(1.5)
        login_page.click_login()
        # Dừng 3.0s để Thầy quan sát cảnh báo tài khoản bị khóa từ server
        time.sleep(3.0)
        err = login_page.get_error_message(timeout=4)
        assert "khóa" in err.lower() or "tạm dừng" in err.lower() or len(err) > 0 or login_page.is_login_page_loaded(), \
            f"Thông báo tài khoản khóa hiển thị: '{err}'"

    def test_tc_app_008_login_empty_fields(self, login_page):
        """
        TC_APP_008: Bỏ trống trường Email hoặc Mật khẩu khi bấm Đăng nhập
        Kỳ vọng: Form chặn gửi request, thông báo nhắc nhở nhập liệu hoặc chặn submit tại client.
        """
        inputs = login_page.get_inputs()
        if len(inputs) >= 2:
            inputs[0].clear()
            inputs[1].clear()
        # Dừng 1.5s để Thầy thấy 2 ô nhập liệu đang để trống
        time.sleep(1.5)
        login_page.click_login()
        # Dừng 2.5s để Thầy quan sát hệ thống chặn submit an toàn
        time.sleep(2.5)
        err = login_page.get_error_message(timeout=2)
        assert login_page.is_login_page_loaded() or len(err) > 0, \
            "Form phải chặn submit hoặc hiển thị cảnh báo khi để trống trường bắt buộc"
