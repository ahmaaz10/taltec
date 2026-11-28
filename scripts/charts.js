/* Taltec — charts (ApexCharts). A chart renders when its element id is on the
   page, takes its colours from the CSS tokens, and follows the theme toggle. */
(function () {
  'use strict';

  if (!window.ApexCharts) return;

  function token(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  }

  function palette() {
    return {
      mode: window.TaltecTheme ? window.TaltecTheme.get() : 'dark',
      ink: token('--ink'),
      ink3: token('--ink-3'),
      line: token('--line'),
      surface: token('--surface'),
      blue: token('--accent-solid'),
      good: token('--good'),
      bad: token('--bad'),
      violet: '#9163ff',
      neutral: token('--chart-3')
    };
  }

  function money(value) {
    return '$' + value + 'k';
  }

  // Options shared by every chart, rebuilt whenever the theme changes
  function base(p) {
    return {
      chart: {
        fontFamily: 'Onest, system-ui, sans-serif',
        foreColor: p.ink3,
        background: 'transparent',
        toolbar: { show: false },
        zoom: { enabled: false }
      },
      theme: { mode: p.mode },
      grid: { borderColor: p.line, strokeDashArray: 4, padding: { left: 8, right: 8 } },
      dataLabels: { enabled: false },
      tooltip: { theme: p.mode },
      legend: {
        position: 'top',
        horizontalAlign: 'left',
        fontSize: '13px',
        markers: { width: 8, height: 8, radius: 8 },
        itemMargin: { horizontal: 10, vertical: 4 },
        labels: { colors: p.ink3 }
      }
    };
  }

  var definitions = {
    'chart-cashflow': function (p) {
      return {
        series: [
          { name: 'Income', data: [44, 55, 57, 56, 61, 58, 63, 60, 66] },
          { name: 'Expense', data: [76, 85, 101, 98, 87, 105, 91, 114, 94] },
          { name: 'Transfer', data: [35, 41, 36, 26, 45, 48, 52, 53, 41] }
        ],
        chart: { type: 'bar', height: 300 },
        colors: [p.blue, p.violet, p.neutral],
        plotOptions: { bar: { columnWidth: '58%', borderRadius: 4 } },
        stroke: { show: true, width: 3, colors: ['transparent'] },
        xaxis: {
          categories: ['Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct'],
          axisBorder: { show: false },
          axisTicks: { show: false }
        },
        yaxis: { labels: { formatter: money } },
        tooltip: { y: { formatter: money } },
        responsive: [{
          breakpoint: 576,
          options: { chart: { height: 260 }, plotOptions: { bar: { columnWidth: '76%', borderRadius: 2 } } }
        }]
      };
    },

    'chart-breakdown': function (p) {
      return {
        series: [13, 43, 22],
        labels: ['Balance', 'Expense', 'Credit loan'],
        chart: { type: 'donut', height: 280 },
        colors: [p.blue, p.violet, p.neutral],
        stroke: { width: 3, colors: [p.surface] },
        legend: { position: 'bottom', horizontalAlign: 'center' },
        plotOptions: {
          pie: {
            donut: {
              size: '72%',
              labels: {
                show: true,
                name: { color: p.ink3, fontSize: '13px', offsetY: 18 },
                value: {
                  color: p.ink,
                  fontSize: '26px',
                  fontWeight: 600,
                  offsetY: -14,
                  formatter: function (v) { return v + '%'; }
                },
                total: {
                  show: true,
                  label: 'Expense share',
                  color: p.ink3,
                  fontSize: '13px',
                  formatter: function () { return '55%'; }
                }
              }
            }
          }
        },
        tooltip: { y: { formatter: function (v) { return v + ' transactions'; } } }
      };
    },

    'chart-balance': function (p) {
      return {
        series: [{ name: 'Balance', data: [4.92, 4.92, 4.92, 4.92, 4.92, 5.3, 5.35, 5.6, 5.5] }],
        chart: { type: 'area', height: 260 },
        colors: [p.blue],
        stroke: { curve: 'smooth', width: 2.5 },
        fill: {
          type: 'gradient',
          gradient: { shadeIntensity: 1, opacityFrom: 0.35, opacityTo: 0, stops: [0, 95] }
        },
        markers: { size: 0, hover: { size: 5 } },
        xaxis: {
          categories: ['16 Apr', '28 Apr', '20 May', '22 May', '31 May', '12 Jun', '24 Jun', '28 Jun', '5 Jul'],
          axisBorder: { show: false },
          axisTicks: { show: false },
          tickAmount: 4,
          tooltip: { enabled: false }
        },
        yaxis: {
          min: 4.5,
          max: 6,
          tickAmount: 3,
          labels: { formatter: function (v) { return '$' + v.toFixed(1) + 'k'; } }
        },
        tooltip: { y: { formatter: function (v) { return '$' + (v * 1000).toLocaleString('en-US'); } } },
        legend: { show: false }
      };
    }
  };

  /* ---- Market: candlestick chart for the selected currency pair ---------
     The pair comes from the converter (scripts/exchange.js) through the
     "taltec:pair" event; rates come from scripts/rates.js. */

  var Rates = window.TaltecRates;
  var RANGES = {
    '1M': { count: 22, stepDays: 1, swing: 0.0042 },
    '3M': { count: 64, stepDays: 1, swing: 0.0046 },
    '1Y': { count: 52, stepDays: 7, swing: 0.011 }
  };
  var market = { base: 'EUR', quote: 'USD', range: '3M' };
  var candleCache = {};

  // Small seeded generator: the demo history is the same on every visit
  function seeded(seed) {
    return function () {
      seed |= 0;
      seed = seed + 0x6d2b79f5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  function lastRate() {
    return Rates ? Rates.get(market.base, market.quote) : 1;
  }

  function candles() {
    var key = market.base + market.quote + market.range;
    if (candleCache[key]) return candleCache[key];

    var spec = RANGES[market.range];
    var seed = 0;
    (market.base + market.quote + market.range).split('').forEach(function (ch, n) {
      seed += ch.charCodeAt(0) * (n * 37 + 11);
    });
    var random = seeded(seed);
    var raw = [];
    var price = 1;
    var trend = (random() - 0.45) * spec.swing * 0.5;
    for (var n = 0; n < spec.count; n++) {
      if (random() < 0.12) trend = (random() - 0.5) * spec.swing * 0.6;
      var open = price;
      var close = open * (1 + (random() - 0.5) * 2 * spec.swing + trend);
      var high = Math.max(open, close) * (1 + random() * spec.swing * 0.7);
      var low = Math.min(open, close) * (1 - random() * spec.swing * 0.7);
      raw.push([open, high, low, close]);
      price = close;
    }

    // Scale the walk so it ends on the current rate, then date it backwards
    // from today, skipping weekends on the daily ranges
    var scale = lastRate() / price;
    var now = new Date();
    var day = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
    while (spec.stepDays === 1 && (day.getUTCDay() === 0 || day.getUTCDay() === 6)) {
      day.setUTCDate(day.getUTCDate() - 1);
    }
    var out = [];
    for (var i = raw.length - 1; i >= 0; i--) {
      out.unshift({
        x: day.getTime(),
        y: raw[i].map(function (v) { return Math.round(v * scale * 10000) / 10000; })
      });
      do {
        day.setUTCDate(day.getUTCDate() - spec.stepDays);
      } while (spec.stepDays === 1 && (day.getUTCDay() === 0 || day.getUTCDay() === 6));
    }
    candleCache[key] = out;
    return out;
  }

  function fixed4(value) {
    return value.toFixed(4);
  }

  function pairName() {
    return market.base + ' / ' + market.quote;
  }

  definitions['chart-market'] = function (p) {
    var data = candles();
    var last = data[data.length - 1].y[3];
    return {
      series: [{ name: pairName(), data: data }],
      chart: { type: 'candlestick', height: 340, animations: { speed: 450 } },
      plotOptions: {
        candlestick: {
          colors: { upward: p.good, downward: p.bad },
          wick: { useFillColor: true }
        }
      },
      stroke: { width: 1 },
      xaxis: {
        type: 'datetime',
        axisBorder: { show: false },
        axisTicks: { show: false },
        labels: { datetimeUTC: true, datetimeFormatter: { month: "MMM 'yy", day: 'dd MMM' } },
        crosshairs: { stroke: { color: p.ink3, dashArray: 3 } },
        tooltip: { enabled: false }
      },
      yaxis: {
        opposite: true,
        tickAmount: 5,
        labels: { formatter: function (v) { return v.toFixed(3); } },
        tooltip: { enabled: false }
      },
      annotations: {
        yaxis: [{
          y: last,
          borderColor: p.blue,
          strokeDashArray: 3,
          label: {
            text: fixed4(last),
            position: 'left',
            textAnchor: 'start',
            offsetX: 8,
            borderColor: p.blue,
            style: { background: p.blue, color: '#fff', fontSize: '12px', fontWeight: 600 }
          }
        }]
      },
      tooltip: {
        custom: function (ctx) {
          var w = ctx.w.globals;
          var i = ctx.dataPointIndex;
          var o = w.seriesCandleO[0][i], h = w.seriesCandleH[0][i];
          var l = w.seriesCandleL[0][i], c = w.seriesCandleC[0][i];
          var date = new Date(w.seriesX[0][i]).toLocaleDateString('en-GB', {
            day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC'
          });
          return '<div class="candle-tip"><strong>' + date + '</strong>' +
            '<span>Open<b>' + fixed4(o) + '</b></span>' +
            '<span>High<b>' + fixed4(h) + '</b></span>' +
            '<span>Low<b>' + fixed4(l) + '</b></span>' +
            '<span>Close<b class="' + (c >= o ? 'text-good' : 'text-bad') + '">' + fixed4(c) + '</b></span></div>';
        }
      },
      legend: { show: false }
    };
  };

  function each(selector, fn) {
    Array.prototype.forEach.call(document.querySelectorAll(selector), fn);
  }

  // Header figures and pressed states for the market panel
  function syncMarket() {
    var data = candles();
    var first = data[0].y[0];
    var last = data[data.length - 1].y[3];
    var change = (last - first) / first * 100;
    var up = change >= 0;

    each('[data-market-name]', function (el) { el.textContent = pairName(); });
    each('[data-market-price]', function (el) { el.textContent = fixed4(last); });
    each('[data-market-change]', function (el) {
      el.textContent = (up ? '+' : '−') + Math.abs(change).toFixed(2) + '% in ' + market.range;
      el.className = 'chip ' + (up ? 'chip-good' : 'chip-bad');
    });
    each('[data-market-range]', function (el) {
      var on = el.getAttribute('data-market-range') === market.range;
      el.classList.toggle('active', on);
      el.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function refreshMarket() {
    syncMarket();
    live.forEach(function (item) {
      if (item.id === 'chart-market') item.chart.updateOptions(build(item.id), true, true);
    });
  }

  function setPair(detail) {
    if (!detail || !Rates || !Rates.info[detail.from] || !Rates.info[detail.to]) return;
    if (market.base === detail.from && market.quote === detail.to) return;
    market.base = detail.from;
    market.quote = detail.to;
    refreshMarket();
  }

  function bindMarket() {
    if (!document.getElementById('chart-market')) return;
    each('[data-market-range]', function (el) {
      el.addEventListener('click', function () {
        market.range = el.getAttribute('data-market-range');
        refreshMarket();
      });
    });
    document.addEventListener('taltec:pair', function (e) { setPair(e.detail); });
    document.addEventListener('taltec:rates', function () {
      candleCache = {};
      refreshMarket();
    });
    if (window.TaltecPair) {
      market.base = window.TaltecPair.from;
      market.quote = window.TaltecPair.to;
    }
    syncMarket();
  }

  // Shallow-plus-one merge: enough for the nested option groups used above
  function merge(a, b) {
    var out = {};
    var key;
    for (key in a) out[key] = a[key];
    for (key in b) {
      var both = out[key] && typeof out[key] === 'object' && !Array.isArray(out[key]) &&
        b[key] && typeof b[key] === 'object' && !Array.isArray(b[key]);
      out[key] = both ? merge(out[key], b[key]) : b[key];
    }
    return out;
  }

  var live = [];

  function build(id) {
    var p = palette();
    return merge(base(p), definitions[id](p));
  }

  function init() {
    bindMarket();
    Object.keys(definitions).forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      var chart = new window.ApexCharts(el, build(id));
      chart.render();
      live.push({ id: id, chart: chart });
    });
  }

  document.addEventListener('taltec:themechange', function () {
    live.forEach(function (item) {
      item.chart.updateOptions(build(item.id), false, false);
    });
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
