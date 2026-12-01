# 기능 명세서

의료 영상 학습 앱. 로그인 후 부위·영상 종류에 맞는 문제를 풀고, ROI를 그려 제출한 뒤 채점 결과를 본다. `[x]`는 지금 코드에 있는 동작, `[ ]`는 아직 구현할 동작이다.

## 공통

- [x] 백엔드 주소는 `src/apiBase.js`의 `API_BASE` 한곳이다. 빌드가 `VUE_APP_API_BASE`를 `https://d180iw8imfaysk.cloudfront.net`으로 넣는다. 학습 요청은 로컬과 클라우드플레어 모두 이 주소를 직접 부른다. 화면 호스트가 다르면 로그인·마이페이지는 `/__api`로 보내고 워커가 같은 CloudFront로 넘긴다. `/stylesheets` 문제 영상은 워커가 NCloud `biz02gj`로 넘긴다. 화면 호스트를 API로 쓰지 않고, `:8000`으로 바꾸지도 않는다. 기본 백엔드가 이 PC일 때만, 다른 호스트로 열면 그 호스트의 8000포트다. `vue.config.js`의 `ACCOUNT_PROXY_TARGET`과 `/__api` 기본값도 같은 주소다. 두 origin이 다르면 로그인을 막는다. `?api=`와 `localStorage` 키 `medlens_api_base`는 쓰지 않고, 실행 설정과 다른 저장값은 지운다. 팝업·문의·오늘 현황·리뷰노트·학습 기록·채점 이미지·문제·채점·용어 요청이 이 값을 붙인다
- [x] `API_BASE`는 https 절대 주소라 `apiCredentials()`가 `same-origin`이다. 크로스 오리진에 쿠키를 붙이면 CORS `*` 때문에 요청이 실패한다. 로그아웃은 `POST /logout` 후 `medlens_user`를 지운다
- [x] 안내 알림은 브라우저 `alert` 대신 SweetAlert2다. 호출은 `src/notify.js`의 `showMessage`만 사용한다
- [x] `/` 는 세션이 있으면 `/main`, 없으면 소개 원페이지(`IntroPage`)다
- [x] 로그아웃은 서버 `POST /logout` 후 `medlens_user`와 `medlens.review`를 지우고 `/login`으로 간다
- [x] `/medical`, `/medical/review`, `/main`, `/learning`, `/note`, `/history`, `/glossary` 는 세션이 없으면 `/login`으로 보낸다
- [x] `/main`, `/learning`, `/medical`, `/medical/review`, `/analyze`, `/note`, `/history`, `/glossary`는 `src/components/main/PageFrame.vue`가 붙이는 `MainHeader`를 쓴다. 로고 Mediscan Note, 학습, 용어 사전, 리뷰노트, 화면 분석, 마이페이지, 문의하기, 이름·로그아웃이 같다. 로고는 `src/components/main/BrandMark.vue`다. 흰 배경에서는 Medi가 남색, scan이 파랑, Note가 청록이고, 로그인·가입의 어두운 배경에서는 흰 글씨에 scan만 청록이다. 로고를 누르면 `/main`으로 간다. "화면 분석"은 `/analyze`로, "용어 사전"은 `/glossary`로 이동한다
- [x] 헤더 "문의하기"는 그 페이지에서 채팅 창을 연다
- [x] 풀이 화면의 "가이드"는 케이스 정보 줄에 있고, 원/박스 드래그, 제출, 리뷰 순서를 패널로 보여 준다

## 메인 홈 `/main`

