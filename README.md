# 나의 맛집 여권

방문한 맛집을 카카오맵 위에 스탬프처럼 기록하는 개인용 정적 웹사이트입니다.
백엔드 없이 HTML/JS 파일만으로 동작하며, 데이터는 `data/restaurants.js` 파일을
직접 편집해서 관리합니다.

## 1. 네이버 지도 API 키 발급

1. https://www.ncloud.com 접속 → 네이버 계정으로 로그인 (콘솔은 console.ncloud.com)
2. 콘솔 상단 **Services > Application Services > Maps > Application** 메뉴로 이동
3. **Application 등록** → 앱 이름 입력 → 사용할 API에서 **Dynamic Map**을 반드시 체크
   (체크 안 하면 나중에 429 오류가 납니다)
4. Web 서비스 URL 등록란에 다음을 등록하세요:
   - 로컬 테스트용: `http://localhost:8000` (또는 사용할 포트)
   - 배포 후: Cloudflare가 준 실제 도메인 (아래 3번 항목 참고)
5. 등록 완료 후 애플리케이션 목록에서 방금 만든 앱을 클릭하면 **Client ID**를 확인할 수 있습니다

## 2. 코드에 키 적용

`index.html` 파일을 열어 이 부분을 찾아서:
```javascript
const NAVER_CLIENT_ID = "REPLACE_WITH_YOUR_NAVER_CLIENT_ID";
```
발급받은 Client ID로 바꿔주세요.

## 3. 로컬에서 확인하기

네이버 지도도 `file://`로 직접 여는 방식은 등록된 도메인이 아니라서 차단됩니다.
간단한 로컬 서버로 열어야 합니다:

```bash
cd my-food-map
python3 -m http.server 8000
```
브라우저에서 `http://localhost:8000` 접속 (이 주소를 1-4단계에서 등록해야 지도가 뜹니다).

## 4. 맛집 추가하기

`data/restaurants.js` 파일을 열어서, 기존 예시 항목들을 지우고 이런 형식으로
하나씩 추가하면 됩니다:

```javascript
{
  id: 4,   // 겹치지 않게 순서대로
  name: "가게 이름",
  category: "한식",   // 자유롭게 정하되 같은 종류는 통일 (필터에 자동 반영됨)
  address: "대략적인 주소",
  lat: 37.1234,   // 네이버지도/구글맵에서 장소 검색 후 좌표 확인
  lng: 127.1234,
  visitDate: "2026-07-20",
  rating: 5,   // 1~5
  review: "실제 후기",
  tags: ["가성비", "혼밥가능"],
}
```

좌표(lat/lng)는 네이버지도(map.naver.com)에서 장소를 검색 후 화면 우클릭 → "이 장소의 좌표"로 얻거나,
구글맵에서 위치 우클릭 → 좌표 복사로 얻을 수 있습니다.

## 5. Cloudflare Pages에 배포하기

1. Cloudflare 대시보드 → Workers & Pages → Pages → "Upload assets"
2. `my-food-map` 폴더 전체를 드래그앤드롭 (index.html과 data 폴더가 최상위에 있어야 함)
3. 배포 완료 시 `프로젝트이름.pages.dev` 형태의 **고정 도메인**이 생성됩니다.
   커밋마다 바뀌는 `abc1234.프로젝트이름.pages.dev` 형태의 미리보기 URL이 아니라,
   **고정된 프로젝트 도메인**을 네이버 클라우드 콘솔의 Web 서비스 URL에 등록하세요.
   그래야 재배포할 때마다 지도가 깨지지 않습니다.
4. 등록한 도메인으로 접속해서 지도가 뜨는지 확인

## 6. 다른 사람과 공유하기 (Cloudflare KV 설정)

