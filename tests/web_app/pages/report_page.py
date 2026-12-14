from playwright.sync_api import Page, expect
from .base_page import BasePage

class ReportPage(BasePage):
    def __init__(self, page: Page, base_url: str):
        super().__init__(page, base_url)
        self.btn_back = page.locator("button[aria-label='Quay lại lịch sử']")
        self.report_title = page.locator("header h1")
        self.badge_complete = page.locator("header span:has-text('Báo cáo hoàn chỉnh')").first
        
        # Video Player Locators
        self.video = page.locator("video")
        self.btn_play_pause = page.locator("button[aria-label='Phát video'], button[aria-label='Tạm dừng video']").first
        self.timeline_slider = page.locator("input[type='range'][aria-label='Tua video']")
        self.timeline_event_items = page.locator("div[title='Nhấn để tua video đến thời điểm này']")
        
        # Transcript & WPM & Filler words
        self.filler_words_badge = page.locator("p:has-text('Bản ghi lời nói') ~ span, span:has-text('Phát hiện')").first
        self.transcript_box = page.locator("p:has-text('Bản ghi lời nói') ~ p, p.text-\\[13px\\]").first
        self.highlighted_filler_words = self.transcript_box.locator("mark, span[class*='yellow'], span[class*='highlight'], span[class*='bg-warning']")
        
        # Right Analysis Section
        self.score_display = page.locator("span.text-\\[24px\\]").first
        self.radar_svg = page.locator("svg[viewBox='0 0 220 220']")
        self.strengths_card = page.locator("div:has-text('Những điểm làm tốt')").first
        self.improvements_card = page.locator("div:has-text('Những điểm cần cải thiện')").first
        
        # Empty State
        self.empty_state_title = page.locator("h2:has-text('Không tìm thấy phiên luyện tập')")
        self.empty_state_btn_back = page.locator("button:has-text('Quay lại danh sách lịch sử')")

    def open(self, session_id: str = "1"):
        self.navigate_to(f"/report/{session_id}")
        self.page.wait_for_timeout(1000)

    def is_empty_state_visible(self) -> bool:
        return self.empty_state_title.is_visible(timeout=3000)

    def get_overall_score(self) -> str:
        if self.score_display.is_visible(timeout=3000):
            return self.score_display.inner_text().strip()
        return ""

    def get_video_paused_state(self) -> bool:
        return self.video.evaluate("el => el.paused")

    def get_video_current_time(self) -> float:
        return float(self.video.evaluate("el => el.currentTime"))

    def set_video_current_time(self, seconds: float):
        self.video.evaluate(f"el => el.currentTime = {seconds}")

    def click_timeline_marker(self, index: int = 0):
        marker = self.timeline_event_items.nth(index)
        marker.scroll_into_view_if_needed()
        marker.click()
        self.page.wait_for_timeout(400)