- [x] 세션 이름으로 "안녕하세요, {이름}님"을 보여 준다
- [x] "학습하기"와 "학습 시작"은 `/learning`으로 이동한다
- [x] 헤더에 Mediscan Note, 학습, 용어 사전, 리뷰노트, 화면 분석, 마이페이지, 사용자 메뉴(로그아웃)를 보여 준다. 로고를 누르면 `/main`으로 간다. "용어 사전"은 `/glossary`로, "화면 분석"은 `/analyze`로 이동한다
- [x] 오늘의 학습 현황은 세션 `idx`로 `GET /learning/today?user_idx=`를 호출해 오늘 제출이 있는 부위만 학습 시간·학습 문제·일치률로 보여 준다
- [x] 부위마다 학습 시간·학습 문제·일치률을 보여 준다
- [x] 헤더 "리뷰노트"와 홈의 리뷰노트 카드는 `/note`로 이동한다
- [x] 홈의 학습 기록 카드는 `/history`로 이동한다
- [x] 홈의 화면 분석 카드는 `/analyze`로 이동한다
- [x] 헤더 "마이페이지"는 `/mypage`로 이동한다. 화면 내용의 연결 상태는 아래 마이페이지 절을 본다
- [x] 이벤트 팝업은 `GET ${API_BASE}/popups` 목록을 화면 왼쪽 위부터 여러 장 띄운다. 제목 줄을 끌어 각 팝업을 옮길 수 있다. ×·닫기는 그 팝업만 지금 화면에서 닫고, "오늘 하루 보지 않기"는 그 팝업만 오늘 다시 뜨지 않는다
- [x] `pp_link`가 있을 때만 "참여하기"를 보여 준다. http 주소는 새 탭, 그 외 경로는 앱 안에서 이동한다
- [x] 헤더 "문의하기"는 채팅 창을 연다. `GET /qa?user_idx=`로 최근 문의를 보여주고, 첫 글은 `POST /qa`, 이어서 쓴 글은 `POST /qa/{idx}/messages`로 보낸다

## 학습 설정 `/learning`

- [x] 부위(뇌·흉부·복부·무릎)를 하나만 고른다
- [x] 영상 종류는 부위에 맞는 것만 보여 준다 (뇌: CT·MRI, 복부: CT만, 흉부: X-ray만, 무릎: MRI만)
- [x] 영상 종류를 하나만 고른다
- [x] 처음에는 부위·영상 종류가 선택되지 않고 "학습 시작"은 꺼져 있다
- [x] 부위와 영상 종류가 모두 있으면 "학습 시작"이 켜진다
- [x] "학습 시작"은 고른 `region`, `type`으로 `/medical`에 간다
- [x] 화면이 짧아도 "학습 시작"은 패널 아래에 고정되고, 부위·영상 선택만 스크롤한다
- [x] 사이드바 "학습 기록"은 `/history`로 이동한다
- [ ] 북마크·리포트·설정 화면으로 이동한다

## 소개 `/`

- [x] 로그인 전 원페이지다. 세션이 있으면 `/main`으로 보낸다
- [x] 헤더에 Mediscan Note, 서비스 소개·사용 방법·이용 안내·FAQ 앵커, 로그인 링크가 있다
- [x] 히어로에서 무료로 시작하기는 `/signup`, 하단·헤더 로그인은 `/login`으로 간다
- [x] 사용 방법(부위 선택·ROI 표시·채점 확인), 핵심 기능(영상 학습·ROI·리뷰·용어 사전·리뷰노트), 이용 안내(모달리티), FAQ, 하단 CTA를 한 페이지에 둔다
- [x] 핵심 기능 카드마다 링크 버튼이 있다. 영상 학습·ROI·리뷰는 "자세히 보기", 용어 사전은 "사전 전체 보기", 리뷰노트는 "리뷰노트 보기"이며 모두 `/login`으로 간다
- [x] 히어로 오른쪽 원형 영상은 `public/intro/hero-xray.png`다
- [x] 화면은 `src/components/intro/IntroPage.vue`다. 로그인 세션 API는 호출하지 않는다

## 로그인 `/login`

- [x] 아이디, 비밀번호를 입력한다
- [x] `POST ${API_BASE}/login` 본문 `{ userId, userPw }`를 한 번 보낸다(`accountSession.login()`). 학습 서버는 `https://d180iw8imfaysk.cloudfront.net`이다. 화면 호스트가 다르면 브라우저 요청은 `/__api/login`이고 워커가 CloudFront `/login`으로 넘긴다. `/account-api/login`은 백엔드 경로가 아니다
- [x] 성공 응답(`ok`·양의 정수 `idx`·아이디)을 받으면 `GET ${API_BASE}/me`로 쿠키가 오가는지 본다. 같은 회원이면 `account_verified: true`로 저장한다. 다른 출처라 쿠키를 못 실어 401이면 로그인 응답의 회원 번호·아이디로 세션을 저장하고 `account_verified`는 false다. 그 뒤 `/main`으로 이동한다
- [x] 틀린 비밀번호·가짜 성공(HTML·깨진 JSON)·쿠키 확인 실패·다른 회원·두 백엔드 주소 불일치이면 세션을 저장하지 않고 고정 안내를 보여 준다(서버 원문은 쓰지 않는다)
- [x] 로그인·로그아웃·비밀번호 변경·정보 저장은 같은 브라우저의 모든 탭에서 한 번에 하나만 실행한다(Web Locks). 쿠키가 바뀌면 다른 탭에 알리고, 알림을 못 받은 탭도 돌아올 때 다시 확인한다
- [x] 이미 로그인된 사용자는 `/main`으로 보낸다
- [x] 가입 화면으로 이동하는 링크가 있다
- [x] '아이디 찾기 | 비밀번호 찾기' 링크로 `/find-id`·`/find-password` 에 간다
- [x] 로그아웃은 `POST ${API_BASE}/logout`(`credentials: 'include'`)로 서버 세션을 끝낸 뒤 `medlens_user`와 `medlens.review`를 지우고 `/login`으로 간다

