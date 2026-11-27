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

    // Show / hide the balance
    $('[data-balance-toggle]').on('click', function () {
      var $btn = $(this);
      var hidden = $btn.attr('aria-pressed') !== 'true';
      $btn.attr('aria-pressed', hidden ? 'true' : 'false')
        .attr('aria-label', hidden ? 'Show balance' : 'Hide balance');
      $btn.find('i').attr('class', hidden ? 'bi-eye-slash' : 'bi-eye');
      $('[data-balance]').each(function () {
        var $el = $(this);
        if (hidden) {
          $el.data('shown', $el.html()).text('••••••');
        } else {
          $el.html($el.data('shown'));
        }
      });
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

    // Current year in the footer
    $('[data-year]').text(new Date().getFullYear());
  });
})(window.jQuery);
