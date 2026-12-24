// Microsoft Clarity (session recordings and heatmaps), project zy9qtod7g6. Microsoft's own loader,
// kept in a file rather than inline so the CSP in _headers can stay at script-src 'self' + Clarity's hosts.
(function (c, l, a, r, i, t, y) {
  c[a] =
    c[a] ||
    function () {
      (c[a].q = c[a].q || []).push(arguments);
    };
  t = l.createElement(r);
  t.async = 1;
  t.src = 'https://www.clarity.ms/tag/' + i;
  y = l.getElementsByTagName(r)[0];
  y.parentNode.insertBefore(t, y);
})(window, document, 'clarity', 'script', 'zy9qtod7g6');