## 회원가입 `/signup`

- [x] 1단계: 이메일 아이디, 메일로 받은 인증번호 8자리와 서버 확인, 비밀번호, 비밀번호 확인
- [x] 2단계: 이름(최대 5자), 생년월일, 학교, 전공
  - 생년월일은 숫자만 입력해도 YYYY-MM-DD 로 맞춰진다. 없는 날짜·미래·1900년 이전·만 14세 미만·덜 입력하면 칸 아래 빨간 안내가 나오고 가입 요청을 보내지 않는다. 서버는 형식·미래 날짜·만 14세 미만을 다시 검사한다. 1900년 하한은 화면 입력 정책이며 서버 계약에는 없다.
- [x] 1단계에서 필수값 누락과 비밀번호 불일치를 막는다
- [x] 2단계에서 `POST /signup`을 호출한다
  - 인증번호 확인은 POST /signup/email-code/verify다. 확인 완료 후 다음 단계로 이동한다. 이메일·번호를 바꾸면 확인 상태가 풀린다.
  - 발송은 `POST /signup/email-code`. 가입 요청은 6필드 + `recovery_answers` + `email_code`.
  - 성공 판정: 200 + JSON `ok:true` + 회원 번호 + 보낸 아이디와 같은 `user_id` + 이름 문자열이 모두 맞아야 성공이다. 성공이면 로그인 화면으로 보낸다.
  - 성공 모양이 아닌 200(HTML·빈 JSON·`ok:false`), 끊김, 15초 초과
    - '결과를 확인하지 못했어요'로 안내한다.
    - 자동 재전송·이동은 하지 않는다.
  - 409·422·503
    - 고정 문구로 안내한다. 서버가 보낸 문구는 그대로 보여 주지 않고, 422는 `{loc, code}`만 쓴다.
- [x] 비밀번호 찾기 질문 한 개 선택(`security_question_choice_v2`)
  - Q01 처음 다닌 초등학교 이름, Q02 어릴 때 사용하던 별명, Q03 어릴 때 살았던 동네 이름, Q04 내 보물 1호
  - 네 질문 중 하나를 선택한다. 선택한 질문의 답은 필수이고 입력한 그대로 보인다(가리지 않음).
  - 서버는 답을 해시로만 저장한다.
  - 영문 대소문자와 앞뒤·연속 공백은 구분하지 않는다.
  - 답은 저장소·주소에 쓰지 않는다.
  - **이 가입 화면은 복구 B와 이메일 인증이 모두 활성화된 백엔드가 필요하다.** 백엔드와 같은 전환 구간에 공개한다.

## 비밀번호 찾기 `/find-password`

- [x] 로그인 전 화면이다. 로그인 상태면 `/main` 으로 보낸다
- [x] 1단계 본인 확인: 이메일 아이디, 이름, 생년월일(숫자만 쳐도 YYYY-MM-DD, 형식·없는 날짜·미래면 빨간 안내)
- [x] Q01~Q04 중 가입할 때 고른 질문과 답 하나를 입력한다
  - 질문을 바꾸면 입력한 답을 지운다
  - 답은 입력한 그대로 보인다(가리지 않음)
  - 예전 '질문 세 개' 방식(security_questions_v1) 입력은 화면에서 뺐다. 서버는 그 방식을 계속 지원하지만, 그 방식으로 등록한 공유 DB 회원은 없다
