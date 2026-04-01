<!--
	function MM_swapImgRestore() { //v3.0
		var i,x,a=document.MM_sr;
		for(i=0;a&&i<a.length&&(x=a[i])&&x.oSrc;i++) x.src=x.oSrc;
	}
	function MM_preloadImages() { //v3.0
		var d=document;
		if(d.images){
			if(!d.MM_p) d.MM_p=new Array();
			var i,j=d.MM_p.length,a=MM_preloadImages.arguments;
			for(i=0; i<a.length; i++)
				if (a[i].indexOf("#")!=0){
					d.MM_p[j]=new Image;
				d.MM_p[j++].src=a[i];
			}
		}
	}

	function MM_findObj(n, d) { //v4.01
		var p,i,x;
		if(!d) d = document;
		if((p=n.indexOf("?"))>0&&parent.frames.length) {
			d=parent.frames[n.substring(p+1)].document;
			n=n.substring(0,p);
		}
		if(!(x=d[n])&&d.all) x=d.all[n];
		for (i=0;!x&&i<d.forms.length;i++) x=d.forms[i][n];
			for(i=0;!x&&d.layers&&i<d.layers.length;i++) x=MM_findObj(n,d.layers[i].document);
			if(!x && d.getElementById) x=d.getElementById(n);
			return x;
	}

	function MM_swapImage() { //v3.0
		var i,j=0,x,a=MM_swapImage.arguments;
		document.MM_sr = new Array;
		for(i=0;i<(a.length-2);i+=3)
			if ((x=MM_findObj(a[i]))!=null){
				document.MM_sr[j++]=x;
			if(!x.oSrc) x.oSrc=x.src;
			x.src=a[i+2];
		}
	}
	function memo_popup() {
		window.open("/memo/memo_list.asp", "memo", "width=617, height=460, scrollbars=yes");
	}
	function doBlink() {
		var blink = document.getElementsByTagName("blink");
		for (var i=0; i<blink.length; i++) {
			blink[i].style.visibility = blink[i].style.visibility == "" ? "hidden" : ""; 
		}
	}
	var obj;
	var iDate;
	var iTime;
	var now = new Date();

	function junTime() {
		
		$.get("/getTime.asp?2013", {
		}, function(xml) {
			var obj = xml;

			// return value 를 obj에 넣음.
			now.setYear( obj.substr(0,4) );     // 년도 설정
			now.setMonth( obj.substr(5,2) );    // 월 설정
			now.setDate( obj.substr(8,2) );     // 날짜 설정
			now.setHours( obj.substr(11,2) );   // 시간 설정
			now.setMinutes( obj.substr(14,2) );   // 분 설정
			now.setSeconds( obj.substr(17,2) );   // 초 설정

			realTime();               // 서버시간을 세팅완료후 realTime() 호출
		});
	}

	// 1초마다 시간 갱신
	function realTime() {
		now.setTime( Date.parse(now)+1000 );      // 현재시간 + 1초
		iDate = now.getFullYear() + '-'               // 날자값 정리
			+ twoDigit( now.getMonth().toString() ) + '-'
			+ twoDigit( now.getDate().toString() );
			
		ho = twoDigit( now.getHours().toString());    // 시간값 정리
		mi = twoDigit( now.getMinutes().toString());
		se = twoDigit( now.getSeconds().toString());

		if (ho < 10) "0" + ho;
		if (mi < 10) "0" + mi;
		if (se < 10) "0" + se;
		
		$("#td_date").text(iDate);
		$("#td_hour").text(ho);
		$("#td_minute").text(mi);
		$("#td_second").text(se);

		window.setTimeout( realTime, 1000);       // 1초마다 realTime() 호출
	}

	// 1자리로 되어 있다면 2자리로 변환
	function twoDigit(oj) {
		if(oj.length == 1) return '0'+oj;
		else return oj;
	}
//-->