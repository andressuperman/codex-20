const TIMEFRAMES = [
  { key: "1s", label: "1s", seconds: 1 },
  { key: "5s", label: "5s", seconds: 5 },
  { key: "15s", label: "15s", seconds: 15 },
  { key: "30s", label: "30s", seconds: 30 },
  { key: "1m", label: "1m", seconds: 60 },
  { key: "3m", label: "3m", seconds: 180 },
  { key: "5m", label: "5m", seconds: 300 },
  { key: "15m", label: "15m", seconds: 900 },
  { key: "30m", label: "30m", seconds: 1800 },
  { key: "1h", label: "1h", seconds: 3600 },
  { key: "2h", label: "2h", seconds: 7200 },
  { key: "4h", label: "4h", seconds: 14400 },
  { key: "6h", label: "6h", seconds: 21600 },
  { key: "8h", label: "8h", seconds: 28800 },
  { key: "12h", label: "12h", seconds: 43200 },
  { key: "1d", label: "1D", seconds: 86400 },
  { key: "3d", label: "3D", seconds: 259200 },
  { key: "1w", label: "1W", seconds: 604800 },
  { key: "1M", label: "1M", seconds: null },
];

const BINANCE_NATIVE_SPOT = new Set([
  "1s",
  "1m",
  "3m",
  "5m",
  "15m",
  "30m",
  "1h",
  "2h",
  "4h",
  "6h",
  "8h",
  "12h",
  "1d",
  "3d",
  "1w",
  "1M",
]);

const BINANCE_NATIVE_FUTURES = new Set([
  "1m",
  "3m",
  "5m",
  "15m",
  "30m",
  "1h",
  "2h",
  "4h",
  "6h",
  "8h",
  "12h",
  "1d",
  "3d",
  "1w",
  "1M",
]);

const BYBIT_NATIVE = new Map([
  ["1m", "1"],
  ["3m", "3"],
  ["5m", "5"],
  ["15m", "15"],
  ["30m", "30"],
  ["1h", "60"],
  ["2h", "120"],
  ["4h", "240"],
  ["6h", "360"],
  ["12h", "720"],
  ["1d", "D"],
  ["1w", "W"],
  ["1M", "M"],
]);

const DEFAULT_WATCHLIST = [
  { symbol: "HBARUSDT", exchange: "bybit", market: "futures" },
  { symbol: "BTCUSDT", exchange: "binance", market: "spot" },
  { symbol: "ETHUSDT", exchange: "binance", market: "spot" },
  { symbol: "INJUSDT", exchange: "bybit", market: "futures" },
  { symbol: "JUPUSDT", exchange: "bybit", market: "spot" },
  { symbol: "SUIUSDT", exchange: "binance", market: "spot" },
  { symbol: "SOLUSDT", exchange: "bybit", market: "futures" },
];

const els = {
  chart: document.querySelector("#chart"),
  exchange: document.querySelector("#exchange"),
  market: document.querySelector("#market"),
  symbol: document.querySelector("#symbol"),
  timeframes: document.querySelector("#timeframes"),
  modeCandles: document.querySelector("#modeCandles"),
  modeRenko: document.querySelector("#modeRenko"),
  renkoSize: document.querySelector("#renkoSize"),
  renkoAuto: document.querySelector("#renkoAuto"),
  connect: document.querySelector("#connect"),
  disconnect: document.querySelector("#disconnect"),
  connectionPill: document.querySelector("#connectionPill"),
  connectionText: document.querySelector("#connectionText"),
  lastPrice: document.querySelector("#lastPrice"),
  lastVolume: document.querySelector("#lastVolume"),
  sourceInfo: document.querySelector("#sourceInfo"),
  latency: document.querySelector("#latency"),
  chartSymbolTitle: document.querySelector("#chartSymbolTitle"),
  statOpen: document.querySelector("#statOpen"),
  statHigh: document.querySelector("#statHigh"),
  statLow: document.querySelector("#statLow"),
  statChange: document.querySelector("#statChange"),
  sellPrice: document.querySelector("#sellPrice"),
  buyPrice: document.querySelector("#buyPrice"),
  detailPrice: document.querySelector("#detailPrice"),
  detailChange: document.querySelector("#detailChange"),
  detailVolume: document.querySelector("#detailVolume"),
  detailMode: document.querySelector("#detailMode"),
  assetName: document.querySelector("#assetName"),
  clock: document.querySelector("#clock"),
  toggleAssets: document.querySelector("#toggleAssets"),
  assetSearchPanel: document.querySelector("#assetSearchPanel"),
  assetSearch: document.querySelector("#assetSearch"),
  assetResults: document.querySelector("#assetResults"),
  assetCount: document.querySelector("#assetCount"),
  watchItems: document.querySelector("#watchItems"),
};

