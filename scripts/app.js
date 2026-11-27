/* Taltec — shared page behaviour (uses the bundled jQuery and Bootstrap). */
(function ($) {
  'use strict';

  $(function () {
    // Theme toggle
    function labelToggle() {
      var next = window.TaltecTheme.get() === 'dark' ? 'light' : 'dark';
      $('[data-theme-toggle]').attr('aria-label', 'Switch to ' + next + ' theme');
    }

    $('[data-theme-toggle]').on('click', function () {
      window.TaltecTheme.toggle();
      labelToggle();
    });
    labelToggle();

    // Top bar turns into a translucent layer once content scrolls under it
    var $topbar = $('.topbar');
    function onScroll() {
      $topbar.toggleClass('is-stuck', window.scrollY > 8);
    }
    $(window).on('scroll', onScroll);
    onScroll();

    // Show / hide the balance. The figure is split into characters once, so
    // CSS can stagger each one out while the masked dots come in.
    var balances = [];
    $('[data-balance]').each(function () {
      var el = this;
      var index = 0;

      function charSpan(ch) {
        var span = document.createElement('span');
        span.className = 'bal-char';
        span.style.setProperty('--i', index++);
        span.textContent = ch;
        return span;
      }

      function split(node) {
        Array.prototype.slice.call(node.childNodes).forEach(function (child) {
          if (child.nodeType === 3) {
            var frag = document.createDocumentFragment();
            child.textContent.split('').forEach(function (ch) { frag.appendChild(charSpan(ch)); });
            node.replaceChild(frag, child);
          } else if (child.nodeType === 1) {
            split(child);
          }
        });
      }

      var real = document.createElement('span');
      real.className = 'bal-layer bal-real';
      while (el.firstChild) real.appendChild(el.firstChild);
      split(real);

      var mask = document.createElement('span');
      mask.className = 'bal-layer bal-mask is-off';
      mask.setAttribute('aria-hidden', 'true');
      index = 0;
      for (var n = 0; n < 6; n++) mask.appendChild(charSpan('•'));

      var note = document.createElement('span');
      note.className = 'visually-hidden';

      el.appendChild(real);
      el.appendChild(mask);
      el.appendChild(note);
      el.classList.add('is-split');
      balances.push({ real: real, mask: mask, note: note });
    });

    $('[data-balance-toggle]').on('click', function () {
      var $btn = $(this);
      var hidden = $btn.attr('aria-pressed') !== 'true';
      $btn.attr('aria-pressed', hidden ? 'true' : 'false')
        .attr('aria-label', hidden ? 'Show balance' : 'Hide balance');
      $btn.find('i').attr('class', hidden ? 'bi-eye-slash' : 'bi-eye');
      balances.forEach(function (b) {
        b.real.classList.toggle('is-off', hidden);
        b.mask.classList.toggle('is-off', !hidden);
        if (hidden) b.real.setAttribute('aria-hidden', 'true');
        else b.real.removeAttribute('aria-hidden');
        b.note.textContent = hidden ? 'Balance hidden' : '';
      });
    });

    // Card tools: details, freeze and colour. State lives in data attributes
    // on the card so the CSS fallback and the 3D card both follow it.
    function cardFor(control) {
      return $(control).closest('.card-tools').prevAll('.card3d').first();
    }

    function notifyCard($card) {
      var card = $card[0];
      if (!card) return;
      var shown = card.getAttribute('data-details') === 'true';
      $card.find('[data-card-number]').text(
        shown ? card.getAttribute('data-number') : '•••• •••• •••• ' + card.getAttribute('data-last4')
      );
      card.dispatchEvent(new CustomEvent('taltec:card'));
    }

    $('[data-card-action]').on('click', function () {
      var $btn = $(this);
      var name = $btn.attr('data-card-action');
      var $card = cardFor(this);
      var on = $card.attr('data-' + name) !== 'true';
      $card.attr('data-' + name, on ? 'true' : 'false');
      $btn.attr('aria-pressed', on ? 'true' : 'false');
      if (name === 'details') {
        $btn.find('span').text(on ? 'Hide details' : 'Show details');
        $btn.find('i').attr('class', on ? 'bi-eye-slash' : 'bi-eye');
      } else {
        $btn.find('span').text(on ? 'Unfreeze' : 'Freeze');
      }
      notifyCard($card);
    });

    $('[data-card-skin]').on('click', function () {
      var $btn = $(this);
      var $card = cardFor(this);
      $card.attr('data-skin', $btn.attr('data-card-skin'));
      $btn.siblings().attr('aria-pressed', 'false');
      $btn.attr('aria-pressed', 'true');
      notifyCard($card);
    });

    // Demo forms: validate, then confirm in place instead of leaving the page
    $('form[data-demo-form]').on('submit', function (event) {
      event.preventDefault();
      var form = this;
      var $status = $(form).find('.form-status');
      if (!form.checkValidity()) {
        $(form).addClass('was-validated');
        $status.text('');
        $(form).find(':invalid').first().trigger('focus');
        return;
      }
      $(form).removeClass('was-validated');
      $status.text($(form).data('success') || 'Saved');
    });

    $('form[data-demo-form] [type="reset"]').on('click', function () {
      $(this).closest('form').removeClass('was-validated').find('.form-status').text('');
    });

    // Help center: filter the questions as you type; the top bar search
    // arrives here as ?q=...
    var $faqSearch = $('[data-faq-search]');
    if ($faqSearch.length) {
      var $faqInput = $faqSearch.find('input[name="q"]');
      var $faqItems = $('[data-faq-item]');
      var $faqEmpty = $('[data-faq-empty]');

      var applyFaqFilter = function () {
        var query = $.trim($faqInput.val()).toLowerCase();
        var shown = 0;
        $faqItems.each(function () {
          var match = !query || $(this).text().toLowerCase().indexOf(query) !== -1;
          this.hidden = !match;
          if (match) shown++;
        });
        $faqEmpty.prop('hidden', shown > 0);
      };

      $faqSearch.on('submit', function (event) { event.preventDefault(); });
      $faqInput.on('input', applyFaqFilter);

      var presetMatch = /[?&]q=([^&]*)/.exec(window.location.search);
      if (presetMatch) {
        try {
          $faqInput.val(decodeURIComponent(presetMatch[1].replace(/\+/g, ' ')));
        } catch (e) { /* malformed query string: ignore */ }
        applyFaqFilter();
      }
    }

    // Current year in the footer
    $('[data-year]').text(new Date().getFullYear());
  });
})(window.jQuery);
