/* ========================================================
   ticker.js  — TradingView 티커 모듈
   사용: <div id="module-ticker"></div>
   ======================================================== */
(function () {

  var TICKER_SRC = "https://s.tradingview.com/embed-widget/ticker-tape/?locale=kr#%7B%22symbols%22%3A%5B%7B%22title%22%3A%22S%26P%20500%22%2C%22proName%22%3A%22FOREXCOM%3ASPXUSD%22%2C%22url%22%3A%22http%3A%2F%2Fdaol.hdkorea.net%2F%3Ftvwidgetsymbol%3D%23%22%7D%2C%7B%22title%22%3A%22%EC%83%81%ED%95%98%EC%9D%B4%20%EC%BB%B4%ED%8F%AC%EC%A7%80%ED%8A%B8%22%2C%22proName%22%3A%22INDEX%3AXLY0%22%2C%22url%22%3A%22http%3A%2F%2Fdaol.hdkorea.net%2F%3Ftvwidgetsymbol%3D%23%22%7D%2C%7B%22title%22%3A%22EUR%2FUSD%22%2C%22proName%22%3A%22FX_IDC%3AEURUSD%22%2C%22url%22%3A%22http%3A%2F%2Fdaol.hdkorea.net%2F%3Ftvwidgetsymbol%3D%23%22%7D%2C%7B%22title%22%3A%22BTC%2FUSD%22%2C%22proName%22%3A%22BITFINEX%3ABTCUSD%22%2C%22url%22%3A%22http%3A%2F%2Fdaol.hdkorea.net%2F%3Ftvwidgetsymbol%3D%23%22%7D%2C%7B%22title%22%3A%22ETH%2FUSD%22%2C%22proName%22%3A%22BITFINEX%3AETHUSD%22%2C%22url%22%3A%22http%3A%2F%2Fdaol.hdkorea.net%2F%3Ftvwidgetsymbol%3D%23%22%7D%2C%7B%22description%22%3A%22NAQ100%22%2C%22proName%22%3A%22SWB%3ANAQ%22%2C%22url%22%3A%22http%3A%2F%2Fdaol.hdkorea.net%2F%3Ftvwidgetsymbol%3D%23%22%7D%2C%7B%22description%22%3A%22GOLD%22%2C%22proName%22%3A%22TVC%3AGOLD%22%2C%22url%22%3A%22http%3A%2F%2Fdaol.hdkorea.net%2F%3Ftvwidgetsymbol%3D%23%22%7D%2C%7B%22description%22%3A%22Crude%20Oil%22%2C%22proName%22%3A%22FOREXCOM%3AUSOIL%22%2C%22url%22%3A%22http%3A%2F%2Fdaol.hdkorea.net%2F%3Ftvwidgetsymbol%3D%23%22%7D%2C%7B%22description%22%3A%22USD%2FKRW%22%2C%22proName%22%3A%22USDKRW%22%2C%22url%22%3A%22http%3A%2F%2Fdaol.hdkorea.net%2F%3Ftvwidgetsymbol%3D%23%22%7D%5D%2C%22isTransparent%22%3Afalse%2C%22displayMode%22%3A%22compact%22%2C%22colorTheme%22%3A%22dark%22%2C%22width%22%3A%22100%25%22%2C%22height%22%3A74%2C%22utm_source%22%3A%22enters.kr%22%2C%22utm_medium%22%3A%22widget%22%2C%22utm_campaign%22%3A%22ticker-tape%22%2C%22page-uri%22%3A%22enters.kr%2F%22%7D";

  function renderTicker() {
    return '' +
      '<div id="ticker-wrap">' +
      '  <div class="ticker-top-mask"></div>' +
      '  <iframe id="tv-ticker-frame" src="' + TICKER_SRC + '" title="TradingView Ticker Tape" frameborder="0" scrolling="no" allowtransparency="true"></iframe>' +
      '</div>';
  }

  function init() {
    var el = document.getElementById('module-ticker');
    if (!el) return;
    el.innerHTML = renderTicker();
  }

  init();
})();
