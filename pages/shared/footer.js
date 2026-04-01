/* ========================================================
   footer.js  — 푸터 + 위험고지 모듈
   사용: <div id="module-footer"></div>
   ======================================================== */
(function () {

  function renderFooter() {
    return '' +
      '<footer>' +
      '  <div class="footer-inner">' +
      '    <div class="footer-nav">' +
      '      <a href="/pages/company.html">회사소개</a>' +
      '      <a href="#">개인정보처리방침</a>' +
      '      <a href="#">이메일무단수집거부</a>' +
      '    </div>' +
      '    <div class="footer-company">MD 갤럭시트레이더</div>' +
      '    <div class="footer-meta">사업자번호 : 110-41-05032 &nbsp; 대표자 : 정민섭</div>' +
      '    <div class="footer-copy">COPYRIGHT(c) 2022 MD 갤럭시트레이더 ALL RIGHTS RESERVED.</div>' +
      '  </div>' +
      '</footer>' +
      '<div class="risk-section">' +
      '  <div class="risk-inner">' +
      '    <h4>위험 고지</h4>' +
      '    <p>MD 갤럭시트레이더는 최상의 서비스와 최고의 기술지원을 위해 투자합니다. 따라서 큰 주가 변동에서도 안정된 체결과 주문 에러가 일어나지 않습니다.<br>다만 큰 유동성의 상품은 단점으로 작용될 수 있습니다. 거래를 결정하기 전, 본인의 투자 목표와 경험, 수반되는 위험 수준을 충분히 고려하여 접근하셔야합니다.<br>MD 갤럭시트레이더는 본인이 필요한 경우 독립적인 투자 상담 및 전문적인 트레이딩을 무한 지원해드립니다.</p>' +
      '  </div>' +
      '</div>';
  }

  function init() {
    var el = document.getElementById('module-footer');
    if (!el) return;
    el.innerHTML = renderFooter();
  }

  init();
})();
