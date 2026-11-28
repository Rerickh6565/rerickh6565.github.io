# 👑 자비스 비서실 (가족 공용)

가족 합동 비서실 — 오피스 맵 · 회의실 · 작업실 · 비서현황 · AI한도 · 메모.
순수 정적 HTML/CSS/JS라 GitHub Pages에 그대로 올려 링크로 쓰는 페이지입니다.
야베스(대장님)가 총괄하고, 엄마 · 아빠 · 동생이 같은 방에 들어와 함께 씁니다.

## 구성

| 파일 | 설명 |
| --- | --- |
| `index.html` | 화면 구조 (6개 탭) |
| `styles.css` | 크림·베이지·브라운 테마, 모바일 우선 |
| `app.js` | 탭 전환, 채팅, 작업·메모 저장, Firebase 실시간 연결 |
| `assets/office-map.png` | 클레이 3D 오피스 맵 원본 이미지 |
| `assets/office-map.jpg` | 같은 이미지의 웹용(용량 절반 이하) — 페이지가 실제로 불러오는 파일 |
| `assets/yabes-avatar.png` | 야베스 프로필 사진(교보로런 THE RACE 2026 완주 컷 · 배번 11794) 원본 512px |
| `assets/yabes-avatar.jpg` | 같은 사진의 웹용 — 야베스 말풍선 아바타가 불러오는 파일 |
| `assets/yabes-avatar-chip.png` | 야베스 발신·멘션 칩용 얼굴 클로즈업 축소판(96px, 18px 원형 칩 표시용) |
| `assets/jarvis-avatar.png` | 자비스 프로필 사진(핑크 클레이 마스코트 캐릭터) 원본 512px |
| `assets/jarvis-avatar.jpg` | 같은 캐릭터의 웹용 — 자비스 말풍선·비서현황·오피스 맵 아바타가 불러오는 파일 |
| `assets/jarvis-avatar-chip.png` | 자비스 발신·멘션 칩용 얼굴 클로즈업 축소판(96px, 18px 원형 칩 표시용) |

## 쓰는 법

- 링크(<https://ansdiqptm-prog.github.io/>)를 열면 먼저 **🔒 입장 암호**를 한 번 묻습니다.
  가족에게 따로 알려 준 암호를 넣으면 열리고, 그 기기 브라우저에는 기억되어 다음부터는 바로 열립니다.
  (화면 코드에는 암호 평문이 아니라 SHA-256 해시만 들어 있습니다. 암호를 바꾸려면 `app.js`의 `GATE_HASH`만 갱신하면 됩니다.)
- 입장하면 바로 **🟢 실시간 연결**로 동작합니다. 따로 설정하거나 가입할 필요가 없습니다.
- 회의실 입력창 바로 위 **내 이름** 배지를 누르면 이름 칩 목록이 펼쳐집니다.
  자기 이름(👑 야베스 · 🌷 엄마 · 🌳 아빠 · 🐣 동생)을 고르면 목록이 다시 접히고, 고른 이름은 그 기기 브라우저에 기억됩니다.
- 옆의 **@ 멘션** 버튼을 누르면 부를 이름 목록이 펼쳐지고, 하나를 고르면 입력창에 `@이름` 이 들어간 뒤 다시 접힙니다.
  평소에는 이 두 버튼만 보여 대화창이 넓게 보입니다.
- 서버가 잠시 느리면 자동으로 몇 번 더 연결을 시도하고, 그동안 보낸 메시지도 연결되면 그대로 올라갑니다.
- `⚡ AI한도` 탭에서 DB 주소를 바꾸거나 연결을 해제할 수 있습니다(해제하면 그 기기만 로컬 모드).

## Firebase (이미 만들어 둔 것)

| 항목 | 값 |
| --- | --- |
| 프로젝트 | `jarvis-family-office` (Spark 요금제 · 결제 없음) |
| 리전 | 싱가포르 `asia-southeast1` |
| Realtime Database | `https://jarvis-family-office-default-rtdb.asia-southeast1.firebasedatabase.app` |
| 관리 화면 | <https://console.firebase.google.com/project/jarvis-family-office/database> |

`app.js`의 `DEFAULT_DB_URL`에 위 주소가 들어 있어서, 처음 여는 기기도 자동으로 연결됩니다.

### 보안 규칙 (현재 게시된 상태)

```json
{
  "rules": {
    "office_fam_7x9k2m4p8q":   { ".read": true, ".write": true },
    "presence_fam_7x9k2m4p8q": { ".read": true, ".write": true }
  }
}
```

비밀 경로 `/office_fam_7x9k2m4p8q`·`/presence_fam_7x9k2m4p8q` 밖의 경로는 모두 막혀 있습니다.
예전 `/office`·`/presence` 경로도 규칙에서 빠져 막힙니다.
다만 주소와 경로를 아는 사람은 누구나 읽고 쓸 수 있으므로(테스트 모드처럼 30일 뒤 만료되지는 않음),
링크·주소·입장 암호는 공개 게시물에 올리지 마세요. 더 잠그려면 Firebase 인증(이메일/비밀번호)을 붙이면 됩니다.

## 가족 초대

1. 가족에게 <https://ansdiqptm-prog.github.io/> 링크와 **입장 암호**를 따로 알려 줍니다.
2. 각자 폰에서 열고 암호를 한 번 넣으면, 회의실 입력창 위 **내 이름** 배지에서 자기 이름을 고릅니다.
3. 대장님은 👑 야베스로 말하고, 필요한 비서는 `@체험단비서` 처럼 부릅니다.

## 데이터 구조 (Realtime Database)

```
office_fam_7x9k2m4p8q/
  ping.json                 연결 확인용 (덮어쓰기)
  rooms/
    meeting.json            대회의실 메시지 목록
    command.json            지휘실 메시지 목록
    lounge.json             라운지 메시지 목록

presence_fam_7x9k2m4p8q/    자리 표시(사용 시)
```

메시지 한 건: `{ sender, name, role, emoji, text, ts }`

## 개인정보

전화번호·주소·이메일·계좌·생년월일 같은 민감한 정보는 코드와 기본 데이터에 넣지 않았습니다.
