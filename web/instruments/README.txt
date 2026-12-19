Приборы Boeing 737-800 — из архива пользователя cptinbd.zip (extrino-glass-cockpit, docs/vendor/).
Файлы: pfd.svg, nd.svg, eng-primary.svg, eng-secondary.svg, sys.svg, src/*.js (логика как в архиве),
logic.js (сгенерирован tools/build_instruments.py), ../instruments.js (адаптер телеметрии, в корне web/).

Изменения в копиях SVG (делает tools/import_instruments.py):
  - удалены <image> отладочных подложек (в архиве их нет — были 404);
  - скрыт слой devHelper (у ND был видим: красные направляющие);
  - x1="" y1="" x2="" y2="" -> 0 (ошибки парсера SVG);
  - к 'DreamAero737' добавлены запасные шрифты ('Arial Narrow', Arial, sans-serif);
  - в eng-primary.svg добавлен <g id="paused" style="display:none"> (его ждёт eng.js).

Шрифт DreamAero737: web/instruments/fonts/DreamAero737.ttf (docs/vendor/DreamAero737-Regular.ttf).
@font-face вставлен в каждый SVG (id="b738-font", url относительный к документу SVG).
PFD (pfd.svg + src/pfd.js) показывается на вкладке «Полёт»; здесь (вкладка «Приборы 737») —
ND, eng-primary, eng-secondary, sys.

Пересборка: python3 tools/import_instruments.py && python3 tools/build_instruments.py
