import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "api" / "game"))
from fastapi.testclient import TestClient
from index import app, APP_VERSION  # noqa: E402

client = TestClient(app)


def test_health_ok():
    r = client.get("/api/game/health")
    assert r.status_code == 200
    assert r.json() == {"status": "ok", "version": APP_VERSION}


def test_unknown_route_404():
    assert client.get("/api/game/nope").status_code == 404
