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