let chart;
let priceSeries;
let volumeSeries;
let resizeObserver;
let ws;
let heartbeat;
let reconnectTimer;
let currentTf = "4h";
let chartMode = "candles";
let sourceCandles = [];
let renderedCandles = [];
let syntheticCandle = null;
let runId = 0;
let watchlist = loadWatchlist();
let allMarkets = [];
let shouldFitChart = true;

function init() {
  renderTimeframeButtons();
  renderWatchlist();
  createChart();
  bindEvents();
  loadMarkets();
  connect();
}

function createChart() {
  const lc = window.LightweightCharts;
  chart = lc.createChart(els.chart, {
    layout: {
      background: { color: "#111418" },
      textColor: "#bec5cf",
      attributionLogo: true,
    },
    grid: {
      vertLines: { color: "#171b20" },
      horzLines: { color: "#171b20" },
    },
    rightPriceScale: {
      borderColor: "#2b2f36",
      scaleMargins: { top: 0.08, bottom: 0.22 },
    },
    timeScale: {
      borderColor: "#2b2f36",
      timeVisible: true,
      secondsVisible: true,
    },
    crosshair: {
      mode: lc.CrosshairMode.Normal,
    },
  });

  priceSeries = addCandlestickSeries();
  volumeSeries = addHistogramSeries();

  resizeObserver = new ResizeObserver(() => {
    chart.applyOptions({
      width: els.chart.clientWidth,
      height: els.chart.clientHeight,
    });
  });
  resizeObserver.observe(els.chart);
}

function addCandlestickSeries() {
  const options = {
    upColor: "#2fd27c",
    downColor: "#ff5d6c",
    wickUpColor: "#2fd27c",
    wickDownColor: "#ff5d6c",
    borderVisible: false,
  };
  if (chart.addSeries && window.LightweightCharts.CandlestickSeries) {
    return chart.addSeries(window.LightweightCharts.CandlestickSeries, options);
  }
  return chart.addCandlestickSeries(options);
}

function addHistogramSeries() {
  const options = {
    priceFormat: { type: "volume" },
    priceScaleId: "volume",
    color: "#5aa7ff",
  };
  const series =
    chart.addSeries && window.LightweightCharts.HistogramSeries
      ? chart.addSeries(window.LightweightCharts.HistogramSeries, options)
      : chart.addHistogramSeries(options);
  chart.priceScale("volume").applyOptions({
    visible: false,
    scaleMargins: { top: 0.82, bottom: 0 },
  });
  return series;
}

function bindEvents() {
  els.connect.addEventListener("click", connect);
  els.disconnect.addEventListener("click", disconnect);
  els.exchange.addEventListener("change", connect);
  els.market.addEventListener("change", connect);
  els.symbol.addEventListener("keydown", (event) => {
    if (event.key === "Enter") connect();
  });
  els.modeCandles.addEventListener("click", () => setMode("candles"));
  els.modeRenko.addEventListener("click", () => setMode("renko"));
  els.renkoAuto.addEventListener("click", () => {
    els.renkoSize.value = "auto";
    render();
  });
  els.renkoSize.addEventListener("change", render);
  els.toggleAssets.addEventListener("click", () => {
    els.assetSearchPanel.classList.toggle("open");
    if (els.assetSearchPanel.classList.contains("open")) {
      els.assetSearch.focus();
      renderAssetResults();
    }
  });
  els.assetSearch.addEventListener("input", renderAssetResults);
  els.assetResults.addEventListener("click", (event) => {
    const button = event.target.closest(".asset-result");
    if (!button) return;
    addToWatchlist({
      symbol: button.dataset.symbol,
      exchange: button.dataset.exchange,
      market: button.dataset.market,
    });
  });
  els.watchItems.addEventListener("click", (event) => {
    const row = event.target.closest(".watch-row[data-symbol]");
    if (!row) return;
    if (event.target.closest("[data-remove]")) {
      removeFromWatchlist(row.dataset.symbol, row.dataset.exchange, row.dataset.market);
      return;
    }
    els.symbol.value = row.dataset.symbol;
    els.exchange.value = row.dataset.exchange;
    els.market.value = row.dataset.market;
    connect();
  });
}

