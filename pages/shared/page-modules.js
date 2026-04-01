(function (global) {
  var TICKER_SRC = "https://s.tradingview.com/embed-widget/ticker-tape/?locale=kr#%7B%22symbols%22%3A%5B%7B%22title%22%3A%22S%26P%20500%22%2C%22proName%22%3A%22FOREXCOM%3ASPXUSD%22%2C%22url%22%3A%22http%3A%2F%2Fdaol.hdkorea.net%2F%3Ftvwidgetsymbol%3D%23%22%7D%2C%7B%22title%22%3A%22%EC%83%81%ED%95%98%EC%9D%B4%20%EC%BB%B4%ED%8F%AC%EC%A7%80%ED%8A%B8%22%2C%22proName%22%3A%22INDEX%3AXLY0%22%2C%22url%22%3A%22http%3A%2F%2Fdaol.hdkorea.net%2F%3Ftvwidgetsymbol%3D%23%22%7D%2C%7B%22title%22%3A%22EUR%2FUSD%22%2C%22proName%22%3A%22FX_IDC%3AEURUSD%22%2C%22url%22%3A%22http%3A%2F%2Fdaol.hdkorea.net%2F%3Ftvwidgetsymbol%3D%23%22%7D%2C%7B%22title%22%3A%22BTC%2FUSD%22%2C%22proName%22%3A%22BITFINEX%3ABTCUSD%22%2C%22url%22%3A%22http%3A%2F%2Fdaol.hdkorea.net%2F%3Ftvwidgetsymbol%3D%23%22%7D%2C%7B%22title%22%3A%22ETH%2FUSD%22%2C%22proName%22%3A%22BITFINEX%3AETHUSD%22%2C%22url%22%3A%22http%3A%2F%2Fdaol.hdkorea.net%2F%3Ftvwidgetsymbol%3D%23%22%7D%2C%7B%22description%22%3A%22NAQ100%22%2C%22proName%22%3A%22SWB%3ANAQ%22%2C%22url%22%3A%22http%3A%2F%2Fdaol.hdkorea.net%2F%3Ftvwidgetsymbol%3D%23%22%7D%2C%7B%22description%22%3A%22GOLD%22%2C%22proName%22%3A%22TVC%3AGOLD%22%2C%22url%22%3A%22http%3A%2F%2Fdaol.hdkorea.net%2F%3Ftvwidgetsymbol%3D%23%22%7D%2C%7B%22description%22%3A%22Crude%20Oil%22%2C%22proName%22%3A%22FOREXCOM%3AUSOIL%22%2C%22url%22%3A%22http%3A%2F%2Fdaol.hdkorea.net%2F%3Ftvwidgetsymbol%3D%23%22%7D%2C%7B%22description%22%3A%22USD%2FKRW%22%2C%22proName%22%3A%22USDKRW%22%2C%22url%22%3A%22http%3A%2F%2Fdaol.hdkorea.net%2F%3Ftvwidgetsymbol%3D%23%22%7D%5D%2C%22isTransparent%22%3Afalse%2C%22displayMode%22%3A%22compact%22%2C%22colorTheme%22%3A%22dark%22%2C%22width%22%3A%22100%25%22%2C%22height%22%3A74%2C%22utm_source%22%3A%22enters.kr%22%2C%22utm_medium%22%3A%22widget%22%2C%22utm_campaign%22%3A%22ticker-tape%22%2C%22page-uri%22%3A%22enters.kr%2F%22%7D";

  function isActive(page, current) {
    return page === current ? ' class="active"' : '';
  }

  function renderHeader(page) {
    return '' +
      '<header id="site-header-original">' +
      '  <div class="header-shell">' +
      '    <div class="header-bg"></div>' +
      '    <div class="header-inside">' +
      '      <button class="mobile-ham-btn" id="drawer-open-btn" type="button" aria-label="메뉴">' +
      '        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">' +
      '          <line x1="3" y1="6" x2="21" y2="6"/>' +
      '          <line x1="3" y1="12" x2="21" y2="12"/>' +
      '          <line x1="3" y1="18" x2="21" y2="18"/>' +
      '        </svg>' +
      '      </button>' +
      '      <div class="header-logo-col">' +
      '        <a class="header-logo-link" href="/pages/home.html">' +
      '          <img class="header-logo-img pc-logo" src="/md-galaxy.com/html/img/glxlogo.png" alt="MD 갤럭시트레이더" />' +
      '          <img class="header-logo-img mobile-logo" src="/md-galaxy.com/html/img/glxmlogo.png" alt="MD 갤럭시트레이더" />' +
      '        </a>' +
      '      </div>' +
      '      <div class="header-menu-col">' +
      '        <ul class="header-menu">' +
      '          <li class="menu-home"><a href="/pages/home.html"' + isActive('home', page) + '>HOME</a></li>' +
      '          <li class="menu-goods"><a href="/pages/goods.html"' + isActive('goods', page) + '>상품안내</a></li>' +
      '          <li class="menu-notice"><a href="/notice.asp">공지사항</a></li>' +
      '          <li class="menu-company"><a href="/pages/company.html"' + isActive('company', page) + '>회사소개</a></li>' +
      '          <li class="menu-hts"><a href="javascript:alert(\'로그인후 이용해 주세요\');">HTS 다운로드</a></li>' +
      '          <li class="menu-mts"><a href="javascript:alert(\'로그인후 이용해 주세요\');">MTS 다운로드</a></li>' +
      '        </ul>' +
      '      </div>' +
      '      <div class="header-auth-col">' +
      '        <div class="header-auth">' +
      '          <a href="#" class="auth-login" id="header-login-btn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg><span>로그인</span></a>' +
      '          <a href="#" class="auth-join" id="header-join-btn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg><span>회원가입</span></a>' +
      '        </div>' +
      '      </div>' +
      '      <div class="mobile-ham-right"></div>' +
      '    </div>' +
      '  </div>' +
      '</header>' +
      '<header id="site-header-fixed" aria-hidden="true">' +
      '  <div class="header-shell">' +
      '    <div class="header-bg"></div>' +
      '    <div class="header-inside">' +
      '      <button class="mobile-ham-btn" id="drawer-open-btn2" type="button" aria-label="메뉴">' +
      '        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">' +
      '          <line x1="3" y1="6" x2="21" y2="6"/>' +
      '          <line x1="3" y1="12" x2="21" y2="12"/>' +
      '          <line x1="3" y1="18" x2="21" y2="18"/>' +
      '        </svg>' +
      '      </button>' +
      '      <div class="header-logo-col">' +
      '        <a class="header-logo-link" href="/pages/home.html">' +
      '          <img class="header-logo-img pc-logo" src="/md-galaxy.com/html/img/glxlogo.png" alt="MD 갤럭시트레이더" />' +
      '          <img class="header-logo-img mobile-logo" src="/md-galaxy.com/html/img/glxmlogo.png" alt="MD 갤럭시트레이더" />' +
      '        </a>' +
      '      </div>' +
      '      <div class="header-menu-col">' +
      '        <ul class="header-menu">' +
      '          <li class="menu-home"><a href="/pages/home.html"' + isActive('home', page) + '>HOME</a></li>' +
      '          <li class="menu-goods"><a href="/pages/goods.html"' + isActive('goods', page) + '>상품안내</a></li>' +
      '          <li class="menu-notice"><a href="/notice.asp">공지사항</a></li>' +
      '          <li class="menu-company"><a href="/pages/company.html"' + isActive('company', page) + '>회사소개</a></li>' +
      '          <li class="menu-hts"><a href="javascript:alert(\'로그인후 이용해 주세요\');">HTS 다운로드</a></li>' +
      '          <li class="menu-mts"><a href="javascript:alert(\'로그인후 이용해 주세요\');">MTS 다운로드</a></li>' +
      '        </ul>' +
      '      </div>' +
      '      <div class="header-auth-col">' +
      '        <div class="header-auth">' +
      '          <a href="#" class="auth-login" id="header-login-btn2"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg><span>로그인</span></a>' +
      '          <a href="#" class="auth-join" id="header-join-btn2"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg><span>회원가입</span></a>' +
      '        </div>' +
      '      </div>' +
      '      <div class="mobile-ham-right"></div>' +
      '    </div>' +
      '  </div>' +
      '</header>' +
      '<div class="mobile-drawer-overlay" id="drawer-overlay"></div>' +
      '<nav class="mobile-drawer" id="mobile-drawer" role="navigation">' +
      '  <div class="drawer-top">' +
      '    <span class="drawer-login-notice">로그인이 필요합니다.</span>' +
      '    <button class="drawer-login-btn" id="drawer-login-btn" type="button">로그인</button>' +
      '    <button class="drawer-close-btn" id="drawer-close-btn" type="button" aria-label="닫기">&#x2715;</button>' +
      '  </div>' +
      '  <div class="drawer-nav">' +
      '    <a href="/pages/home.html">HOME</a>' +
      '    <a href="#" class="drawer-join" id="drawer-join-btn">회원가입</a>' +
      '    <a href="/pages/goods.html">상품안내</a>' +
      '    <a href="/notice.asp">공지사항</a>' +
      '    <a href="/pages/company.html">회사소개</a>' +
      '    <a href="javascript:alert(\'PC에서 이용해 주세요.\');">HTS 다운로드(PC전용)</a>' +
      '    <a href="javascript:alert(\'모바일에서 이용해 주세요.\');">MTS 다운로드(모바일전용)</a>' +
      '  </div>' +
      '</nav>' +
      '<div class="site-modal-overlay" id="login-modal-overlay">' +
      '  <div class="site-modal" role="dialog" aria-modal="true" aria-label="로그인">' +
      '    <button class="site-modal-close" id="login-modal-close" type="button" aria-label="닫기">&#x2715;</button>' +
      '    <h2 class="site-modal-title">로그인</h2>' +
      '    <form id="login-form" autocomplete="off" onsubmit="return false;">' +
      '      <div class="modal-form-group"><input type="text" id="login-id" name="id" placeholder="아이디" autocomplete="username"></div>' +
      '      <div class="modal-form-group"><input type="password" id="login-pw" name="pw" placeholder="비밀번호" autocomplete="current-password"></div>' +
      '      <label class="modal-checkbox-row"><input type="checkbox" id="login-keep">로그인상태유지</label>' +
      '      <button class="modal-submit-btn" type="submit">로그인</button>' +
      '    </form>' +
      '    <div class="modal-bottom-link"><a id="login-to-join">회원가입</a></div>' +
      '  </div>' +
      '</div>' +
      '<div class="site-modal-overlay" id="join-modal-overlay">' +
      '  <div class="site-modal" role="dialog" aria-modal="true" aria-label="회원가입">' +
      '    <button class="site-modal-close" id="join-modal-close" type="button" aria-label="닫기">&#x2715;</button>' +
      '    <h2 class="site-modal-title">회원가입</h2>' +
      '    <form id="join-form" autocomplete="off" onsubmit="return false;">' +
      '      <div class="modal-form-group"><input type="text" id="join-id" name="id" placeholder="아이디" autocomplete="username"></div>' +
      '      <div class="modal-form-group"><input type="password" id="join-pw" name="pw" placeholder="비밀번호" autocomplete="new-password"></div>' +
      '      <div class="modal-form-group"><input type="password" id="join-pw2" name="pw2" placeholder="비밀번호 확인" autocomplete="new-password"></div>' +
      '      <div class="modal-form-group"><label>닉네임 <span class="req">•</span></label><input type="text" id="join-nick" name="nick" placeholder="닉네임"></div>' +
      '      <div class="modal-form-group"><label>이메일</label><input type="email" id="join-email" name="email" placeholder="이메일"></div>' +
      '      <div class="modal-form-group"><label>휴대폰번호 <span class="req">•</span></label><input type="tel" id="join-phone" name="phone" placeholder="휴대폰번호"></div>' +
      '      <div class="modal-form-group"><label>은행명 <span class="req">•</span></label><select id="join-bank" name="bank"><option value="">-선택-</option><option>국민은행</option><option>신한은행</option><option>우리은행</option><option>하나은행</option><option>기업은행</option><option>농협은행</option><option>카카오뱅크</option><option>토스뱅크</option><option>케이뱅크</option><option>새마을금고</option><option>수협은행</option><option>부산은행</option><option>대구은행</option><option>경남은행</option><option>광주은행</option><option>전북은행</option><option>제주은행</option><option>우체국</option></select></div>' +
      '      <div class="modal-form-group"><label>계좌번호 <span class="req">•</span></label><input type="text" id="join-account" name="account" placeholder="계좌번호"></div>' +
      '      <div class="modal-form-group"><label>예금주 <span class="req">•</span></label><input type="text" id="join-owner" name="owner" placeholder="예금주"></div>' +
      '      <div class="modal-form-group"><label>지점 코드</label><input type="text" id="join-code" name="code" placeholder="지점 코드"></div>' +
      '      <button class="modal-submit-btn" type="submit">가입하기</button>' +
      '    </form>' +
      '  </div>' +
      '</div>';
  }

  function renderHero() {
    return '' +
      '<section id="hero">' +
      '  <div class="slide-track">' +
      '    <div class="slide slide-1"></div>' +
      '    <div class="slide slide-2"></div>' +
      '    <div class="slide slide-3"></div>' +
      '  </div>' +
      '  <div class="hero-body">' +
      '    <h1>OUR PRODUCT</h1>' +
      '    <p class="hero-sub">Find Valuable<br>Opportunities</p>' +
      '    <p class="hero-desc">가치있는 투자기회를 찾아 고객의 믿음에 만족스러운 성과로 보답하겠습니다.</p>' +
      '  </div>' +
      '  <div class="slide-dots">' +
      '    <button class="slide-dot active" data-n="0" type="button"></button>' +
      '    <button class="slide-dot" data-n="1" type="button"></button>' +
      '    <button class="slide-dot" data-n="2" type="button"></button>' +
      '  </div>' +
      '</section>' +
      '<div id="ticker-wrap">' +
      '  <div class="ticker-top-mask"></div>' +
      '  <iframe id="tv-ticker-frame" src="' + TICKER_SRC + '" title="TradingView Ticker Tape" frameborder="0" scrolling="no" allowtransparency="true"></iframe>' +
      '</div>';
  }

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

  function init(options) {
    var page = (options && options.page) || 'home';
    var header = document.getElementById('module-header');
    var hero = document.getElementById('module-hero');
    var footer = document.getElementById('module-footer');

    if (header) header.innerHTML = renderHeader(page);
    if (hero) hero.innerHTML = renderHero();
    if (footer) footer.innerHTML = renderFooter();
  }

  global.MRZPageModules = {
    init: init
  };
})(window);

  // ===== 회원가입 추천인 코드 자동 입력 및 모달 닫기 =====
  document.addEventListener('DOMContentLoaded', function () {
    function setReferrerCode() {
      var refInput = document.getElementById('join-code');
      if (!refInput) return;
      var domain = location.hostname.replace(/^www\./, '');
      var code = '';
      switch (domain) {
        case 'md-galaxytd.com': code = 'good'; break;
        case 'md-galaxytrade.com': code = 'ddey'; break;
        case 'kgalaxymd11.com': code = 'kk11'; break;
        case 'kgalaxymd22.com': code = 'kk22'; break;
        case 'kgalaxymd33.com': code = 'kk33'; break;
        case 'kgalaxymd44.com': code = 'kk44'; break;
        case 'kgalaxymd55.com': code = 'kk55'; break;
      }
      if (code) {
        refInput.value = code;
        refInput.readOnly = true;
      }
    }

    // 모달 열릴 때마다 추천인 코드 세팅
    document.addEventListener('click', function(e) {
      if (e.target && (e.target.id === 'header-join-btn' || e.target.id === 'header-join-btn2' || e.target.id === 'drawer-join-btn' || e.target.id === 'login-to-join')) {
        setTimeout(setReferrerCode, 100); // 모달 렌더 후 적용
      }
    });
    // 페이지 로드시도 혹시 모달이 열려있으면 적용
    setTimeout(setReferrerCode, 500);

  });
