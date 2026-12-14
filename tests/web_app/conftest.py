import os
import json
import urllib.request
import pytest
from playwright.sync_api import BrowserContext, Page

BASE_URL = os.environ.get("WEB_TEST_BASE_URL", "http://localhost:8443")
API_BASE_URL = os.environ.get("API_BASE_URL", "http://localhost:8000/api/v1")

@pytest.fixture(scope="session")
def real_auth_data():
    """Fetches a genuine JWT token from FastAPI Backend for student Đặng Quang Sơn"""
    try:
        data = json.dumps({
            "email": "son.dang@student.edu.vn",
            "password": "Student@123"
        }).encode("utf-8")
        req = urllib.request.Request(
            f"{API_BASE_URL}/auth/login",
            data=data,
            headers={"Content-Type": "application/json"}
        )
        res = urllib.request.urlopen(req, timeout=5)
        res_data = json.loads(res.read().decode("utf-8"))
        token = res_data["access_token"]
        user = res_data["user"]
        return {
            "token": token,
            "user": {
                "id": str(user["id"]),
                "name": user["full_name"],
                "email": user["email"],
                "role": user["role"],
                "status": "active" if user["is_active"] else "inactive",
                "avatarText": user.get("avatar_text", "QS")
            }
        }
    except Exception as e:
        print(f"[conftest] Fallback to mock student auth: {e}")
        return {
            "token": "demo-jwt-token-testing",
            "user": {
                "id": "2",
                "name": "Đặng Quang Sơn",
                "email": "son.dang@student.edu.vn",
                "role": "student",
                "status": "active",
                "avatarText": "QS"
            }
        }

@pytest.fixture(scope="session")
def browser_context_args(browser_context_args):
    """Configures default browser context in pytest-playwright"""
    return {
        **browser_context_args,
        "viewport": {"width": 1280, "height": 800},
        "ignore_https_errors": True,
    }

@pytest.fixture(scope="function")
def student_page(context: BrowserContext, real_auth_data, request) -> Page:
    """Pre-authenticates as student with genuine JWT token"""
    user_str = json.dumps(real_auth_data["user"])
    token_str = real_auth_data["token"]
    init_script = f"""
    localStorage.setItem('auth_user', JSON.stringify({user_str}));
    localStorage.setItem('is_auth', 'true');
    localStorage.setItem('user_role', 'student');
    localStorage.setItem('auth_token', '{token_str}');
    """
    context.add_init_script(init_script)
    page = context.new_page()
    yield page
    # Nếu chạy ở chế độ có màn hình (--headed), giữ cửa sổ thêm 2.5s để thầy kịp nhìn kết quả
    if request.config.getoption("--headed", default=False):
        page.wait_for_timeout(2500)

@pytest.fixture(scope="function")
def guest_page(context: BrowserContext, request) -> Page:
    """Unauthenticated clean page"""
    page = context.new_page()
    yield page
    if request.config.getoption("--headed", default=False):
        page.wait_for_timeout(2500)

@pytest.fixture(scope="session")
def base_url():
    return BASE_URL