function renderTimeframeButtons() {
  els.timeframes.innerHTML = "";
  TIMEFRAMES.forEach((tf) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = tf.label;
    button.className = tf.key === currentTf ? "active" : "";
    button.addEventListener("click", () => {
      currentTf = tf.key;
      [...els.timeframes.children].forEach((node) => node.classList.remove("active"));
      button.classList.add("active");
      connect();
    });
    els.timeframes.appendChild(button);
  });
}

function loadWatchlist() {
  const allowedExchanges = new Set(["binance", "bybit"]);
  const allowedMarkets = new Set(["spot", "futures"]);
  try {
    const stored = JSON.parse(localStorage.getItem("personal-tv-watchlist") || "[]");
    if (!Array.isArray(stored)) return DEFAULT_WATCHLIST;
    const cleaned = stored
      .filter(
        (item) =>
          item &&
          allowedExchanges.has(item.exchange) &&
          allowedMarkets.has(item.market) &&
          typeof item.symbol === "string",
      )
      .map((item) => ({
        symbol: item.symbol.toUpperCase().replace(/[^A-Z0-9]/g, ""),
        exchange: item.exchange,
        market: item.market,
      }))
      .filter((item) => item.symbol.endsWith("USDT"));
    return cleaned.length ? cleaned : DEFAULT_WATCHLIST;
  } catch {
    return DEFAULT_WATCHLIST;
  }
}

function saveWatchlist() {
  localStorage.setItem("personal-tv-watchlist", JSON.stringify(watchlist));
}

function watchKey(asset) {
  return `${asset.exchange}:${asset.market}:${asset.symbol}`;
}

function renderWatchlist() {
  els.watchItems.innerHTML = "";
  watchlist.forEach((asset) => {
    const row = document.createElement("button");
    row.className = "watch-row";
    row.type = "button";
    row.dataset.symbol = asset.symbol;
    row.dataset.exchange = asset.exchange;
    row.dataset.market = asset.market;
    row.innerHTML = `
      <span>${formatAssetLabel(asset)}</span>
      <strong>--</strong>
      <em>--</em>
      <small data-remove title="Eliminar">x</small>
    `;
    els.watchItems.appendChild(row);
  });
  updateInstrumentLabels(getSettings());
}

function addToWatchlist(asset) {
  if (watchlist.some((item) => watchKey(item) === watchKey(asset))) return;
  watchlist.unshift(asset);
  saveWatchlist();
  renderWatchlist();
}

function removeFromWatchlist(symbol, exchange, market) {
  watchlist = watchlist.filter(
    (item) => item.symbol !== symbol || item.exchange !== exchange || item.market !== market,
  );
  saveWatchlist();
  renderWatchlist();
}

function formatAssetLabel(asset) {
  const suffix = asset.market === "futures" ? ".P" : "";
  return `${asset.symbol}${suffix}`;
}

function renderAssetResults() {
  const query = els.assetSearch.value.trim().toUpperCase();
  const candidates = allMarkets
    .filter((asset) => {
      if (!query) return ["BTCUSDT", "ETHUSDT", "HBARUSDT", "SOLUSDT", "SUIUSDT"].includes(asset.symbol);
      return (
        asset.symbol.includes(query) ||
        asset.exchange.toUpperCase().includes(query) ||
        asset.market.toUpperCase().includes(query)
      );
    })
    .slice(0, 80);

  els.assetResults.innerHTML = "";
  candidates.forEach((asset) => {
    const row = document.createElement("button");
    row.className = "asset-result";
    row.type = "button";
    row.dataset.symbol = asset.symbol;
    row.dataset.exchange = asset.exchange;
    row.dataset.market = asset.market;
    row.innerHTML = `<span>${formatAssetLabel(asset)} · ${asset.exchange.toUpperCase()}</span><em>${asset.market}</em>`;
    els.assetResults.appendChild(row);
  });

  if (!candidates.length) {
    els.assetResults.innerHTML = `<div class="asset-result"><span>Sin resultados</span><em></em></div>`;
  }
}

