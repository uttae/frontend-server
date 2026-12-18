# 방 목록 디자인 에셋

- 원본: https://www.figma.com/design/3JnrQOfRePmycccIBfiPnZ?node-id=3456-6861
- 모바일: https://www.figma.com/design/3JnrQOfRePmycccIBfiPnZ?node-id=3314-5275
- 추출일: 2026-09-20
- `trip-cover.png`: Figma 원본 카드 사진. 현재 방 목록에서는 `public/rooms/covers/`의 사진 9장 중 방 ID로 선택한 이미지를 사용한다.
- `plus.svg`: Figma에서 내려받은 원본 아이콘.
- `plus-mobile.svg`: 모바일 생성 버튼의 20px 원본 아이콘.
- `invite.svg`: 방 더보기 오버레이 원본 아이콘 (`3449:3613`). 더보기 버튼·프로필 메뉴·삭제 아이콘은 디자인 시스템 아이콘(`@/assets/icons`)을 쓴다.

광고 배너 영역은 피드백 배너 시안(데스크톱 `7530:23776`, 모바일 `7547:24024`)을 따른다. 문구는 코드의 텍스트, 버튼은 `buttonVariants`로 그리고, 그림은 랜딩과 같은 `public/landing/figma/`의 `airplane.png`·`passport.png`·`map.png`·`globe.png`를, 배경 곡선은 `public/rooms/banners/feedback/`의 `route-desktop.svg`·`route-mobile.svg`를 쓴다.

## 상태별 기준 프레임

- 데스크톱 목록: `3456:6861`, 빈 목록: `3456:5294`
- 모바일 목록: `3314:5275`, 빈 목록: `3456:5419`
- 오버레이 S 기본 `Overlay`: `3449:3613`, `Overlay/Hover`: `3449:3579`
- 오버레이 L(프로필): `3314:3242`
- 오버레이 S 화면 내 위치: `3562:2283` (44px 메뉴 영역 기준 right 10px, top 42px)

요청에 따라 빈 목록 이미지 영역은 파란 우때 심볼로 대체하고, 모바일 여행 생성을 허용하며, 푸터의 기존 쿠키 설정 링크는 유지한다. 모바일 상태바와 홈 인디케이터는 OS 영역이므로 웹 콘텐츠에 복제하지 않는다.

## 2026-09-21 화면 대조 기준

| 항목 | 데스크톱 1440px | 모바일 393px |
| --- | --- | --- |
| 헤더 높이 | 64px (구분선 포함) | 56px |
| 목록 좌우 여백 | 152px | 20px |
| 카드 사진 | 368×207px | 353×198px |
| 제목 최대 너비 | 260px | 260px |
| 카드 행 간격 | 48px | 16px |
| 빈 상태 | 회색 패널, 내부 생성 버튼 | 배경 패널 없음, 위아래 40px 여백, 하단 고정 생성 버튼 |
| 빈 상태 이미지 영역 / 문구 | 100px / 18px·28px | 80px / 14px·20px |
| 오버레이 S | 160×96px, 각 행 48px, 아이콘 20px, 좌우 16px·위아래 14px, 아이콘-문구 8px | 동일 |
| 오버레이 S 호버 | 해당 행 `fill/default` (#f6f6f8) | 터치 기본 상태 유지 |
| 프로필 오버레이 L | 240×190px | 동일 |

OS 영역을 제외한 웹 콘텐츠 기준 좌표로 비교한다. 초대 모달은 별도 Figma 시안 없이 요청에 따라 기존 초대 패널로 구성한 임시 UI다.