- [x] '본인 확인'은 `POST /find-pw/verify` 다. 200 + JSON `ok:true` 일 때만 2단계로 간다
- [x] 2단계: 새 비밀번호·확인(4글자 이상, UTF-8 72바이트 이내, 두 칸 일치)
  - '비밀번호 변경'은 `POST /find-pw` 다. 같은 신원·답 + `user_pw`·`user_pw_confirm` 을 보낸다
  - 성공(200 + `ok:true`)이면 답·비밀번호를 지우고 `/login` 으로 간다
  - 404 면 1단계로 돌아가 다시 확인하게 한다
- [x] 안내
  - 404(틀린 정보·질문·답, 없는 계정 모두 같음), 429, 503, 422 를 고정 문구로 안내한다. 서버 문구·입력 값은 보여 주지 않는다
  - 성공 모양이 아닌 200, 끊김, 15초 초과는 '결과를 확인하지 못했어요'로 안내한다. 자동 재전송은 없다
- [x] 폼 기본 제출을 막는다. 답·비밀번호는 주소·저장소에 쓰지 않고 화면을 떠나면 지운다
- 쿠키·같은 출처 검사가 필요 없는 API 라 지금 구조(백엔드를 다른 출처로 호출)에서 동작한다

## 아이디 찾기 `/find-id`

- [x] 로그인 전 화면이다. 로그인 상태면 `/main` 으로 보낸다
- [x] 이름(최대 10자), 생년월일(숫자만 쳐도 YYYY-MM-DD, 형식·없는 날짜·미래면 빨간 안내)을 입력한다
- [x] '아이디 찾기'는 `POST /find-id` 다
  - 200 + JSON `ok:true` + `user_ids`(비어 있지 않은 배열)이고 **모든 항목이 서버 마스킹 모양**일 때만 결과를 보여 준다
    - 서버 규칙: `@` 앞부분의 앞 2자(2자 이하면 1자) + `***` + `@도메인`(기존 비이메일 아이디는 도메인 없음). 최대 257자
    - 모양이 다른 항목이 하나라도 있으면 전체를 '결과를 확인하지 못했어요'로 처리한다. 화면이 대신 가리지 않는다
  - 같은 이름·생년월일 회원이 여럿이면 목록으로 보여 준다(서버 기준, 탈퇴 회원 제외). 한 번에 **최대 20개**를 보여 주고, 더 많으면 '총 N개 중 앞의 20개' 와 나머지 개수를 안내한다
  - 결과 아래에 '비밀번호 찾기'·'로그인하기' 버튼을 둔다
- [x] 404·429·503·422 는 고정 문구, 성공 모양이 아닌 200·끊김·15초 초과는 '결과를 확인하지 못했어요'. 자동 재전송 없음
- [x] 입력을 바꾸면 이전 결과를 지운다. 결과는 주소·저장소에 쓰지 않고 화면을 떠나면 지운다
- 서버 시도 제한(IP 30회·같은 이름+생년월일 5회 / 10분)은 비밀번호 찾기와 합쳐 센다

## 없는 화면

- 기존 회원의 질문 등록·변경 화면이 없다(팀 합의 T9 대기).
  - 없는 화면: 질문 등록·변경(`GET·PUT /me/recovery-questions`)
  - 이 화면은 서버 세션 쿠키와 같은 출처 검사가 필요하다. 지금 이 앱은 백엔드를 다른 출처로 부르고 로그인을 sessionStorage 에만 둔다. 그래서 옮기는 방법(같은 출처 프록시 등)을 팀이 정해야 한다.
  - 지금은 가입할 때만 답을 등록할 수 있다.
- 무릎 MRI 전용 화면(`GET /learning/knee/task`, 제시 이미지, 무작위, 시리즈)은 없다. 풀이 화면 `/medical?region=knee&type=MRI`의 판독만 `POST /learning/roi-grade/knee`를 쓴다
- 로그인 없는 무릎 열람 화면이 없다. `POST /learning/knee/guest/session`, `POST /learning/knee/guest/session/end`, `GET /learning/knee/guest/...`는 연결하지 않았다. 설정이 꺼져 있으면 서버가 503이다
- 케이스 목록 화면이 없다. 풀이 화면의 "케이스 목록"은 그대로 "아직 연결 전"이다. `GET /learning/problems`는 다음으로 열 안 푼 문제를 고를 때만 쓴다

## 문제 풀이 `/medical`