async function loadMarkets() {
  const loaders = [
    loadBinanceMarkets("spot"),
    loadBinanceMarkets("futures"),
    loadBybitMarkets("spot"),
    loadBybitMarkets("futures"),
  ];
  const settled = await Promise.allSettled(loaders);
  settled.forEach((result) => {
    if (result.status === "rejected") console.warn(result.reason);
  });
  allMarkets = settled.flatMap((result) => (result.status === "fulfilled" ? result.value : []));
  allMarkets.sort((a, b) => a.symbol.localeCompare(b.symbol) || a.exchange.localeCompare(b.exchange));
  const loadedGroups = settled.filter((result) => result.status === "fulfilled" && result.value.length).length;
  els.assetCount.textContent = `${allMarkets.length.toLocaleString("es-PE")} activos · ${loadedGroups}/4 mercados`;
  renderAssetResults();
}

async function loadBinanceMarkets(market) {
  const url =
    market === "spot"
      ? "https://api.binance.com/api/v3/exchangeInfo"
      : "https://fapi.binance.com/fapi/v1/exchangeInfo";
  const payload = await requestJson(url, "Binance markets");
  return payload.symbols
    .filter((item) => item.status === "TRADING" && item.quoteAsset === "USDT")
    .map((item) => ({ symbol: item.symbol, exchange: "binance", market }));
}

async function loadBybitMarkets(market) {
  const category = market === "spot" ? "spot" : "linear";
  const results = [];
  let cursor = "";
  do {
    const url = `https://api.bybit.com/v5/market/instruments-info?category=${category}&limit=1000${cursor ? `&cursor=${cursor}` : ""}`;
    const payload = await requestJson(url, "Bybit markets");
    if (payload.retCode !== 0) throw new Error(payload.retMsg || "Bybit markets error");
    results.push(
      ...payload.result.list
        .filter((item) => item.status === "Trading" && item.quoteCoin === "USDT")
        .map((item) => ({ symbol: item.symbol, exchange: "bybit", market })),
    );
    cursor = payload.result.nextPageCursor || "";
  } while (cursor);
  return results;
}

function setMode(mode) {
  chartMode = mode;
  els.modeCandles.classList.toggle("active", mode === "candles");
  els.modeRenko.classList.toggle("active", mode === "renko");
  els.detailMode.textContent = mode === "renko" ? "Renko" : "Velas";
  render();
}

async function connect() {
  const localRun = ++runId;
  disconnect(false);
  resetState();
  shouldFitChart = true;
  setStatus("Conectando", "idle");

  const settings = getSettings();
  updateInstrumentLabels(settings);

  try {
    const plan = getDataPlan(settings);
    try {
      await loadHistory(settings, plan, localRun);
    } catch (historyError) {
      console.warn(historyError);
      setStatus("Sin historico; conectando", "idle");
    }
    if (localRun !== runId) return;
    openSocket(settings, plan, localRun);
    setStatus("En vivo", "live");
  } catch (error) {
    console.error(error);
    setStatus(error.message || "Error", "error");
  }
}

function disconnect(markStatus = true) {
  window.clearInterval(heartbeat);
  window.clearTimeout(reconnectTimer);
  heartbeat = undefined;
  reconnectTimer = undefined;
  if (ws) {
    ws.onclose = null;
    ws.close();
    ws = undefined;
  }
  if (markStatus) setStatus("Desconectado", "idle");
}

