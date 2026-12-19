# Сборка реального мира для 3D-сцены B738 Lab

`tools/build_world.py` превращает открытые геоданные и файлы проекта в компактные
ассеты, которые загружает браузер (`web/world/`).

## Что используется

| Данные | Источник | Лицензия/статус |
|---|---|---|
| Рельеф | [NOAA ETOPO5](https://www.ngdc.noaa.gov/mgg/global/relief/ETOPO5/TOPO/ETOPO5/) — глобальная сетка 5′, 16-битные целые, 18.6 МБ | public domain |
| Карта | [NGA VMAP0](https://gis-lab.info/qa/vmap0.html) в конвертации GIS-Lab (Shapefile по зонам `eur`, `noa`, `soa`, `sas`) | public domain (кроме слоёв границ) |
| Аэропорты | `Airports.txt` в корне проекта | данные проекта |
| ВПП | `rwy.dat` в корне проекта (строки `100 ...`, формат apt.dat) | данные проекта |

## Подготовка сырых данных

Сырые данные в репозиторий не входят. Положите их в `tools/raw/` (или укажите
`--raw DIR`) в таком виде:

```
tools/raw/
  ETOPO5.DAT
  zones/
    eur/  noa/  soa/  sas/     # распакованные .shp/.shx/.dbf из архивов GIS-Lab
```

1. `ETOPO5.DAT`:
   `https://www.ngdc.noaa.gov/mgg/global/relief/ETOPO5/TOPO/ETOPO5/ETOPO5.DAT`
2. Архивы VMAP0 (Shapefile): `https://gis-lab.info/data/vmap0/eur.7z`,
   `noa.7z`, `soa.7z`, `sas.7z`. Из каждого нужны только слои, перечисленные
   в `LAYERS` в начале `build_world.py` (`bnd-ocean-a`, `veg-*`, `phys-land-ice-a`,
   `hydro-inland-water-a`, `hydro-water-course-l`, `pop-built-up-a`,
   `bnd-political-boundary-l`, `trans-road-l`) — можно распаковать архивы целиком
   или выборочно (`py7zr`).

## Запуск

```powershell
python -m pip install -r tools/requirements.txt
python tools/build_world.py --raw tools/raw --out web/world
```

Полезные ключи: `--skip-dem`, `--skip-vmap`, `--skip-ap`, `--zones eur`,
`--tiles 21_14` (отладка: собрать только один 10-градусный тайл).

## Что получается в `web/world/`

| Файл | Размер | Описание |
|---|---|---|
| `meta.json` | ~2 КБ | параметры сеток, старт (UUEE, ВПП 24C), карта слоёв |
| `dem.bin.gz` | ~1.0 МБ | ETOPO5 5′ (4320×2160), uint8 × 30 м (0…7650 м), море/низины = 0 |
| `airports.json.gz` | ~0.37 МБ | 17 158 аэропортов из `Airports.txt`: `[icao, name, lat, lon, elev_m]` |
| `runways.json.gz` | ~1.1 МБ | 37 906 ВПП из `rwy.dat` |
| `vmap0/v_XX_YY.bin.gz` | ~26 МБ | 648 тайлов 10°×10°, слои VMAP0 (varint-дельты, gzip) |

Стартовая точка вычисляется из `rwy.dat`: порог ВПП `24C` в UUEE
(55.9780222, 37.4418861), истинный курс 255.07°. Магнитный курс 24C (243°)
берётся из R-записи `Airports.txt`, оттуда же склонение `mag_var_deg = +12.07°`
(поля `magnetic_heading_deg`, `mag_var_deg` в `meta.json`). Высота аэродрома
берётся из `Airports.txt` (630 ft = 192 м).

Сервер b738lab-web при старте/сбросе сценария задаёт в JSBSim курс 90°
(`ic/psi-true-deg=90`). Фронтенд (`web/app.js`) после загрузки мира и после
каждого сброса выставляет `ic/psi-true-deg/rad` = 255.07° (4.451888 рад) и
вызывает действие `runIC`; `attitude/psi-rad` в дереве свойств становится
`4.4519`, а приборы (`web/instruments.js`) вычитают склонение и показывают
магнитный курс 243°.

### Формат векторного тайла VMAP0

`V0` (2 байта), версия `1` (u8), число слоёв (u8). Далее для каждого слоя:
`layer_id` (u8), `feature_count` (varint), затем фичи. Фича — список частей
(колец для полигонов, полилиний для линий): `part_count` (varint), для каждой
части `point_count` (varint), первая точка `x`, `y` (varint, абсолютные),
остальные — `zigzag(dx)`, `zigzag(dy)` (varint). Координаты квантованы в
0.001° (часть слоёв — в 0.002°) относительно `(lon0 - 0.05, lat0 - 0.05)`
тайла. Полигоны рисуются правилом even-odd (кольца с дырами хранятся вместе).

Слои: 1 ocean, 2 cropland, 3 grassland, 4 tree, 5 tundra, 6 swamp, 7 ice,
8 water (озёра/водоёмы), 9 urban, 10 river, 11 border, 12 road.

### Порог «выравнивания» аэродромов

В `web/world.js` вокруг каждого аэропорта из `Airports.txt` рельеф плавно
подтягивается к высоте аэропорта (ядро 8 км, переход до 22 км). Это нужно,
чтобы ВПП не проваливались в крупный DEM и не торчали из него.