- [x] `GET /learning/problems?st_part=&st_modal=&user_idx=`로 그 부위·영상의 문제 목록과 풀었는지를 받고, 아직 안 푼 첫 문제를 `GET /learning/problem/{번호}`로 연다. 주소에 `idx`가 있으면 목록을 거치지 않고 그 번호만 연다. 정답 병명은 응답에 없다
- [x] 영상 바이트는 `GET /learning/problem/{번호}/image`로 받는다. 여러 장이면 `?slice_index=`(0부터)를 붙인다. 한 장이면 0번이다
- [x] `st_image`가 경로 배열(여러 장)이면 MRI·CT 모두 슬라이더·휠로 슬라이스를 넘긴다. 한 장이면 슬라이더 없이 그 장만 쓴다
- [x] 풀이 화면은 그 문제의 슬라이스(한 장이면 1장)를 모두 받은 뒤에 뷰어를 연다. 경로는 `/stylesheets`이면 그 파일을 한꺼번에 받고, 막히면 `GET /learning/problem/{번호}/image?slice_index=`로 최대 6장씩 받는다. 다 받기 전에는 돌아가는 표시와 "로딩중", 받은 장 수(예: 3 / 13)를 보여 준다. 일정 시간으로 끄지 않는다. 받은 장은 그 문제를 보는 동안 캐시에 둔다
- [x] ROI 도구: 원, 박스, 지우기. 드래그로 영역을 추가한다
- [x] 제출 판독은 부위와 영상 종류로 고른다. 뇌 CT·흉부 X-ray·복부 CT는 `POST /learning/roi-grade`다. 흉부는 흉부 모델, 복부(st_part=3)는 복부 장기 검출 모델로 채점하고 `classification.task`는 `abdomen`, `recall`은 포함률, `iou`는 ROI 정확도다. 뇌 MRI는 `POST /api/v1/analyze/brain-mri`, 무릎 MRI는 박스로 `POST /account-api/learning/roi-grade/knee`다. 무릎은 문제를 열 때 `GET /account-api/learning/knee/task?study_idx=`로 `problem_token`을 받고(계정 쿠키 Path=/account-api), 영상은 0번 장부터 연다. 제출은 `study_idx`, `roi_type=box`, `x`, `y`, `width`, `height`, `slice_index`(0부터), `problem_token`과 `X-Medlens-Account`를 보내며 서버 로그인 세션 쿠키가 필요하다. 범위 안의 어느 장이든 승인된 기준 ROI(정규화 좌표)로 채점한다. 토큰이 없거나 틀리면 `token_invalid`다. 응답 `graded:false`이면 `not_graded_message`를 보여 주고 리뷰로 가지 않는다. `result`가 일치·부분일치·불일치(또는 서버의 예전 정답·부분정답·오답)이면 화면에는 일치·부분일치·불일치로 맞추고, `reference_bbox`/`abnormality_bbox`는 정답 박스다. `reading`이 없을 때만 미채점 문구를 쓴다. 지원하지 않는 부위·영상 조합은 안내만 한다. 여러 ROI면 그린 영역을 모두 `userRois`에 저장하고, 채점은 전체를 감싼 박스로 한 번 보낸다. ROI가 하나이고 원이면 원으로 보낸다
- [x] 여러 장일 때 제출은 `slice_index`(0-based)와 `image_path`를 함께 보내고, 한 장이면 생략한다
- [x] 채점 결과와 사용자 ROI(여러 개면 `userRois`)·슬라이스 정보를 `medlens.review`에 저장하고 `/medical/review`로 이동한다
- [x] 오른쪽 용어 사전은 `GET /glossary/search`만 쓴다. 검색어가 없으면 주소 부위의 한글 이름을 `q`에 넣고, 검색어가 있으면 그 글자만 `q`에 넣는다. 이름·설명에 나온 뇌·심장·폐·흉부·복부·무릎으로 거른다. 항목은 한글 이름 옆 괄호에 영어 이름, 한글 설명 아래에 영어 설명, 아래에 그 부위 표시를 둔다. 오른쪽 칸은 300px에서 360px이고, 영상은 남은 가로를 쓴다
- [x] ROI가 하나도 없으면 제출하지 않고 SweetAlert2로 "ROI를 하나 이상 지정해 주세요."를 보여 준다

## 의학용어 사전 `/glossary`