지금까지는 "+ 맛집 추가"로 넣은 내용이 **내 브라우저에만** 저장됐습니다.
다른 사람도 링크로 들어와서 같은 내용을 보게 하려면, Cloudflare의 **KV**(서버리스 공유 저장소)를
연결해야 합니다. 이 프로젝트에는 이미 `functions/api/entries.js`에 필요한 코드가 들어있어서,
Cloudflare 대시보드에서 몇 가지 설정만 해주면 됩니다.

### 설정 순서

1. Cloudflare 대시보드 → 왼쪽 메뉴 **Storage & Databases > KV** → **Create namespace**
   → 이름은 아무거나 (예: `food-map-entries`) → 생성
2. Workers & Pages → 방금 만든(또는 만들) my-food-map 프로젝트 클릭
3. **Settings > Bindings** (또는 **Functions > KV namespace bindings**) 탭으로 이동
4. **Add binding** 클릭:
   - Variable name: `ENTRIES_KV`  ← 이 이름이 정확히 코드와 일치해야 합니다
   - KV namespace: 방금 만든 네임스페이스 선택
5. 저장 후 **재배포** (Settings 변경은 다음 배포부터 적용되므로, Deployments 탭에서
   "Retry deployment" 또는 새 파일을 다시 업로드해서 재배포하세요)

### 확인 방법

배포된 사이트에서 "+ 맛집 추가"로 하나 넣어보고, **다른 브라우저(또는 시크릿 모드)**로
같은 링크에 접속했을 때 방금 넣은 항목이 보이면 성공입니다.

### 알아두세요

- 이 API는 **로컬 `python -m http.server`로는 작동하지 않습니다.** `/api/entries`는
  Cloudflare Pages Functions 기능이라 Cloudflare에 배포된 후에만 살아납니다.
  로컬에서는 지도/추가 폼은 동일하게 뜨지만, 저장 시 "Cloudflare에 배포되어 있고 KV가
  연결되어 있는지 확인하세요" 에러가 뜨는 게 정상입니다.
- 로컬에서도 API까지 테스트해보고 싶다면 `npx wrangler pages dev .` 명령으로
  Cloudflare 환경을 흉내낼 수 있습니다 (Node.js 설치 필요).
- **링크를 아는 사람은 누구나 추가/삭제가 가능합니다.** 지금 구조는 별도 로그인이나
  비밀번호가 없어서, 링크가 퍼지면 낯선 사람이 항목을 추가하거나 지울 수도 있습니다.
  개인적으로만 공유할 링크라면 큰 문제 없지만, 걱정되시면 알려주세요 — 간단한
  비밀번호 보호 기능을 추가해드릴 수 있습니다.

## 자주 발생하는 문제

### 지도 관련
- **지도가 안 뜨고 콘솔에 401/429 에러가 남**: 401은 등록한 도메인과 실제 접속 도메인이
  다를 때, 429는 Application 등록 시 "Dynamic Map"을 체크하지 않았을 때 흔히 납니다.
- **로컬에서는 되는데 배포 후 안 됨**: 배포된 실제 도메인을 네이버 콘솔에 추가로 등록해야 합니다.
  도메인은 로컬용/배포용 여러 개를 동시에 등록해둘 수 있습니다.

### 공유 저장소(KV) 관련
- **추가는 되는데 새로고침하면 사라짐**: KV 바인딩(위 4단계) 설정이 안 됐거나, 변수명이
  `ENTRIES_KV`와 정확히 일치하지 않는 경우입니다.
- **저장 시 500 에러**: KV 네임스페이스 자체가 아직 안 만들어졌거나 바인딩이 안 된 상태입니다.

## 참고: 카카오맵으로 다시 바꾸고 싶다면

"카카오맵 사용 권한이 없다"는 에러는 대부분 카카오 개발자센터에서
**[제품 설정 > 카카오맵] 사용 설정을 켜지 않은 경우**(2024년 12월부터 별도로 켜야 함)에 발생합니다.
이 설정만 켜면 카카오맵으로도 문제없이 쓸 수 있습니다.

