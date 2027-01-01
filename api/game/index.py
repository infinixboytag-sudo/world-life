"""Services Python de WORLD LIFE (FastAPI, déployé comme fonction Vercel).
Étape 12 du cahier : seul le point de santé existe pour l'instant. Les missions, l'économie et la carrière
restent en TypeScript (game/*.ts) jusqu'à leur portage, qui sera testé ici avant toute bascule."""
from fastapi import FastAPI
from pydantic import BaseModel

APP_VERSION = "0.3.0"

app = FastAPI(title="WORLD LIFE services", version=APP_VERSION)


class Health(BaseModel):
    status: str
    version: str


@app.get("/api/game/health", response_model=Health)
def health() -> Health:
    return Health(status="ok", version=APP_VERSION)
