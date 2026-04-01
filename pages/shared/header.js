/* ========================================================
   header.js  — 헤더(원본+고정+드로어+모달) 모듈
   사용: <div id="module-header" data-page="home|goods|company"></div>
   ======================================================== */
(function () {

  var userPresenceSocket = null;
  var userPresenceRetryTimer = null;
  var currentUserLoginId = '';

  function disconnectUserPresenceSocket() {
    if (userPresenceRetryTimer) {
      clearTimeout(userPresenceRetryTimer);
      userPresenceRetryTimer = null;
    }
    if (userPresenceSocket) {
      try { userPresenceSocket.close(); } catch (_e) {}
      userPresenceSocket = null;
    }
  }

  function connectUserPresenceSocket(user) {
    if (!user || !user.loginId) {
      disconnectUserPresenceSocket();
      return;
    }

    currentUserLoginId = String(user.loginId);
    if (userPresenceSocket) {
      return;
    }

    var protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
    var wsUrl = protocol + '//' + location.host + '/user-presence-ws';
    var ws = new WebSocket(wsUrl);
    userPresenceSocket = ws;

    ws.onclose = function () {
      if (userPresenceSocket !== ws) return;
      userPresenceSocket = null;
      if (userPresenceRetryTimer) clearTimeout(userPresenceRetryTimer);
      userPresenceRetryTimer = setTimeout(function () {
        userPresenceRetryTimer = null;
        if (currentUserLoginId) {
          connectUserPresenceSocket({ loginId: currentUserLoginId });
        }
      }, 3000);
    };

    ws.onerror = function () {
      try { ws.close(); } catch (_e) {}
    };
  }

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
      '      <div id="login-msg" class="modal-msg"></div>' +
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
      '      <div class="modal-form-group"><label>생년월일 <span class="req">•</span></label><input type="date" id="join-birth" name="birth" placeholder="생년월일"></div>' +
      '      <div class="modal-form-group"><label>은행명 <span class="req">•</span></label><select id="join-bank" name="bank"><option value="">-선택-</option><option>국민은행</option><option>신한은행</option><option>우리은행</option><option>하나은행</option><option>기업은행</option><option>농협은행</option><option>카카오뱅크</option><option>토스뱅크</option><option>케이뱅크</option><option>새마을금고</option><option>수협은행</option><option>부산은행</option><option>대구은행</option><option>경남은행</option><option>광주은행</option><option>전북은행</option><option>제주은행</option><option>우체국</option></select></div>' +
      '      <div class="modal-form-group"><label>계좌번호 <span class="req">•</span></label><input type="text" id="join-account" name="account" placeholder="계좌번호"></div>' +
      '      <div class="modal-form-group"><label>예금주 <span class="req">•</span></label><input type="text" id="join-owner" name="owner" placeholder="예금주"></div>' +
      '      <div class="modal-form-group"><label>지점 코드</label><input type="text" id="join-code" name="code" placeholder="지점 코드"></div>' +
      '      <div id="join-msg" class="modal-msg"></div>' +
      '      <button class="modal-submit-btn" type="submit">가입하기</button>' +
      '    </form>' +
      '  </div>' +
      '</div>';
  }

function bindForms() {
    /* ── 로그인 폼 ── */
    var loginForm = document.getElementById('login-form');
    if (loginForm) {
      loginForm.addEventListener('submit', function(e) {
        e.preventDefault();
        var loginId = (document.getElementById('login-id').value || '').trim();
        var password = document.getElementById('login-pw').value || '';
        var keepLogin = document.getElementById('login-keep').checked;
        var msgEl = document.getElementById('login-msg');

        function setMsg(txt, type) { 
          if(msgEl){ 
            msgEl.textContent = txt; 
            msgEl.className = 'modal-msg ' + type; 
          } 
        }

        if (!loginId || !password) { 
          setMsg('아이디와 비밀번호를 입력해 주세요.', 'error'); 
          return; 
        }

        var btn = loginForm.querySelector('.modal-submit-btn');
        if (btn) btn.disabled = true;

        fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ loginId: loginId, password: password, keepLogin: keepLogin })
        })
        .then(function(r) { 
          return r.json().then(function(d){ 
            return { ok: r.ok, data: d }; 
          }); 
        })
        .then(function(res) {
          if (res.ok) {
            setMsg('로그인 완료!', 'ok');
            setTimeout(function(){ location.reload(); }, 600);
          } else {
            setMsg(res.data.message || '로그인에 실패했습니다.', 'error');
            if (btn) btn.disabled = false;
          }
        })
        .catch(function(){ 
          setMsg('네트워크 오류가 발생했습니다.', 'error'); 
          if(btn) btn.disabled = false; 
        });
      });
    }

    /* ── 회원가입 폼 ── */
    var joinForm = document.getElementById('join-form');
    if (joinForm) {
      joinForm.addEventListener('submit', function(e) {
        e.preventDefault();

        var v = function(id){ return ((document.getElementById(id)||{}).value||'').trim(); };

        var loginId         = v('join-id');
        var password        = v('join-pw');
        var passwordConfirm = v('join-pw2');
        var name            = v('join-nick');
        var email           = v('join-email');
        var phone           = v('join-phone');
        var birthDate       = v('join-birth');
        var bankName        = v('join-bank');
        var accountNumber   = v('join-account');
        var accountHolder   = v('join-owner');
        var referrerInput   = document.getElementById('join-code');
        var referrer        = v('join-code') || 'good';

        var msgEl = document.getElementById('join-msg');
        function setMsg(txt, type) {
          if (msgEl) {
            msgEl.textContent = txt;
            msgEl.className = 'modal-msg ' + type;
          }
        }

        if (!loginId || !password || !name || !phone || !birthDate || !bankName || !accountNumber || !accountHolder) {
          setMsg('필수 항목을 모두 입력해 주세요.', 'error');
          return;
        }
        if (password !== passwordConfirm) {
          setMsg('비밀번호 확인이 일치하지 않습니다.', 'error');
          return;
        }

        var btn = joinForm.querySelector('.modal-submit-btn');
        if (btn) btn.disabled = true;

        fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            loginId, password, passwordConfirm, name, email, phone, 
            birthDate, bankName, accountNumber, accountHolder, referrer
          })
        })
        .then(function(r) { 
          return r.json().then(function(d){ 
            return { ok: r.ok, data: d }; 
          }); 
        })
        .then(function(res) {
          if (res.ok || res.data?.success === true) {
            joinForm.reset();
            alert('가입 신청이 완료되었습니다. 관리자 승인 후 로그인할 수 있습니다.');
            
            setTimeout(function() {
              if (typeof closeJoin === 'function') closeJoin();
            }, 700);
          } else {
            setMsg(res.data.message || '가입에 실패했습니다.', 'error');
          }
          if (btn) btn.disabled = false;
        })
        .catch(function(){ 
          setMsg('네트워크 오류가 발생했습니다.', 'error'); 
          if(btn) btn.disabled = false; 
        });
      });
    }
  }

  function checkSessionAndUpdateHeader() {
    fetch('/api/auth/session', { credentials: 'include' })
      .then(function(r) { return r.ok ? r.json() : null; })
      .then(function(data) {
        if (!data || !data.user) {
          currentUserLoginId = '';
          disconnectUserPresenceSocket();
          return;
        }
        connectUserPresenceSocket(data.user);
        var displayName = data.user.name || data.user.loginId;
        function makeLogout(el, label) {
          if (!el) return;
          /* cloneNode로 기존 addEventListener 리스너 모두 제거 후 교체 */
          var clone = el.cloneNode(true);
          el.parentNode.replaceChild(clone, el);
          var span = clone.querySelector('span');
          if (span) span.textContent = label;
          clone.addEventListener('click', function(e) {
            e.preventDefault();
            currentUserLoginId = '';
            disconnectUserPresenceSocket();
            fetch('/api/auth/logout', { method:'POST', credentials:'include' })
              .then(function(){ location.reload(); });
          });
          return clone;
        }
        /* PC 헤더: 로그인 버튼 → 이름 표시, 회원가입 → 로그아웃 */
        ['header-login-btn','header-login-btn2'].forEach(function(id){
          var el = document.getElementById(id);
          if (!el) return;
          var span = el.querySelector('span');
          if (span) span.textContent = displayName;
          el.onclick = function(e){ e.preventDefault(); };
        });
        makeLogout(document.getElementById('header-join-btn'), '로그아웃');
        makeLogout(document.getElementById('header-join-btn2'), '로그아웃');
        /* 모바일 드로어 */
        var notice = document.querySelector('.drawer-login-notice');
        var dlb    = document.getElementById('drawer-login-btn');
        var djb    = document.getElementById('drawer-join-btn');
        if (notice) notice.textContent = displayName + '님 환영합니다';
        if (dlb) {
          /* cloneNode로 openLogin 리스너 제거 후 로그아웃으로 교체 */
          var dlbClone = dlb.cloneNode(true);
          dlb.parentNode.replaceChild(dlbClone, dlb);
          dlbClone.textContent = '로그아웃';
          dlbClone.addEventListener('click', function(){
            currentUserLoginId = '';
            disconnectUserPresenceSocket();
            fetch('/api/auth/logout',{method:'POST',credentials:'include'}).then(function(){ location.reload(); });
          });
        }
        if (djb) djb.style.display = 'none';
      })
      .catch(function(){});
  }

  function initHeaderEvents() {
    var overlay    = document.getElementById('drawer-overlay');
    var drawer     = document.getElementById('mobile-drawer');
    var openBtns   = [document.getElementById('drawer-open-btn'), document.getElementById('drawer-open-btn2')];
    var closeBtn   = document.getElementById('drawer-close-btn');
    var loginModal = document.getElementById('login-modal-overlay');
    var joinModal  = document.getElementById('join-modal-overlay');

    function openDrawer() {
      drawer.classList.add('open');
      overlay.style.display = 'block';
      document.body.style.overflow = 'hidden';
    }
    function closeDrawer() {
      drawer.classList.remove('open');
      overlay.style.display = 'none';
      document.body.style.overflow = '';
    }
    function openLogin() {
      closeDrawer();
      loginModal.classList.add('open');
      document.body.style.overflow = 'hidden';
    }
    function closeLogin() {
      loginModal.classList.remove('open');
      document.body.style.overflow = '';
    }
    function openJoin() {
      closeDrawer();
      closeLogin();
      joinModal.classList.add('open');
      document.body.style.overflow = 'hidden';
    }
    function closeJoin() {
      joinModal.classList.remove('open');
      document.body.style.overflow = '';
    }

    openBtns.forEach(function(btn){ if(btn) btn.addEventListener('click', openDrawer); });
    if(closeBtn) closeBtn.addEventListener('click', closeDrawer);
    if(overlay)  overlay.addEventListener('click', closeDrawer);

    var dlb = document.getElementById('drawer-login-btn');
    var djb = document.getElementById('drawer-join-btn');
    if(dlb) dlb.addEventListener('click', openLogin);
    if(djb) djb.addEventListener('click', function(e){ e.preventDefault(); openJoin(); });

    ['header-login-btn','header-login-btn2'].forEach(function(id){
      var el = document.getElementById(id);
      if(el) el.addEventListener('click', function(e){ e.preventDefault(); openLogin(); });
    });
    ['header-join-btn','header-join-btn2'].forEach(function(id){
      var el = document.getElementById(id);
      if(el) el.addEventListener('click', function(e){ e.preventDefault(); openJoin(); });
    });

    var lmc = document.getElementById('login-modal-close');
    var jmc = document.getElementById('join-modal-close');
    if(lmc) lmc.addEventListener('click', closeLogin);
    if(jmc) jmc.addEventListener('click', closeJoin);

    var ltj = document.getElementById('login-to-join');
    if(ltj) ltj.addEventListener('click', function(e){ e.preventDefault(); openJoin(); });

    /* 오버레이 클릭 감지 — mousedown 시작점도 overlay여야 닫힘 (드래그 실수 방지) */
    var loginMdTarget = null;
    var joinMdTarget  = null;
    if(loginModal) {
      loginModal.addEventListener('mousedown', function(e){ loginMdTarget = e.target; });
      loginModal.addEventListener('click', function(e){ if(e.target === loginModal && loginMdTarget === loginModal) closeLogin(); });
    }
    if(joinModal) {
      joinModal.addEventListener('mousedown', function(e){ joinMdTarget = e.target; });
      joinModal.addEventListener('click',  function(e){ if(e.target === joinModal  && joinMdTarget  === joinModal)  closeJoin(); });
    }

    document.addEventListener('keydown', function(e){
      if(e.key === 'Escape'){ closeDrawer(); closeLogin(); closeJoin(); }
    });
  }

  function setReferrerCode() {
    console.log('setReferrerCode called');
    var refInput = document.getElementById('join-code');
    console.log('refInput:', refInput);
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

  function init() {
    var el = document.getElementById('module-header');
    if (!el) return;
    var page = el.dataset.page || 'home';
    el.innerHTML = renderHeader(page);
    initHeaderEvents();
    bindForms();
    checkSessionAndUpdateHeader();
    // 회원가입 모달 열릴 때마다 추천인 코드 세팅
    document.addEventListener('click', function(e) {
      if (e.target && (
        e.target.id === 'header-join-btn' ||
        e.target.id === 'header-join-btn2' ||
        e.target.id === 'drawer-join-btn' ||
        e.target.id === 'login-to-join'
      )) {
        setTimeout(setReferrerCode, 100); // 모달 렌더 후 적용
      }
    });
    // 혹시 모달이 이미 열려있으면 적용
    setTimeout(setReferrerCode, 500);
    window.addEventListener('beforeunload', disconnectUserPresenceSocket);
    window.__MRZ_HEADER_ACTIVE = true;
  }

  init();
})();
