"""Aplica descripción y temas de metadatos-repos.json a los repos de la cuenta.
Solo cambia esos dos campos; no toca código, ramas ni visibilidad.
Uso: GITHUB_TOKEN=... python scripts/aplicar-metadatos.py [--seco]"""
import json, os, sys, urllib.request, urllib.error

USER = "dojedacifuentes"
TOKEN = os.environ["GITHUB_TOKEN"]
SECO = "--seco" in sys.argv

def api(method, path, body=None):
    req = urllib.request.Request(
        "https://api.github.com" + path, method=method,
        data=None if body is None else json.dumps(body).encode(),
        headers={"Authorization": "Bearer " + TOKEN, "Accept": "application/vnd.github+json",
                 "Content-Type": "application/json"})
    with urllib.request.urlopen(req) as r:
        return json.load(r)

datos = json.load(open(os.path.join(os.path.dirname(__file__), "..", "metadatos-repos.json"), encoding="utf-8"))
datos.pop("_nota", None)
repos, page = [], 1
while True:
    lote = api("GET", f"/user/repos?per_page=100&page={page}&affiliation=owner")
    repos += lote; page += 1
    if len(lote) < 100: break
por_nombre = {r["name"]: r for r in repos}

sin_datos = [r["name"] for r in repos if r["visibility"] == "public" and r["size"] > 0 and r["name"] not in datos and r["name"] != USER]
print("públicos con contenido y sin datos:", sin_datos)
print("en el archivo pero no en GitHub:", [n for n in datos if n not in por_nombre])

ok = err = 0
for nombre, (desc, temas) in datos.items():
    r = por_nombre.get(nombre)
    if not r: continue
    if len(desc or "") > 350: print("descripción larga:", nombre)
    if SECO:
        continue
    try:
        if desc is not None and desc != r["description"]:
            api("PATCH", f"/repos/{USER}/{nombre}", {"description": desc})
        api("PUT", f"/repos/{USER}/{nombre}/topics", {"names": temas})
        ok += 1
    except urllib.error.HTTPError as e:
        err += 1; print("ERROR", nombre, e.code, e.read().decode()[:200])
print(f"listos: {ok} · errores: {err}" + (" (simulación)" if SECO else ""))