function resetState() {
  sourceCandles = [];
  renderedCandles = [];
  syntheticCandle = null;
  priceSeries.setData([]);
  volumeSeries.setData([]);
  chart.priceScale("right").applyOptions({
    autoScale: true,
    scaleMargins: { top: 0.08, bottom: 0.22 },
  });
  chart.priceScale("volume").applyOptions({
    visible: false,
    autoScale: true,
    scaleMargins: { top: 0.82, bottom: 0 },
  });
  els.lastPrice.textContent = "--";
  els.lastVolume.textContent = "--";
  els.detailPrice.textContent = "--";
  els.detailChange.textContent = "--";
  els.detailVolume.textContent = "--";
  els.statOpen.textContent = "--";
  els.statHigh.textContent = "--";
  els.statLow.textContent = "--";
  els.statChange.textContent = "--";
  els.sellPrice.textContent = "--";
  els.buyPrice.textContent = "--";
  els.latency.textContent = "--";
}

function getSettings() {
  return {
    exchange: els.exchange.value,
    market: els.market.value,
    symbol: els.symbol.value.trim().toUpperCase().replace(/[^A-Z0-9]/g, "") || "BTCUSDT",
    timeframe: TIMEFRAMES.find((tf) => tf.key === currentTf),
  };
}

function toApiSymbol(settings) {
  const symbol = settings.symbol.replace(/[-_/.]/g, "").toUpperCase();
  return symbol;
}

async function requestJson(url, label) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${label} ${response.status}`);
  return response.json();
}

function getDataPlan(settings) {
  if (settings.exchange === "binance") {
    const nativeSet =
      settings.market === "spot" ? BINANCE_NATIVE_SPOT : BINANCE_NATIVE_FUTURES;
    if (nativeSet.has(settings.timeframe.key)) {
      return {
        restMode: "kline",
        wsMode: "kline",
        baseInterval: settings.timeframe.key,
        aggregate: false,
      };
    }
    if (settings.market === "spot" && settings.timeframe.seconds && settings.timeframe.seconds < 60) {
      return { restMode: "kline", wsMode: "kline", baseInterval: "1s", aggregate: true };
    }
    return { restMode: "none", wsMode: "trade", baseInterval: null, aggregate: false };
  }

  const bybitInterval = BYBIT_NATIVE.get(settings.timeframe.key);
  if (settings.exchange === "bybit" && bybitInterval) {
    return {
      restMode: "kline",
      wsMode: "kline",
      baseInterval: bybitInterval,
      aggregate: false,
    };
  }
  if (settings.exchange === "bybit" && settings.timeframe.key === "3d") {
    return { restMode: "kline", wsMode: "kline", baseInterval: "D", aggregate: true };
  }

  return { restMode: "none", wsMode: "trade", baseInterval: null, aggregate: false };
}

async function loadHistory(settings, plan, localRun) {
  if (plan.restMode === "none") {
    setStatus("Esperando trades", "idle");
    return;
  }

  const candles = await fetchKlines(settings, plan.baseInterval);

  if (localRun !== runId) return;

  sourceCandles = candles;
  renderedCandles = plan.aggregate
    ? aggregateCandles(candles, settings.timeframe.seconds)
    : candles.slice();
  render();
}

async function fetchKlines(settings, interval) {
  if (settings.exchange === "binance") return fetchBinanceKlines(settings, interval);
  if (settings.exchange === "bybit") return fetchBybitKlines(settings, interval);
  return [];
}

async function fetchBinanceKlines(settings, interval) {
  const base =
    settings.market === "spot"
      ? "https://api.binance.com/api/v3/klines"
      : "https://fapi.binance.com/fapi/v1/klines";
  const url = `${base}?symbol=${toApiSymbol(settings)}&interval=${interval}&limit=1000`;
  const payload = await requestJson(url, "Binance REST");
  return payload.map((row) => ({
    time: Math.floor(row[0] / 1000),
    open: Number(row[1]),
    high: Number(row[2]),
    low: Number(row[3]),
    close: Number(row[4]),
    volume: Number(row[5]),
  }));
}

async function fetchBybitKlines(settings, interval) {
  const category = settings.market === "spot" ? "spot" : "linear";
  const url =
    `https://api.bybit.com/v5/market/kline?category=${category}` +
    `&symbol=${toApiSymbol(settings)}&interval=${interval}&limit=1000`;
  const payload = await requestJson(url, "Bybit REST");
  if (payload.retCode !== 0) throw new Error(payload.retMsg || "Bybit REST error");
  return payload.result.list
    .map((row) => ({
      time: Math.floor(Number(row[0]) / 1000),
      open: Number(row[1]),
      high: Number(row[2]),
      low: Number(row[3]),
      close: Number(row[4]),
      volume: Number(row[5]),
    }))
    .sort((a, b) => a.time - b.time);
}

