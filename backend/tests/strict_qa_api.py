import json
import os
import urllib.request
import urllib.error
import uuid

API_BASE = os.environ.get("QA_API_BASE", "http://localhost:8000/api/v1")
STUDENT_EMAIL = "son.dang@student.edu.vn"
STUDENT_PASS = "Student@123"
ADMIN_EMAIL = "admin@system.edu.vn"
ADMIN_PASS = "Admin@123"


def req(path: str, method: str = "GET", body: dict | None = None, token: str | None = None, raw_bytes: bytes | None = None, content_type: str = "application/json"):
    url = f"{API_BASE}{path}"
    data = raw_bytes if raw_bytes is not None else (json.dumps(body).encode("utf-8") if body is not None else None)
    headers = {}
    if data is not None:
        headers["Content-Type"] = content_type
    if token:
        headers["Authorization"] = f"Bearer {token}"
    r = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(r, timeout=15) as resp:
            return resp.status, resp.read().decode("utf-8", errors="replace")
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode("utf-8", errors="replace")
    except Exception as e:
        return 0, str(e)


def multipart_upload(path: str, token: str, filename: str, file_bytes: bytes, mime: str, title: str = "QA Test", scenario: str = "do_an"):
    boundary = f"----WebKitFormBoundary{uuid.uuid4().hex[:12]}"
    parts = []
    for k, v in [("title", title), ("scenario", scenario)]:
        parts.append(f"--{boundary}\r\nContent-Disposition: form-data; name=\"{k}\"\r\n\r\n{v}\r\n".encode("utf-8"))
    parts.append(
        f"--{boundary}\r\nContent-Disposition: form-data; name=\"file\"; filename=\"{filename}\"\r\nContent-Type: {mime}\r\n\r\n".encode("utf-8")
        + file_bytes
        + b"\r\n"
    )
    parts.append(f"--{boundary}--\r\n".encode("utf-8"))
    body = b"".join(parts)
    return req(path, method="POST", token=token, raw_bytes=body, content_type=f"multipart/form-data; boundary={boundary}")


def login(email: str, password: str) -> str:
    st, txt = req("/auth/login", "POST", {"email": email, "password": password})
    assert st == 200, f"Login failed ({st}): {txt}"
    return json.loads(txt)["access_token"]


def main():
    results = []

    def check(tc_id: str, desc: str, fn):
        try:
            detail = fn() or ""
            results.append((tc_id, "PASS", desc, detail))
            print(f"[PASS] {tc_id}: {desc}" + (f" ({detail})" if detail else ""))
        except Exception as exc:
            results.append((tc_id, "FAIL", desc, str(exc)))
            print(f"[FAIL] {tc_id}: {desc} — {exc}")

    stu_tok = login(STUDENT_EMAIL, STUDENT_PASS)
    adm_tok = login(ADMIN_EMAIL, ADMIN_PASS)

    # 1. Unauthenticated 401 checks
    def tc_sec_01():
        for ep in ["/auth/me", "/presentations/history", "/presentations/dashboard-stats", "/admin/kpis", "/admin/users", "/admin/logs", "/admin/config", "/admin/system-status"]:
            st, _ = req(ep)
            assert st in (401, 403), f"{ep} returned {st} without token"
        return "8/8 endpoints return 401/403"

    check("TC_API_SEC_01", "Unauthenticated requests rejected (401/403)", tc_sec_01)

    # 2. Student RBAC on Admin endpoints -> 403
    def tc_sec_02():
        for ep in ["/admin/kpis", "/admin/users", "/admin/logs", "/admin/config", "/admin/system-status"]:
            st, _ = req(ep, token=stu_tok)
            assert st == 403, f"Student accessing {ep} returned {st}, expected 403"
        st_patch, _ = req("/admin/users/usr_2/status", "PATCH", {"status": "banned"}, token=stu_tok)
        assert st_patch == 403, f"Student PATCH user status returned {st_patch}"
        return "6/6 admin routes return 403 for student"

    check("TC_API_SEC_02", "RBAC blocks Student from all Admin endpoints (403)", tc_sec_02)

    # 3. Non-existent / IDOR presentation report -> 404
    def tc_sec_03():
        st, _ = req("/presentations/999999/report", token=stu_tok)
        assert st in (403, 404), f"Expected 403/404 for report 999999, got {st}"
        st2, _ = req("/presentations/999999/status", token=stu_tok)
        assert st2 in (403, 404), f"Expected 403/404 for status 999999, got {st2}"
        return f"report={st}, status={st2}"

    check("TC_API_SEC_03", "Non-existent presentation ID returns 404 (not 500)", tc_sec_03)

    # 4. Invalid upload file (.txt disguised or plain .txt) -> 400/415/422
    def tc_edge_01():
        st, txt = multipart_upload("/presentations/upload", stu_tok, "malware.txt", b"hello world", "text/plain")
        assert st in (400, 415, 422), f"Expected rejection for .txt upload, got {st}: {txt[:150]}"
        return f"HTTP {st}"

    check("TC_API_EDGE_01", "Upload rejects non-video .txt file", tc_edge_01)

    # 5. Admin search SQLi / special chars -> 200 safely
    def tc_edge_02():
        for q in ["'%20OR%201=1--", "<script>alert(1)</script>", "%25%25"]:
            st, _ = req(f"/admin/users?search={q}", token=adm_tok)
            assert st == 200, f"Admin search '{q}' crashed with HTTP {st}"
        return "3/3 special payloads handled safely (HTTP 200)"

    check("TC_API_EDGE_02", "Admin user search handles SQLi/XSS payloads safely", tc_edge_02)

    # 6. Admin cannot ban themselves (usr_1) -> 400
    def tc_edge_03():
        st, txt = req("/admin/users/usr_1/status", "PATCH", {"status": "banned"}, token=adm_tok)
        assert st == 400, f"Expected 400 self-ban guard, got {st}: {txt[:150]}"
        return f"HTTP {st}"

    check("TC_API_EDGE_03", "Admin self-ban guard returns 400 Bad Request", tc_edge_03)

    # 7. Student upload with invalid scenario value -> check handling
    def tc_edge_04():
        st, txt = multipart_upload("/presentations/upload", stu_tok, "test.mp4", b"\x00\x00\x00\x18ftypmp42", "video/mp4", scenario="invalid_ctx")
        # Report exact status (422 or 400 expected if strict, 202 if defaulted)
        assert st in (202, 400, 422), f"Unexpected server error {st}: {txt[:150]}"
        return f"HTTP {st} ({txt[:100]})"

    check("TC_API_EDGE_04", "Upload checks invalid scenario & tiny/corrupt MP4 handling", tc_edge_04)

    out_path = os.path.join(os.path.dirname(__file__), "strict_qa_api_results.json")
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump([{"id": r[0], "status": r[1], "desc": r[2], "detail": r[3]} for r in results], f, ensure_ascii=False, indent=2)
    passed = sum(1 for r in results if r[1] == "PASS")
    print(f"\nStrict QA API Summary: {passed}/{len(results)} passed")


if __name__ == "__main__":
    main()
