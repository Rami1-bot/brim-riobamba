"""Paso 1. Descarga ERA5-Land y ERA5 hora a hora en el punto del colegio.

Necesita una cuenta gratuita en https://cds.climate.copernicus.eu y el archivo ~/.cdsapirc
con tu clave (instrucciones: https://cds.climate.copernicus.eu/how-to-api).
También hay que aceptar la licencia de cada dataset en su página web (botón "Accept").

Uso:  python 01_descargar_era5.py
"""
import zipfile
import cdsapi
import config as c

DATASETS = {
    "era5land": "reanalysis-era5-land-timeseries",
    "era5": "reanalysis-era5-single-levels-timeseries",
}


def descargar(nombre, dataset):
    c.ERA5_CRUDO.mkdir(exist_ok=True)
    destino = c.ERA5_CRUDO / f"{nombre}.zip"
    if destino.exists():
        print(f"{destino.name} ya existe, no lo vuelvo a bajar")
        return destino
    pedido = {
        "variable": ["total_precipitation", "2m_temperature"],
        "location": {"latitude": c.LAT, "longitude": c.LON},
        "date": [f"{c.INICIO}/{c.FIN}"],
        "data_format": "csv",
    }
    print(f"Pidiendo {dataset} ... (puede tardar unos minutos)")
    cdsapi.Client().retrieve(dataset, pedido).download(str(destino))
    return destino


def extraer(nombre, archivo):
    """El CDS entrega un .zip con un CSV por variable (lluvia, temperatura): los une por hora."""
    import pandas as pd
    salida = c.ERA5_CRUDO / f"{nombre}.csv"
    if not zipfile.is_zipfile(archivo):
        salida.write_bytes(archivo.read_bytes())
        return
    with zipfile.ZipFile(archivo) as z:
        partes = [pd.read_csv(z.open(n)) for n in z.namelist() if n.endswith(".csv")]
        print(f"{nombre}: {len(partes)} archivos en el zip:", z.namelist())
    df = partes[0]
    for p in partes[1:]:
        tiempo = [k for k in p.columns if k.lower() in ("valid_time", "time", "date")][0]
        nuevas = [k for k in p.columns if k not in df.columns or k == tiempo]
        df = df.merge(p[nuevas], on=tiempo, how="outer")
    df.to_csv(salida, index=False)
    print(f"Listo: {salida} · columnas {list(df.columns)} · {len(df)} horas")


if __name__ == "__main__":
    for nombre, dataset in DATASETS.items():
        extraer(nombre, descargar(nombre, dataset))
