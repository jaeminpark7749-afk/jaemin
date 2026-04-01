$(document).ready(function() {

    var $panel = $(".popup_panel1");

    var $panelContents = $panel.find(".popup_contents");

    $("#ct2 .flex_box>.title>a>span").on("click", function(e) {

        // 레이어 팝업 열기
        //$panel.fadeIn(20000);
        $panel.show();
    });

    // 팝업 닫기 이벤트 정의
    $(".popup_panel1 #btn_popup_close").on("click", popupClose);
    $(".popup_panel1 .close_btn").on("click", popupClose);

    // 팝업 배경 클릭 이벤트 정의
    $panel.find(".popup_bg").on("click", popupClose);

    function popupClose(e) {

        //$panel.fadeOut();
        $panel.hide();

        // 이벤트 기본 동작 중단
        //e.preventDefault();
    }
});
$(function() {
    $(".popup_bg").click(function() {
        $('body').css({
            'overflow': ''
        });
    });
});
$(function() {
    $("#btn_popup_close").click(function() {
        $('body').css({
            'overflow': ''
        });
    });
});
$(function() {
    $(".popup_panel1 .close_btn").click(function() {
        $('body').css({
            'overflow': ''
        });
    });
});