- [x] 헤더 "용어 사전"은 `/glossary`로 간다. 위쪽에서 세 칸, 목록과 본문, 카드 화면을 바꾼다. 주소 `view`는 `columns`, `reading`, `cards`다
- [x] 용어 목록은 `GET /glossary/search`로 받는다. 검색어가 있으면 `GET /glossary/search?q=`로 다시 받는다. 부위를 고르면 그 한글 이름도 `q`에 넣어 같은 주소로 다시 받는다. 둘 다 있으면 한 칸을 띄워 함께 보낸다. 전체는 `q`에서 부위 이름을 뺀다. 풀이 화면 오른쪽 사전도 `GET /glossary/search`만 쓴다. 검색어가 없으면 부위 한글 이름을 `q`에 넣고, 있으면 검색어만 넣는다
- [x] 검색 종류는 전체·용어·증상이다. 전체는 서버 결과를 그대로 보여주고, 용어는 그 결과의 한글·영어 이름만, 증상은 한글·영어 설명만 남긴다. 항목은 한글 이름 옆에 영어 이름을 괄호로 붙이고, 한글 설명 아래에 영어 설명(`definition_en`)을 둔다. 세 칸은 왼쪽에서 부위만 고르고, 가운데 목록, 오른쪽 설명이다. 목록과 본문은 왼쪽 짧은 목록과 오른쪽 본문이다. 카드는 왼쪽 검색 칸과 오른쪽 격자이고, 고르면 오른쪽 아래 설명이 겹친다
- [x] 관련 용어는 같은 분류 태그를 가진 다른 항목이다. 사전 화면에는 학습 화면으로 가는 버튼이 없다

## 채점 리뷰 `/medical/review`

- [x] 저장된 영상, 사용자 ROI(여러 개면 모두), 오버레이, 판정(일치/부분일치/불일치, 뇌 MRI는 판독)을 보여 준다. 화면은 풀이 화면과 같이 위 정보 줄, 왼쪽 영상, 오른쪽 요약이다. 오른쪽 칸은 300px에서 360px이고 영상은 남은 가로를 쓴다. 좁은 화면에서는 영상 아래에 요약이 이어진다. 리뷰 영상은 풀이와 같이 확대, 축소, 기본크기, 팬, 밝기, 리셋을 쓴다. 정보 줄에 판정과 "다음 문제 가져오기" 또는 "다시 제출", "풀이완료"를 둔다. 무릎 MRI의 일치·부분일치·불일치 배지와 문구는 뇌 CT와 같다. `reference_bbox`가 있으면 정답 박스로 그린다
- [x] 결과 요약은 추정 병명과 포함률만 보여 준다. ROI 정확도 칸은 없다. `iou`는 저장만 하고 이 화면에 그리지 않는다
- [x] 여러 장에서 제출했으면 슬라이스 번호(예: 슬라이스 43 / 190)를 결과·요약에 보여 준다
- [x] 결과 요약의 소견 제목은 채점 `classification.task`를 따른다. `hemorrhage`는 출혈(ICH)과 germinoma, `thorax`는 흉부 소견, `abdomen`은 복부 장기, `brain-mri`는 뇌 MRI, `knee`와 `knee-mri`는 무릎 MRI다. `knee-mri`는 `label_ko`, `verdict`, `prob`를 목록으로 보여주고, `status`가 `not_evaluated`이면 점수 대신 `reason`을 보여 준다. 무릎·복부의 일치·부분일치·불일치 문구와 포함률은 뇌 CT와 같다
- [x] 제출은 `review_node`에 포함률(`rn_recall`), ROI 정확도(`rn_iou`), 위치 요약(`rn_overlay_summary`), 출혈·germinoma 소견(`rn_findings`), MRI 슬라이스(`rn_slice_index`)를 남긴다
- [x] 결과 요약의 병명 해설은 채점 응답의 `learning_note`가 있으면 그 이름·요약·소견·함정을 보여 준다. 흉부 채점은 같은 `POST /learning/roi-grade`가 소견마다 해설을 붙인다
- [x] 주소에 `review`가 없으면 `medlens.review` 저장값으로 리뷰를 그린다. 영상 경로가 `/knee_series/`이면 공개 저장소가 아니라 `GET /learning/problem/{studyIdx}/image?slice_index=`로 받는다(`src/imageBase.js`). 주소에 `review`가 있으면 채점 이미지는 `GET /learning/review?idx=&user_idx=`로 보고, 다시 풀 수 있는지는 `GET /learning/reviews/{번호}?user_idx=`의 `problem`으로 본다. `problem`이 없으면 "다시 제출"을 숨긴다. 응답 `image`가 `/knee_series/`이면 같은 문제 API로 돌리고, `slice_index`가 비면 경로의 `slice_000`에서 장 번호를 읽는다. 채점 이미지 응답이 없으면 저장값을 쓰고, 저장값도 없으면 화면용 기본 채점 데이터를 쓴다. 예전 제출은 요약 칸이 비어 포함률을 `—`로 둔다
- [x] "다음 문제"는 같은 `region`, `type`으로 `/medical`에 돌아간다
- [x] 학습 기록에서 연 리뷰의 "다시 제출"은 그 `region`, `type`, `idx`로 `/medical`에 간다. 풀이 화면이 그 문제 영상을 불러오고, 제출은 그 이미지를 `POST /learning/roi-grade`로 다시 보낸다
- [x] "학습 종료"는 풀이 화면이 아니라 `/main`(로그인 유지 홈)으로 보낸다

