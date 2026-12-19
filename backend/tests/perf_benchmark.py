import json
import os
import statistics
import time
import urllib.request
import urllib.error
from concurrent.futures import ThreadPoolExecutor, as_completed

API_BASE = os.environ.get("PERF_API_BASE", "http://localhost:8000/api/v1")
HEALTH_URL = os.environ.get("PERF_HEALTH_URL", "http://localhost:8000/health")
STUDENT_EMAIL = os.environ.get("PERF_STUDENT_EMAIL", "son.dang@student.edu.vn")
STUDENT_PASS = os.environ.get("PERF_STUDENT_PASS", "Student@123")
ADMIN_EMAIL = os.environ.get("PERF_ADMIN_EMAIL", "admin@system.edu.vn")
ADMIN_PASS = os.environ.get("PERF_ADMIN_PASS", "Admin@123")


def http_req(url: str, method: str = "GET", body: dict | None = None, token: str | None = None):
    data = json.dumps(body).encode("utf-8") if body is not None else None
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    t0 = time.perf_counter()
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            _ = resp.read()
            dt = (time.perf_counter() - t0) * 1000.0
            return resp.status, dt, None
    except urllib.error.HTTPError as e:
        dt = (time.perf_counter() - t0) * 1000.0
        return e.code, dt, str(e)
    except Exception as e:
        dt = (time.perf_counter() - t0) * 1000.0
        return 0, dt, str(e)


def login_token(email: str, password: str) -> str:
    data = json.dumps({"email": email, "password": password}).encode("utf-8")
    req = urllib.request.Request(
        f"{API_BASE}/auth/login",
        data=data,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=15) as resp:
        payload = json.loads(resp.read().decode("utf-8"))
        return payload["access_token"]


def percentile(sorted_vals: list[float], pct: float) -> float:
    if not sorted_vals:
        return 0.0
    idx = min(len(sorted_vals) - 1, max(0, int(round((pct / 100.0) * (len(sorted_vals) - 1)))))
    return sorted_vals[idx]


def bench_endpoint(name: str, url: str, token: str | None = None, iterations: int = 20):
    latencies = []
    errors = 0
    for _ in range(iterations):
        status, dt, _ = http_req(url, token=token)
        if 200 <= status < 300:
            latencies.append(dt)
        else:
            errors += 1
    lat_sorted = sorted(latencies)
    mean_ms = statistics.mean(lat_sorted) if lat_sorted else 0.0
    p50 = percentile(lat_sorted, 50)
    p95 = percentile(lat_sorted, 95)
    max_ms = max(lat_sorted) if lat_sorted else 0.0
    print(f"[SEQ] {name:30s} | n={iterations} | err={errors} | mean={mean_ms:6.1f}ms | p50={p50:6.1f}ms | p95={p95:6.1f}ms | max={max_ms:6.1f}ms")
    return {
        "name": name,
        "iterations": iterations,
        "errors": errors,
        "mean_ms": round(mean_ms, 2),
        "p50_ms": round(p50, 2),
        "p95_ms": round(p95, 2),
        "max_ms": round(max_ms, 2),
    }


def bench_concurrent(name: str, url: str, token: str | None, concurrency: int = 10, total_requests: int = 50):
    latencies = []
    errors = 0
    t_start = time.perf_counter()
    with ThreadPoolExecutor(max_workers=concurrency) as pool:
        futs = [pool.submit(http_req, url, "GET", None, token) for _ in range(total_requests)]
        for fut in as_completed(futs):
            status, dt, _ = fut.result()
            if 200 <= status < 300:
                latencies.append(dt)
            else:
                errors += 1
    wall_s = time.perf_counter() - t_start
    lat_sorted = sorted(latencies)
    rps = total_requests / wall_s if wall_s > 0 else 0.0
    p50 = percentile(lat_sorted, 50)
    p95 = percentile(lat_sorted, 95)
    max_ms = max(lat_sorted) if lat_sorted else 0.0
    print(f"[LOAD c={concurrency:2d}] {name:24s} | n={total_requests} | err={errors} | rps={rps:5.1f} req/s | p50={p50:6.1f}ms | p95={p95:6.1f}ms | max={max_ms:6.1f}ms")
    return {
        "name": name,
        "concurrency": concurrency,
        "total_requests": total_requests,
        "errors": errors,
        "rps": round(rps, 2),
        "p50_ms": round(p50, 2),
        "p95_ms": round(p95, 2),
        "max_ms": round(max_ms, 2),
    }


def main():
    stu_token = login_token(STUDENT_EMAIL, STUDENT_PASS)
    adm_token = login_token(ADMIN_EMAIL, ADMIN_PASS)

    seq_results = [
        bench_endpoint("GET /health", HEALTH_URL, iterations=20),
        bench_endpoint("GET /auth/me (Student)", f"{API_BASE}/auth/me", token=stu_token, iterations=20),
        bench_endpoint("GET /presentations/dashboard-stats", f"{API_BASE}/presentations/dashboard-stats", token=stu_token, iterations=20),
        bench_endpoint("GET /presentations/history", f"{API_BASE}/presentations/history", token=stu_token, iterations=20),
        bench_endpoint("GET /admin/kpis", f"{API_BASE}/admin/kpis", token=adm_token, iterations=20),
        bench_endpoint("GET /admin/users", f"{API_BASE}/admin/users", token=adm_token, iterations=20),
        bench_endpoint("GET /admin/system-status", f"{API_BASE}/admin/system-status", token=adm_token, iterations=20),
        bench_endpoint("GET /admin/logs", f"{API_BASE}/admin/logs?limit=50", token=adm_token, iterations=20),
    ]

    load_results = [
        bench_concurrent("Student Dashboard", f"{API_BASE}/presentations/dashboard-stats", stu_token, concurrency=10, total_requests=50),
        bench_concurrent("Student History", f"{API_BASE}/presentations/history", stu_token, concurrency=10, total_requests=50),
        bench_concurrent("Admin KPIs", f"{API_BASE}/admin/kpis", adm_token, concurrency=10, total_requests=50),
        bench_concurrent("Admin System Status", f"{API_BASE}/admin/system-status", adm_token, concurrency=10, total_requests=50),
    ]

    out_path = os.path.join(os.path.dirname(__file__), "perf_results.json")
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump({"sequential": seq_results, "concurrent_load": load_results}, f, ensure_ascii=False, indent=2)
    print("Saved performance results to", out_path)


if __name__ == "__main__":
    main()
