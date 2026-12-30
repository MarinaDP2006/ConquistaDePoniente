# Música

Diez composiciones instrumentales originales, escritas nota a nota en `partituras.py` y tocadas con notas grabadas de una orquesta de verdad: [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE), de Versilian Studios, de dominio público (CC0 1.0). No hay voces, ni melodías ajenas, ni música generada por terceros.

Los MP3 que usa el juego están en `src/cliente/public/music`. Para volver a hacerlos, con sus másteres WAV de 24 bits (unos 300 MB, por eso no van en el repositorio):

```
git clone --depth 1 https://github.com/sgossner/VSCO-2-CE vsco-2-ce     # 3 GB
python -m venv v && v/bin/pip install numpy scipy soundfile pyloudnorm
export VSCO=$PWD/vsco-2-ce
v/bin/python herramientas/musica/afina.py                               # mide el tono de cada grabación
SALIDA=src/cliente/public/music MAESTROS=maestros v/bin/python herramientas/musica/componer.py [nombre…]
```

- `partituras.py`: las obras. Compás, modo y forma distintos en cada una.
- `orquesta.py`: elige la grabación de cada nota, la coloca en la sala y mezcla.
- `componer.py`: cierra el bucle (lo que resuena al final se oye al empezar), iguala a −18 LUFS y codifica a 320 kb/s.
- `afinado.py`: comprueba que cada instrumento suena en las notas escritas.

Prueba en el juego: `npm run build && npm run prueba:musica`.
