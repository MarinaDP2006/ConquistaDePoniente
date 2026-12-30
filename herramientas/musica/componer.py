"""Toca, cierra en bucle, iguala y codifica. Uso: python componer.py [nombre…] · SALIDA=carpeta de los MP3 · MAESTROS=carpeta de los WAV"""
import os, subprocess, sys; from concurrent.futures import ProcessPoolExecutor
import numpy as np, soundfile as sf
from orquesta import SR, allana, termina; from partituras import TODAS
SAL = os.environ.get('SALIDA', 'salida'); MAE = os.environ.get('MAESTROS', 'maestros')
def una(k):
    m, fin = TODAS[k]().toca(); n = round(fin * SR); b = m[:n].copy(); cola = m[n:]; b[:len(cola)] += cola  # lo que resuena al final se oye al volver a empezar: así no hay costura
    g = termina(allana(b))  # el limitador también da la vuelta entera
    for d in (SAL, MAE): os.makedirs(os.path.dirname(f'{d}/{k}'), exist_ok=True)
    sf.write(f'{MAE}/{k}.wav', g, SR, subtype='PCM_24')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{MAE}/{k}.wav', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '320k', '-ar', '44100', '-ac', '2', '-metadata', f'title={TITULOS[k]}', '-metadata', 'album=Conquista de Poniente', '-id3v2_version', '3', f'{SAL}/{k}.mp3'], check=True)
    return f'{k}: {n / SR:.3f} s ({n} muestras)'
TITULOS = {'menu-principal': 'Menú principal', 'casas/targaryen': 'El legado del dragón', 'casas/stark': 'El invierno no olvida', 'casas/lannister': 'El precio del oro', 'casas/baratheon': 'La furia de la tormenta', 'casas/tyrell': 'Bajo la rosa dorada', 'casas/martell': 'El sol nunca se arrodilla', 'casas/greyjoy': 'Nacidos del hierro y el mar', 'casas/arryn': 'Donde reinan las alturas', 'casas/tully': 'El juramento de las aguas'}
if __name__ == '__main__':
    L = [k for k in TODAS if not sys.argv[1:] or any(a in k for a in sys.argv[1:])]
    with ProcessPoolExecutor(int(os.environ.get('MANOS', 3))) as ex:
        for r in ex.map(una, L): print(r, flush=True)