function openSocket(settings, plan, localRun) {
  if (settings.exchange === "binance") {
    openBinanceSocket(settings, plan, localRun);
  } else {
    openBybitSocket(settings, plan, localRun);
  }
}

function openBinanceSocket(settings, plan, localRun) {
  const root =
    settings.market === "spot"
      ? "wss://stream.binance.com:9443/ws"
      : "wss://fstream.binance.com/ws";
  const apiSymbol = toApiSymbol(settings);
  const stream =
    plan.wsMode === "trade"
      ? `${apiSymbol.toLowerCase()}@trade`
      : `${apiSymbol.toLowerCase()}@kline_${plan.baseInterval}`;
  ws = new WebSocket(`${root}/${stream}`);

  ws.onmessage = (event) => {
    if (localRun !== runId) return;
    const message = JSON.parse(event.data);
    if (message.e === "kline") {
      const candle = normalizeBinanceKline(message.k);
      onIncomingCandle(candle, settings, plan, message.E);
    } else if (message.e === "trade") {
      onIncomingTrade(
        { timeMs: message.T, price: Number(message.p), volume: Number(message.q) },
        settings,
        message.E,
      );
    }
  };
  ws.onerror = () => setStatus(renderedCandles.length ? "Reconectando" : "Error WebSocket", renderedCandles.length ? "idle" : "error");
  ws.onclose = () => scheduleReconnect(localRun);
}

function openBybitSocket(settings, plan, localRun) {
  const category = settings.market === "spot" ? "spot" : "linear";
  ws = new WebSocket(`wss://stream.bybit.com/v5/public/${category}`);

  ws.onopen = () => {
    const apiSymbol = toApiSymbol(settings);
    const topic =
      plan.wsMode === "trade"
        ? `publicTrade.${apiSymbol}`
        : `kline.${plan.baseInterval}.${apiSymbol}`;
    ws.send(JSON.stringify({ op: "subscribe", args: [topic] }));
    heartbeat = window.setInterval(() => {
      if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ op: "ping" }));
    }, 20000);
  };

  ws.onmessage = (event) => {
    if (localRun !== runId) return;
    const message = JSON.parse(event.data);
    if (!message.topic || !message.data) return;

    if (message.topic.startsWith("kline.")) {
      message.data.forEach((item) => {
        const candle = normalizeBybitKline(item);
        onIncomingCandle(candle, settings, plan, message.ts || item.timestamp);
      });
    }

    if (message.topic.startsWith("publicTrade.")) {
      message.data.forEach((item) => {
        onIncomingTrade(
          { timeMs: item.T, price: Number(item.p), volume: Number(item.v) },
          settings,
          message.ts || item.T,
        );
      });
    }
  };
  ws.onerror = () => setStatus(renderedCandles.length ? "Reconectando" : "Error WebSocket", renderedCandles.length ? "idle" : "error");
  ws.onclose = () => scheduleReconnect(localRun);
}

function scheduleReconnect(localRun) {
  if (localRun !== runId) return;
  setStatus("Reconectando", "idle");
  reconnectTimer = window.setTimeout(connect, 1800);
}

function normalizeBinanceKline(kline) {
  return {
    time: Math.floor(kline.t / 1000),
    open: Number(kline.o),
    high: Number(kline.h),
    low: Number(kline.l),
    close: Number(kline.c),
    volume: Number(kline.v),
  };
}

function normalizeBybitKline(kline) {
  return {
    time: Math.floor(Number(kline.start) / 1000),
    open: Number(kline.open),
    high: Number(kline.high),
    low: Number(kline.low),
    close: Number(kline.close),
    volume: Number(kline.volume || 0),
  };
}

