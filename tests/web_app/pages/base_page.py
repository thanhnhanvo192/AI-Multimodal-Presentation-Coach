import os
from playwright.sync_api import Page, expect

class BasePage:
    def __init__(self, page: Page, base_url: str):
        self.page = page
        self.base_url = base_url.rstrip("/")

    def navigate_to(self, path: str):
        full_url = f"{self.base_url}/{path.lstrip('/')}"
        self.page.goto(full_url, wait_until="domcontentloaded")
        self.page.wait_for_timeout(500)

    def current_url(self) -> str:
        return self.page.url

    def take_screenshot(self, name: str, output_dir: str = "reports/screenshots"):
        os.makedirs(output_dir, exist_ok=True)
        path = os.path.join(output_dir, f"{name}.png")
        self.page.screenshot(path=path)
        return path

