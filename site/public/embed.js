/* za-stats embed loader: sizes za-stats scorecard iframes (data-za-stats) to their content,
   so they never clip or scroll on a phone. Safe to include more than once. */
(function () {
  if (window.__zaStatsEmbed) return;
  window.__zaStatsEmbed = true;
  var me = document.currentScript && document.currentScript.src;
  var origin = me ? new URL(me).origin : null;
  window.addEventListener("message", function (e) {
    var d = e.data;
    if (!d || d.type !== "za-stats:height" || typeof d.height !== "number") return;
    if (origin && e.origin !== origin) return;
    var frames = document.querySelectorAll("iframe[data-za-stats]");
    for (var i = 0; i < frames.length; i++) {
      if (frames[i].contentWindow === e.source) {
        frames[i].style.height = Math.ceil(Math.min(Math.max(d.height, 120), 4000)) + "px";
      }
    }
  });
})();