function onIncomingCandle(candle, settings, plan, eventTime) {
  upsertCandle(sourceCandles, candle);
  sourceCandles = sourceCandles.slice(-1600);
  renderedCandles = plan.aggregate
    ? aggregateCandles(sourceCandles, settings.timeframe.seconds)
    : sourceCandles.slice();
  render(eventTime);
}

function onIncomingTrade(trade, settings, eventTime) {
  const tfSeconds = settings.timeframe.seconds || 60;
  const bucket = Math.floor(trade.timeMs / 1000 / tfSeconds) * tfSeconds;
  if (!syntheticCandle || syntheticCandle.time !== bucket) {
    syntheticCandle = {
      time: bucket,
      open: trade.price,
      high: trade.price,
      low: trade.price,
      close: trade.price,
      volume: trade.volume,
    };
    renderedCandles.push(syntheticCandle);
  } else {
    syntheticCandle.high = Math.max(syntheticCandle.high, trade.price);
    syntheticCandle.low = Math.min(syntheticCandle.low, trade.price);
    syntheticCandle.close = trade.price;
    syntheticCandle.volume += trade.volume;
  }
  renderedCandles = renderedCandles.slice(-1200);
  sourceCandles = renderedCandles.slice();
  render(eventTime);
}

function upsertCandle(candles, candle) {
  const last = candles[candles.length - 1];
  if (!last || candle.time > last.time) {
    candles.push(candle);
    return;
  }
  if (last.time === candle.time) {
    candles[candles.length - 1] = candle;
    return;
  }
  const index = candles.findIndex((item) => item.time === candle.time);
  if (index >= 0) candles[index] = candle;
  candles.sort((a, b) => a.time - b.time);
}

function aggregateCandles(candles, seconds) {
  if (!seconds) return candles.slice();
  const buckets = new Map();
  candles.forEach((candle) => {
    const time = Math.floor(candle.time / seconds) * seconds;
    const existing = buckets.get(time);
    if (!existing) {
      buckets.set(time, { ...candle, time });
      return;
    }
    existing.high = Math.max(existing.high, candle.high);
    existing.low = Math.min(existing.low, candle.low);
    existing.close = candle.close;
    existing.volume += candle.volume || 0;
  });
  return [...buckets.values()].sort((a, b) => a.time - b.time);
}

function render(eventTime) {
  const candles =
    chartMode === "renko" ? buildRenko(renderedCandles, getRenkoBrickSize()) : renderedCandles;

  priceSeries.setData(candles);
  volumeSeries.setData(
    chartMode === "renko"
      ? []
      : renderedCandles.map((candle) => ({
          time: candle.time,
          value: candle.volume || 0,
          color: candle.close >= candle.open ? "rgba(47, 210, 124, 0.36)" : "rgba(255, 93, 108, 0.36)",
        })),
  );
  chart.priceScale("right").applyOptions({
    autoScale: true,
    scaleMargins: { top: 0.08, bottom: 0.22 },
  });
  chart.priceScale("volume").applyOptions({
    visible: false,
    autoScale: true,
    scaleMargins: { top: 0.82, bottom: 0 },
  });
  if (shouldFitChart && candles.length) {
    chart.timeScale().fitContent();
    shouldFitChart = false;
  }

  const last = renderedCandles[renderedCandles.length - 1];
  if (last) {
    const change = last.close - last.open;
    const changePct = last.open ? (change / last.open) * 100 : 0;
    const changeText = `${change >= 0 ? "+" : ""}${formatNumber(change)} (${changePct >= 0 ? "+" : ""}${changePct.toFixed(2)}%)`;
    const isUp = change >= 0;

    els.statOpen.textContent = formatNumber(last.open);
    els.statHigh.textContent = formatNumber(last.high);
    els.statLow.textContent = formatNumber(last.low);
    els.statChange.textContent = changeText;
    els.statChange.className = isUp ? "up" : "down";
    els.lastPrice.textContent = formatNumber(last.close);
    els.lastVolume.textContent = formatNumber(last.volume || 0);
    els.detailPrice.textContent = formatNumber(last.close);
    els.detailChange.textContent = changeText;
    els.detailChange.className = isUp ? "up" : "down";
    els.detailVolume.textContent = formatNumber(last.volume || 0);
    els.sellPrice.textContent = formatNumber(last.close * 0.9999);
    els.buyPrice.textContent = formatNumber(last.close * 1.0001);
    updateActiveWatchRow(last.close, changePct);
  }
  if (eventTime) {
    els.latency.textContent = `${Math.max(0, Date.now() - Number(eventTime))} ms`;
  }
  els.clock.textContent = `${new Date().toLocaleTimeString("es-PE", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  })} UTC-5`;
}

