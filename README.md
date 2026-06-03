# Trading View Personal

App web estatica para ver velas en tiempo real con Binance y Bybit usando la libreria publica de TradingView.

## Como abrir

Abre `index.html` en el navegador. No requiere API keys porque usa endpoints publicos de mercado.

## Fuentes usadas

- TradingView Lightweight Charts: libreria open-source mantenida por TradingView, Apache 2.0.
- Binance Spot WebSocket Streams: klines, trades y endpoint REST de klines.
- Bybit V5 WebSocket/REST: klines y public trades.

## Notas tecnicas

- Binance Spot soporta `1s` nativo. Timeframes como `5s`, `15s` y `30s` se agregan localmente desde `1s`.
- Bybit no publica klines de segundos; para segundos se construyen velas locales desde `publicTrade`.
- Renko no es un tipo nativo de Lightweight Charts: se calcula localmente desde las velas recibidas y se dibuja como serie de velas.
- Para precision operativa, compara siempre con la latencia mostrada y con la disponibilidad de cada exchange. Esta app no envia ordenes.
