/* Landing: the live 3D house (drag to turn it). Small hooks between the page (app.js) and the 3D world. */
(function () {
  const w = () => window.b4world;
  window.landInit = function () {};
  window.landHover = function (id) { if (!w() || w().mode !== 'ext' || w().diving) return; w().hoverLevel(id); w().cb.onLevelHover && w().cb.onLevelHover(id); };
  window.landZoom = function (id, done) { if (!w()) return done(); w().pause(false); w().diveTo(id, done); };
  window.landShow = function () { if (!w()) return; w().pause(false); w().showExterior(); };
})();