## 리뷰노트 `/note`

- [x] 학습 설정과 같은 왼쪽 메뉴와 상단 `MainHeader`를 쓴다. 메뉴의 "리뷰노트"가 선택된다
- [x] `GET /learning/reviews?user_idx=`로 세션 `idx`의 불일치·부분일치를 보여 준다. 같은 문제는 가장 최근 제출만 보고, 그 결과가 불일치·부분일치일 때만 카드로 남긴다. 카드 이미지는 `image_url` 또는 `image`다. NCloud 절대 주소에 버킷 `biz02gj`가 없으면 `src/imageBase.js`가 붙인다. 둘 다 비면 그 `study_idx`의 문제 `st_image`를 쓴다
- [x] 전체·불일치·부분일치로 거르고, 최신순·오래된순으로 정렬한다. 한 페이지에 8장이고, 항목이 있으면 번호가 보인다
- [x] "다시 풀기"는 그 카드의 `region`, `type`, `idx`(study)로 `/medical`에 간다
- [x] 항목이 없으면 "복습할 문제가 아직 없어요."를 보여 준다

## 학습 기록 `/history`

- [x] 학습 설정과 같은 왼쪽 메뉴와 상단 `MainHeader`를 쓴다. 메뉴의 "학습 기록"이 선택된다
- [x] `GET /learning/history?user_idx=`로 세션 `idx`의 제출을 최신순으로 모두 가져온다. 일치·부분일치·불일치를 함께 보여 준다. 케이스 썸네일은 `image`다. NCloud 절대 주소에 버킷 `biz02gj`가 없으면 `src/imageBase.js`가 붙인다. 비어 있으면 그 `study_idx`의 문제 `st_image`를 쓴다
- [x] 진도는 기간 안 서로 다른 문제 수 / 활성 문제 수, 일치률은 그 문제의 가장 최근 결과가 일치인 비율이다
- [x] ROI 정확도는 저장된 IoU 평균이 아니라, 기간 안 제출 중 일치(`C`) 비율이다
- [x] 전체 기간·최근 7일·최근 30일로 현황과 목록을 같이 거른다. 처음에는 4건이고, "더보기"는 4건씩, "전체 학습 기록 보기"는 나머지를 연다
- [x] 케이스 행은 `region`, `type`, `idx`(study), `review`(제출 번호)로 `/medical/review`에 간다. 리뷰 화면은 `review`로 그 제출 이미지를 불러온다
- [x] 기간 안 제출이 없으면 "이 기간에 학습 기록이 없어요."를 보여 준다

## 마이페이지 `/mypage`

- [x] 헤더 "마이페이지"로 들어오고, 세션이 없으면 `/login`으로 보낸다. 쿠키 확인 전 방식으로 로그인한 세션이면 서버를 부르지 않고 다시 로그인을 안내한다
- [x] `GET /account-api/me`로 이름·학교·전공·아이디와 최근 저장된 제출 최대 5건을 보여 준다. 응답 회원이 화면 세션과 다르면 그리지 않는다
- [x] `GET /account-api/me/stats`로 격려 문구, 연속 학습일·이번 주 표시, 숫자 4칸(푼 문제·정답률·이번 주 푼 문제·학습한 부위), 최근 7일 막대, 부위별 정답률을 채운다. 서버 계약(합계·범위·`owner_idx`)과 다르면 통계 칸만 오류다. 숫자는 서버가 계산한 값만 쓴다
- [x] 통계만 실패하면 프로필·최근 제출은 그대로 두고 "다시 시도"를 보여 준다. 401·403·서버 오류는 고정 안내다. 응답 본문이 멈추면 15초 뒤 실패로 본다
- [x] 서울 자정이 지나거나 탭에 돌아오면 다시 받는다. 다른 탭에서 계정이 바뀌면 지금 계정을 다시 확인한다
- [x] "설정 보기"는 `/settings`, "학습 시작"은 `/learning`, 최근 제출 아래 "학습 기록"은 `/history`로 이동한다

