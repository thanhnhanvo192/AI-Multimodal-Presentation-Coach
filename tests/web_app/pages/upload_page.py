from playwright.sync_api import Page, expect
from .base_page import BasePage

class UploadPage(BasePage):
    def __init__(self, page: Page, base_url: str):
        super().__init__(page, base_url)
        self.header_title = page.locator("h1:has-text('Tải lên video thuyết trình')")
        self.context_select = page.locator("select").first
        self.file_input = page.locator("input[type='file']")
        self.btn_select_file = page.locator("button:has-text('Chọn tệp video từ máy tính')")
        self.dropzone = page.locator("div:has-text('Kéo thả video vào đây')").first
        self.btn_submit = page.locator("button:has-text('Gửi để phân tích AI')")
        self.btn_remove_file = page.locator("button:has-text('Chọn tệp khác')")
        self.video_preview = page.locator("video")
        self.error_banner = page.locator("div.bg-\\[\\#FEF2F2\\]")
        self.file_name_display = page.locator("span.font-mono").first
        self.progress_text = page.locator("text=/Đang tải video lên hệ thống|Tải lên máy chủ thành công/")

    def open(self):
        self.navigate_to("/upload")
        expect(self.header_title).to_be_visible(timeout=5000)

    def select_context(self, context_name: str):
        self.context_select.select_option(label=context_name)

    def get_selected_context(self) -> str:
        return self.context_select.input_value()

    def upload_file(self, file_path: str):
        self.file_input.set_input_files(file_path)
        self.page.wait_for_timeout(300)

    def click_submit(self):
        self.btn_submit.click()

    def click_remove(self):
        self.btn_remove_file.click()

    def get_error_message(self) -> str:
        if self.error_banner.is_visible(timeout=2000):
            return self.error_banner.inner_text().replace("⚠️", "").strip()
        return ""

