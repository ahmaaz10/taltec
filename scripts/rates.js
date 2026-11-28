/* Taltec — exchange rates shared by the dashboard, the converter, the market
   chart and the globe.

   The page starts with the built-in demo rates so it works offline and when
   opened from disk. When the visitor is online, current reference rates are
   fetched from the public Frankfurter service (European Central Bank data) and
   everything that shows a rate is updated. */
(function () {
  'use strict';

  var LIVE_URL = 'https://api.frankfurter.dev/v1/latest?base=EUR&symbols=USD,GBP,SGD,AUD';

  var info = {
    EUR: { name: 'Euro', symbol: '€', flag: 'images/flag/european-union.png', city: 'Frankfurt' },
    USD: { name: 'US dollar', symbol: '$', flag: 'images/flag/united-states.png', city: 'New York' },
    GBP: { name: 'British pound', symbol: '£', flag: 'images/flag/united-kingdom.png', city: 'London' },
    SGD: { name: 'Singapore dollar', symbol: 'S$', flag: 'images/flag/singapore.png', city: 'Singapore' },
    AUD: { name: 'Australian dollar', symbol: 'A$', flag: 'images/flag/australia.png', city: 'Sydney' }
  };

  // Units of each currency per one euro
  var perEuro = { EUR: 1, USD: 1.085, GBP: 0.842, SGD: 1.456, AUD: 1.648 };

  // Demo figures for "change today"; the reference feed has one rate per day
  var dayChange = { EUR: 0.05, USD: 0.12, GBP: -0.08, SGD: 0.21, AUD: -0.34 };

  var api = {
    codes: ['EUR', 'USD', 'GBP', 'SGD', 'AUD'],
    info: info,
    live: false,
    date: null,

    // How many units of `quote` one unit of `base` buys
    get: function (base, quote) {
      return perEuro[quote] / perEuro[base];
    },

    // Percentage change today for base against quote (demo)
    change: function (base, quote) {
      return dayChange[quote] - dayChange[base];
    },

    format: function (code, amount) {
      return info[code].symbol + amount.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      });
    }
  };

  window.TaltecRates = api;

  // Fill any element marked data-rate="USD" with the euro rate for that currency
  function paint() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-rate]'), function (el) {
      var code = el.getAttribute('data-rate');
      if (perEuro[code]) el.textContent = api.get('EUR', code).toFixed(4);
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-rates-source]'), function (el) {
      el.textContent = api.live ? 'European Central Bank, ' + api.date : 'Demo rates';
    });
  }

  function loadLive() {
    if (!window.fetch) return;
    fetch(LIVE_URL)
      .then(function (res) { return res.ok ? res.json() : Promise.reject(); })
      .then(function (data) {
        var changed = false;
        Object.keys(data.rates || {}).forEach(function (code) {
          var value = Number(data.rates[code]);
          if (perEuro[code] && value > 0) {
            perEuro[code] = value;
            changed = true;
          }
        });
        if (!changed) return;
        api.live = true;
        api.date = new Date(data.date + 'T00:00:00Z').toLocaleDateString('en-GB', {
          day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC'
        });
        paint();
        document.dispatchEvent(new CustomEvent('taltec:rates'));
      })
      .catch(function () { /* offline or blocked: the demo rates stay */ });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { paint(); loadLive(); });
  } else {
    paint();
    loadLive();
  }
})();