## 설정 `/settings`

- [x] 마이페이지 "설정 보기"로 들어오고, 세션이 없으면 `/login`으로 보낸다
- [x] `GET /account-api/me/settings`로 이름·학교·전공과 정보 버전을 불러온다. 응답 회원이 화면 세션과 다르면 그리지 않는다
- [x] 내 정보 저장: 입력 확인 → "이 내용으로 저장할까요?" → `PATCH /account-api/me/profile`(현재 비밀번호·`expected_version`). 409 는 "다른 곳에서 정보가 바뀌었어요"와 다시 불러오기, 틀린 비밀번호·입력 오류는 고정 안내다. 저장 여부를 모르면 자동으로 다시 보내지 않는다
- [x] 비밀번호 변경: `POST /account-api/me/password`가 `ok·password_changed·session_ended`를 모두 true 로 돌려주면 화면 세션을 정리하고 로그인 화면에 "비밀번호를 변경했어요"를 보여 준다. 화면을 떠나도 결과 확인까지 마친다
- [x] 쓰기 요청(로그아웃·저장·비밀번호 변경)은 화면 세션의 회원 번호를 `X-Medlens-Account`로 보내고, 프록시가 같은 쿠키로 `GET /me/settings`를 불러 인증된 회원과 같을 때만 넘긴다. 다르면 412 이고 "다른 계정이 로그인되어 있어 요청을 보내지 않았어요" 안내다
- [x] 비밀번호 찾기 안내는 아이디·이름·생년월일과 가입 때 등록한 질문의 답으로 확인한다고 적는다. 학교·전공은 확인에 쓰지 않는다
- [x] "마이페이지로 돌아가기"는 `/mypage`로 간다. "로그아웃"은 머리글과 같은 `logout()`이다

## 화면 공유 분석 `/analyze`

- [x] 로그인 세션이 있어야 연다(없으면 `/login`). 상단 헤더는 다른 페이지와 같은 `MainHeader`다. 왼쪽은 화면 공유·ROI, 오른쪽은 분석 결과다
- [x] "화면 공유 시작"은 브라우저 화면 공유를 받고, 휠로 스크롤한 뒤 드래그로 네모 박스를 그린다
- [x] "선택 영역 분석"은 고른 대상으로 자른 이미지를 보낸다. 뇌 CT는 `POST ${API_BASE}/api/v1/analyze/screen-roi`와 출혈·germinoma 확률, 흉부 X-ray는 모델 준비 `GET ${API_BASE}/api/v1/thorax/health` 뒤 `POST ${API_BASE}/api/v1/thorax/analyze/screen-roi`(판독문 없음), 복부 CT는 모델·판독문 상태 `GET ${API_BASE}/api/v1/abdomen/health` 뒤 `POST ${API_BASE}/api/v1/abdomen/analyze/screen-roi`로 장기 박스·점수·overlay를 받는다(`classification.task`는 `abdomen`, 장기 점수=그 장기 박스 최고 신뢰도, 질환 진단이 아니라 장기 위치 학습용), 뇌 MRI는 `GET ${API_BASE}/api/v1/brain-mri/health` 뒤 `POST ${API_BASE}/api/v1/analyze/brain-mri`(PNG/JPEG, 시퀀스 선택), 무릎 MRI는 촬영면·범위와 함께 `POST ${API_BASE}/api/v1/knee/screen-roi`다. 오른쪽 결과 칸은 그 안에서 스크롤한다
- [x] "AI 해설 (MedGemma)"는 뇌 CT·복부 CT 분석이 끝난 뒤에 켜진다. 뇌 CT는 `POST ${API_BASE}/api/v1/analyze/screen-roi/explain`, 복부 CT는 `POST ${API_BASE}/api/v1/abdomen/analyze/screen-roi/explain`으로 한국어 판독문([검사]~[면책])을 받아 보여 준다
- [x] "박스 지우기"는 공유를 유지한 채 박스와 결과를 지우고, "공유 종료"는 공유와 결과를 처음 상태로 되돌린다