function updateInstrumentLabels(settings) {
  const exchangeName = settings.exchange === "bybit" ? "Bybit" : "Binance";
  const marketName = settings.market === "futures" ? "Perpetual Contract" : "Spot";
  const displaySymbol =
    settings.market === "futures" ? `${settings.symbol}.P` : settings.symbol;
  els.chartSymbolTitle.textContent = `${displaySymbol} ${marketName} · ${settings.timeframe.label} · ${exchangeName}`;
  els.assetName.textContent = displaySymbol;
  els.sourceInfo.textContent = `${settings.symbol} · ${exchangeName} · ${marketName}`;
  els.watchItems.querySelectorAll(".watch-row[data-symbol]").forEach((row) => {
    const active =
      row.dataset.symbol === settings.symbol &&
      row.dataset.exchange === settings.exchange &&
      row.dataset.market === settings.market;
    row.classList.toggle("active", active);
  });
}

function updateActiveWatchRow(price, changePct) {
  const settings = getSettings();
  els.watchItems.querySelectorAll(".watch-row[data-symbol]").forEach((row) => {
    const active =
      row.dataset.symbol === settings.symbol &&
      row.dataset.exchange === settings.exchange &&
      row.dataset.market === settings.market;
    if (!active) return;
    const priceCell = row.querySelector("strong");
    const changeCell = row.querySelector("em");
    priceCell.textContent = formatNumber(price);
    changeCell.textContent = `${changePct >= 0 ? "+" : ""}${changePct.toFixed(2)}%`;
    changeCell.className = changePct >= 0 ? "up" : "down";
  });
}

function buildRenko(candles, brickSize) {
  if (candles.length < 2 || !brickSize) return [];
  const bricks = [];
  let anchor = candles[0].close;
  let lastTime = candles[0].time;

  candles.slice(1).forEach((candle) => {
    let diff = candle.close - anchor;
    while (Math.abs(diff) >= brickSize) {
      const direction = diff > 0 ? 1 : -1;
      const open = anchor;
      const close = anchor + brickSize * direction;
      lastTime = Math.max(lastTime + 1, candle.time);
      bricks.push({
        time: lastTime,
        open,
        high: Math.max(open, close),
        low: Math.min(open, close),
        close,
      });
      anchor = close;
      diff = candle.close - anchor;
    }
  });

  return bricks.slice(-1000);
}

function getRenkoBrickSize() {
  const manual = Number(els.renkoSize.value);
  const recent = renderedCandles.slice(-50);
  if (!recent.length) return 0;
  const averageRange =
    recent.reduce((sum, candle) => sum + Math.abs(candle.high - candle.low), 0) / recent.length;
  const lastClose = recent[recent.length - 1].close;
  const automatic = Math.max(averageRange || lastClose * 0.001, lastClose * 0.0005);
  if (Number.isFinite(manual) && manual > 0) {
    return manual > lastClose * 0.05 ? automatic : manual;
  }
  return automatic;
}

function setStatus(text, state) {
  els.connectionText.textContent = text;
  els.connectionPill.classList.toggle("live", state === "live");
  els.connectionPill.classList.toggle("error", state === "error");
}

function formatNumber(value) {
  if (!Number.isFinite(value)) return "--";
  const abs = Math.abs(value);
  const maximumFractionDigits = abs >= 1000 ? 2 : abs >= 1 ? 6 : 10;
  return new Intl.NumberFormat("en-US", { maximumFractionDigits }).format(value);
}

window.addEventListener("beforeunload", () => disconnect(false));
init();
