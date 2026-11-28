/* Taltec — currency converter on exchange.html (uses jQuery, Bootstrap's
   dropdown and scripts/rates.js). It tells the globe and the market chart which
   pair is selected through the "taltec:pair" event. */
(function ($) {
  'use strict';

  $(function () {
    var $converter = $('[data-converter]');
    var R = window.TaltecRates;
    if (!$converter.length || !R) return;

    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var balances = { EUR: 12400, USD: 5500, GBP: 820.5, SGD: 0, AUD: 310 };
    var state = { from: 'EUR', to: 'USD', amount: 1000, edited: 'from' };

    // exchange.html?from=EUR&to=GBP preselects a pair (the dashboard links here)
    try {
      var params = new URLSearchParams(window.location.search);
      var from = (params.get('from') || '').toUpperCase();
      var to = (params.get('to') || '').toUpperCase();
      if (R.info[from]) state.from = from;
      if (R.info[to] && to !== state.from) state.to = to;
      if (state.to === state.from) state.to = state.from === 'EUR' ? 'USD' : 'EUR';
    } catch (e) { /* no URL API: keep the default pair */ }

    var $fromInput = $converter.find('[data-amount="from"]');
    var $toInput = $converter.find('[data-amount="to"]');
    var $error = $converter.find('[data-converter-error]');
    var $submit = $converter.find('[data-converter-submit]');
    var $status = $converter.find('[data-converter-status]');
    var busy = false;

    function plain(value) {
      return value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }

    function parse(text) {
      var n = parseFloat(String(text).replace(/[^0-9.]/g, ''));
      return isFinite(n) ? n : 0;
    }

    function rate() {
      return R.get(state.from, state.to);
    }

    function received() {
      return state.amount * rate();
    }

    function setSide(side, code) {
      var $side = $converter.find('[data-side="' + side + '"]');
      $side.find('[data-currency-flag]').attr('src', R.info[code].flag);
      $side.find('[data-currency-code]').text(code);
      $side.find('[data-currency-btn]').attr('aria-label',
        (side === 'from' ? 'Currency you send: ' : 'Currency they get: ') + R.info[code].name);
      $side.find('[data-balance-hint]').text('Balance ' + R.format(code, balances[code]));
      $side.find('[data-currency]').each(function () {
        var on = $(this).attr('data-currency') === code;
        $(this).toggleClass('active', on).attr('aria-current', on ? 'true' : null);
      });
    }

    // skip: 'from' or 'to' leaves that input alone while the visitor types in it
    function render(skip) {
      setSide('from', state.from);
      setSide('to', state.to);
      if (skip !== 'from') $fromInput.val(state.amount ? plain(state.amount) : '');
      if (skip !== 'to') $toInput.val(state.amount ? plain(received()) : '');

      var change = R.change(state.from, state.to);
      $('[data-rate-line]').text('1 ' + state.from + ' = ' + rate().toFixed(4) + ' ' + state.to);
      $('[data-rate-change]')
        .text((change >= 0 ? '+' : '−') + Math.abs(change).toFixed(2) + '% today')
        .attr('class', 'chip ' + (change >= 0 ? 'chip-good' : 'chip-bad'));
      $('[data-pair-from]').text(state.from);
      $('[data-pair-to]').text(state.to);
      $('[data-alert-rate]').attr('placeholder', rate().toFixed(4));
      if (!busy) {
        $submit.find('[data-submit-label]').text(
          state.amount ? 'Exchange ' + R.format(state.from, state.amount) : 'Exchange'
        );
      }
      renderRates();
    }

    function renderRates() {
      var $list = $('[data-rates-list]');
      if (!$list.length) return;
      $('[data-rates-base]').text(state.from);
      $list.empty();
      R.codes.forEach(function (code) {
        if (code === state.from) return;
        var change = R.change(state.from, code);
        var $row = $('<button class="row-item" type="button"></button>')
          .attr('data-pick', code)
          .toggleClass('is-active', code === state.to)
          .attr('aria-pressed', code === state.to ? 'true' : 'false');
        $row.append($('<img class="flag" alt="">').attr('src', R.info[code].flag));
        $row.append(
          $('<span class="row-main"></span>')
            .append($('<span class="row-title"></span>').text(code))
            .append($('<span class="row-sub"></span>').text(R.info[code].name))
        );
        $row.append(
          $('<span class="row-end"></span>')
            .append($('<span class="amount num"></span>').text(R.get(state.from, code).toFixed(4)))
            .append($('<span class="row-sub"></span>')
              .addClass(change >= 0 ? 'text-good' : 'text-bad')
              .text((change >= 0 ? '+' : '−') + Math.abs(change).toFixed(2) + '%'))
        );
        $list.append($('<li></li>').append($row));
      });
    }

    // The globe and chart may start after this script: they read
    // window.TaltecPair when they are ready, and listen for later changes
    function announcePair() {
      window.TaltecPair = { from: state.from, to: state.to };
      document.dispatchEvent(new CustomEvent('taltec:pair', { detail: window.TaltecPair }));
    }

    function clearError() {
      $error.text('');
      $converter.removeClass('has-error');
    }

    /* Typing: the other field follows at once */

    $fromInput.on('input', function () {
      state.amount = parse(this.value);
      state.edited = 'from';
      clearError();
      render('from');
    });

    $toInput.on('input', function () {
      state.amount = parse(this.value) / rate();
      state.edited = 'to';
      clearError();
      render('to');
    });

    $fromInput.add($toInput).on('blur', function () { render(); });

    /* Choosing a currency */

    function pick(side, code) {
      var other = side === 'from' ? 'to' : 'from';
      if (state[other] === code) {
        // Picking the currency already on the other side means "swap"
        state[other] = state[side];
      }
      state[side] = code;
      clearError();
      render();
      announcePair();
    }

    $converter.on('click', '[data-currency]', function () {
      pick($(this).closest('[data-side]').attr('data-side'), $(this).attr('data-currency'));
    });

    $(document).on('click', '[data-pick]', function () {
      pick('to', $(this).attr('data-pick'));
    });

    /* Swap: the two rows trade places, then the values are exchanged */

    var swapping = false;
    $converter.find('[data-swap]').on('click', function () {
      if (swapping) return;
      var $btn = $(this);
      var turns = ($btn.data('turns') || 0) + 1;
      $btn.data('turns', turns).find('i').css('transform', 'rotate(' + turns * 180 + 'deg)');

      function commit() {
        var keep = received();
        var previous = state.from;
        state.from = state.to;
        state.to = previous;
        state.amount = keep;
        clearError();
        render();
        announcePair();
      }

      var $rows = $converter.find('.money-row');
      if (reduceMotion || $rows.length !== 2) {
        commit();
        return;
      }

      swapping = true;
      var distance = $rows.eq(1).offset().top - $rows.eq(0).offset().top;
      $rows.addClass('is-moving');
      $rows.eq(0).css('transform', 'translateY(' + distance + 'px)');
      $rows.eq(1).css('transform', 'translateY(' + -distance + 'px)');

      window.setTimeout(function () {
        // Put the rows back without animating and swap what they show: the
        // picture on screen does not change, so the hand-over is invisible
        $rows.removeClass('is-moving').css('transform', '');
        commit();
        swapping = false;
      }, 460);
    });

    /* Exchange */

    $converter.on('submit', function (event) {
      event.preventDefault();
      if (busy) return;

      if (!state.amount || state.amount <= 0) {
        $error.text('Enter an amount to exchange.');
        $converter.addClass('has-error');
        $fromInput.trigger('focus');
        return;
      }
      if (state.amount > balances[state.from] + 0.0001) {
        $error.text('You have ' + R.format(state.from, balances[state.from]) + ' available in ' + state.from + '.');
        $converter.addClass('has-error');
        $fromInput.trigger('focus');
        return;
      }

      var sent = state.amount;
      var got = received();
      balances[state.from] -= sent;
      balances[state.to] += got;

      busy = true;
      $submit.addClass('is-done').prop('disabled', true);
      $submit.find('[data-submit-label]').text('Exchanged');
      $submit.find('i').attr('class', 'bi-check-lg');
      $status.text('Exchanged ' + R.format(state.from, sent) + ' for ' + R.format(state.to, got) + '.');

      var $row = $('<div class="row-item"></div>')
        .append('<span class="avatar avatar-icon"><i class="bi-arrow-left-right" aria-hidden="true"></i></span>')
        .append(
          $('<span class="row-main"></span>')
            .append($('<span class="row-title"></span>').text(state.from + ' to ' + state.to))
            .append('<span class="row-sub">Just now</span>')
        )
        .append(
          $('<span class="row-end"></span>')
            .append($('<span class="amount is-in"></span>').text('+' + R.format(state.to, got)))
            .append($('<span class="row-sub"></span>').text('−' + R.format(state.from, sent)))
        );
      $('[data-recent-exchanges]').prepend($('<li class="is-new"></li>').append($row));

      document.dispatchEvent(new CustomEvent('taltec:exchange'));
      render();

      window.setTimeout(function () {
        busy = false;
        $submit.removeClass('is-done').prop('disabled', false);
        $submit.find('i').attr('class', 'bi-arrow-left-right');
        render();
      }, 2200);
    });

    // New rates arrived: keep what the visitor typed, recalculate the rest
    document.addEventListener('taltec:rates', function () {
      render();
    });

    render();
    announcePair();
  });
})(window.jQuery);
