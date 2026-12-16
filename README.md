# Back to 2016..
2016년으로 돌아가는 인터랙티브 미니게임 | 정문기입 D조

[**게임 실행하기**](https://ju1onee.github.io/lab1204/?v=52eca88)

시험공부 중에 잠든 대학생이 2016년 12월 18일의 자신으로 깨어납니다. 옷을 골라 행거에 걸고, 친구를 기다리며 사진을 찍고, 버스에서 감성글을 쓰고, 집에서 드라마 퀴즈를 풀어 보세요. 하루의 기록은 엔딩 다이어리 한 권에 모입니다.

## 실행

Node.js가 설치된 터미널에서 실행하세요.

```sh
npm install
npm run dev
```

Windows PowerShell에서 `npm.cmd install`과 `npm.cmd run dev`를 사용할 수 있습니다. 브라우저에서 [http://localhost:5173](http://localhost:5173)을 여세요. `npm run build`로 TypeScript 검사와 배포용 빌드를 실행합니다.

게임 화면은 1280 × 720을 기준으로 화면에 맞춰 표시합니다. 대사는 클릭, 터치, Enter, 스페이스바 또는 오른쪽 방향키로 진행하고, 왼쪽 방향키로 이전 대사를 다시 읽습니다. 세로 모바일에서는 일부 조작부가 그림 아래에 표시됩니다. 상단 왼쪽에서 음악과 볼륨을 조절하고 오른쪽 홈 버튼에서 시작 화면으로 돌아갑니다.

SNOW를 열면 브라우저가 카메라 접근 권한을 요청합니다. 권한을 거절하거나 웹캠이 없으면 롯데리아 앞 풍경을 찍어 계속할 수 있습니다. 오이 마스크팩에서는 입을 벌리는 동안 오이가 나타납니다. 촬영 결과는 라이브 미리보기와 동일한 방향의 PNG로 저장됩니다. 엔딩에서는 일기, 게시글, 드라마 결과, 셀카와 고른 옷이 담긴 다이어리를 PNG로 저장할 수 있습니다.

드라마는 총 네 문제이며, 문제마다 제한 시간은 30초입니다. Enter로 두 번째 빈칸으로 이동하거나 답안을 제출할 수 있습니다. 채점 결과 아래에 빈칸을 채운 정답 대사가 2초간 표시된 뒤 영상이 재생됩니다. 영상 뒤 3초 카운트다운과 함께 다음 문제를 준비하며, 마지막 영상이 끝나면 바로 점수를 보여 줍니다. 영상 중에는 Enter, 스페이스바 또는 오른쪽 방향키로 건너뛸 수 있습니다. 왼쪽 방향키로 이전 대사나 장면을 돌아볼 수 있으며 드라마에서는 이전 문제와 영상을 다시 열 수 있습니다. 뉴스피드에서 글을 올리면 3초와 7초에 댓글이 하나씩 나타납니다.

### 타임라인 공유

**타임라인에 게시**를 누르면 글이 공개 게임의 다음 플레이어에게 표시됩니다. 촬영 사진은 공개 첨부를 선택했을 때 함께 올라갑니다. 기본 글과 공유 게시물에 남긴 좋아요 수와 댓글도 함께 볼 수 있습니다. 내 좋아요 여부는 브라우저별로 기억합니다. **이번 플레이에만 남기기**로 쓴 글은 현재 플레이에서만 사용됩니다.

공개 `lab1204` 게임에서는 `workers/timeline.js`의 Cloudflare Worker와 D1이 공유 데이터를 담당합니다. 다른 주소에 프런트엔드를 배포할 때는 `VITE_TIMELINE_API_ORIGIN`에 해당 Worker 주소를 지정할 수 있습니다. 로컬에서 이 값을 생략하면 Vite 서버가 `.local-data/timeline.json`을 사용하며, `BACK_2016_FEED_FILE`로 다른 위치를 지정할 수 있습니다.

## 팀 작업

| 수정할 항목 | 파일 |
| --- | --- |
| 씬과 스토리 연결 | `src/game/App.tsx` |
| 공통 버튼, 대사창, 게임 화면 | `src/game/components/common.tsx` |
| 대사, 게시물, 드라마 문제와 결과 문구 | `src/game/data/story.ts` |
| 클릭 영역과 소품 좌표 | `src/game/data/layout.ts` |
| 의상 이름, 슬롯, 옷걸이 위치와 행거 위 크기 | `src/game/data/clothes.ts` |
| 원본 파일명과 사용 경로 | `src/game/data/asset-manifest.json` |
| 전체 음악과 드라마 영상의 음량 관리 | `src/game/systems/audio.ts` |
| 미니게임과 다이어리 | `src/game/scenes/` |
| 화면 스타일, 세로 모바일, 전체 화면 연출 | `src/game/style.css`, `src/game/portrait.css`, `src/game/immersive.css` |
| 플레이어 간 게시물 저장 | `vite.config.js` |

URL 뒤에 `?hotspots=1`을 붙이면 문, 리모컨, 다이어리, 휴대폰 앱과 옷걸이에 맞춘 클릭 영역을 볼 수 있습니다. 좌표는 게임 화면 왼쪽 위를 원점으로 하며 `[x, y, 너비, 높이]` 형식입니다.

## 에셋

제공된 그림은 웹용 WebP로 변환했습니다. 배경이 불투명한 의상은 테두리와 연결된 배경 픽셀을 제거해 어두운 옷의 내부 색을 유지했습니다. 옷장 미니게임은 남녀의 열린 옷장 그림에 표시된 옷 위치를 클릭 영역으로 사용합니다. 의상 원본 PNG에서 만든 에셋은 미리보기, 코디 확인 행거와 다이어리 코디 사진에 사용합니다.

얼굴과 입 모양은 브라우저에서 추적합니다. 얼굴 랜드마크 모델과 WASM은 `public/media/vision/`에서 불러옵니다. 타이틀과 모든 게임 화면에 Gmarket Sans를 사용합니다. [Google AI Edge Face Landmarker](https://developers.google.com/edge/mediapipe/solutions/vision/face_landmarker?tab=Web) · [Gmarket Sans](https://corp.gmarket.com/fonts/)

## 수업 과제 참고

| 작품 | 살펴본 기획·기능·디자인 | 이번 게임에서 적용한 점 |
| --- | --- | --- |
| [도파민때문에](https://github.com/GPC6/IICT2026-1TeamProject#readme) | 비주얼노벨 대사와 미니게임, 선택이 결말에 반영되는 구조. 실행 페이지의 집중된 로딩 화면과 공개 프로젝트 설명을 확인했습니다. | 대사에서 조작 장면으로 바로 이어지고 결과는 다이어리에 반영합니다. |
| [RE: summER](https://www.ischive.com/assignment/7E3XOCVFK5) | 아카이브 소개에서 장소별 추억의 소리가 마지막 한 곡으로 모이는 구성과 짧은 작품 소개 화면을 확인했습니다. | 의상, 사진, 글, 드라마 점수를 하루의 기록으로 묶었습니다. |
| [나의 그림일기](https://my-diary-rho-navy.vercel.app/) | 종이를 중앙에 두고, 주변의 스티커·필기·촬영 도구로 기록을 꾸며 저장하는 파스텔 작업 화면입니다. | 게임 결과는 열린 다이어리의 페이지 안에 배치하고, 저장 버튼은 엔딩에 둡니다. |
| [Bead Garden](https://github.com/t99d99t99t99/BeadGarden#readme) | 손동작이 비즈 작업으로 이어지고 결과가 공동 정원에 남습니다. 실행 화면의 단일 캔버스 구성과 공개 프로젝트 설명을 확인했습니다. | 오이팩에 입 동작을 연결하고, 공개를 선택한 사진이 뒤 플레이어의 타임라인에 남도록 구현했습니다. |

## 확인 범위

Chrome에서 대사 방향키, 옷 미리보기와 선택 복원, 카메라 미리보기와 저장 사진 방향, 장소 전환과 카톡 뒤 대사, 리모컨 확대, 별개 브라우저의 좋아요·댓글, 다이어리 PNG 저장을 확인했습니다.

<details>
<summary>초기 프로토타입 표지 이미지 생성 프롬프트</summary>

`assets/backgrounds/cover.png` · 내장 imagegen 사용

> Wide 16:9 digital painted background for an original nostalgic Korean 2016 coming of age game. Edge-to-edge desk still life, directly overhead with subtle perspective, detailed soft hand-painted gouache anime background, warm golden late afternoon light entering diagonally from upper right, dusty rose pink and sand beige, subtle film grain and small highlights. Composition critical: LEFT 48% almost completely clear broad flat dusty rose colored desk surface with soft shadow, reserved for live UI title, no objects specifically at left center. All composition of nostalgic objects on right half: white 2016 smartphone with round physical home button at a diagonal and faded lilac gradient blank screen, tangled white wired earbuds winding around it, small stack of vintage polaroids depicting Korean city street and pink sky, off-white lined open ring-bound scrapbook with a dried daisy and washi tape, coral pen, light blue folded denim or canvas bag peeking off right edge, pink gingham, tiny star stickers. Soft window shadows, textured paper, gentle pencil outlines, editorial and beautiful, carefully arranged objects, no text, no letters, no watermark, no headings, no UI. Deep enough rose at left for ivory type or dark brown type. No black borders.

</details>

<details>
<summary>방, 12월 달력과 코디 확인용 행거 에셋</summary>

내장 imagegen으로 기존 방 그림을 편집했습니다.

- `public/media/titleRoom.webp` · Precise object removal from a 16:9 digital illustration. Use the supplied image as the only edit target. Remove the freestanding spiral desk calendar at the center-right behind the open math workbook, including its entire printed card, binding, triangular stand and shadow. Reconstruct only the occluded wooden desk, warm sunlight, bed edge and far wall with continuous perspective and texture. Leave the original room, framing, camera, colors, objects, books, window, door, smartphone, drink, pens and bear pencil case unchanged. Do not add any item or calendar. Return the complete original framing.
- `public/media/introDecember.webp` · Precise object edit, existing game background. Image 1 is the exact edit target, preserve its entire widescreen illustration and proportions. Image 2 is the exact typeset desktop calendar page to use. Change exclusively the printed page on the existing spiral calendar, same coordinates, paper plane, binding, stand, size, and illumination. Transfer Image 2 typography and dates accurately: large 2026, DECEMBER, columns SUN MON TUE WED THU FRI SAT, rows [ ][ ] 1 2 3 4 5 / 6 7 8 9 10 11 12 / 13 14 15 16 17 18 19 / 20 21 22 23 24 25 26 / 27 28 29 30 31 [ ][ ]. Red circle precisely around number 18 in the Friday column of the third row. Leave the framing, background perspective, all lighting and every other item, open book, phone, door, and diary, exactly identical. Return the entire scene.
- `public/media/pastDecember.webp` · Precise object edit, existing game background. Image 1 is the exact edit target, preserve its entire widescreen illustration and proportions. Image 2 is the exact typeset desktop calendar page to use. Change exclusively the printed page on the existing spiral calendar, same coordinates, paper plane, binding, stand, size, and illumination. Transfer Image 2 typography and dates accurately: large 2016, DECEMBER, columns SUN MON TUE WED THU FRI SAT, rows [ ][ ][ ][ ] 1 2 3 / 4 5 6 7 8 9 10 / 11 12 13 14 15 16 17 / 18 19 20 21 22 23 24 / 25 26 27 28 29 30 31. Red circle precisely around number 18 in the Sunday column of the fourth row, and handwritten small Korean line “18일 · 민지랑 약속” in the lower margin, where it cannot cover a date. Leave the framing, background perspective, all lighting and every other item, open book, phone, door, and diary, exactly identical. Return the entire scene.
- `public/media/pastDecemberAppointment.webp` · Precise local typography edit. Image 1 is the only edit target, the 16:9 sunlit December 2016 Korean student's bedroom and desk. Image 2 is the exact printed calendar face reference, with correct December 2016 Sunday-first dates. Edit only the existing printed paper on the spiral flip desk calendar. Remove the old separate appointment line below the whole calendar grid. In the Sunday box containing the red circled '18', place the short red Korean text '민지!' immediately BELOW the circled 18 and fully INSIDE that same day cell, above the horizontal separator for the 25–31 row, as in Image 2. Use the exact two Hangul syllables 민 and 지 followed by an exclamation point, and no other appointment note. Preserve all date numbers and correct positions including 18 on Sunday, calendar tilt, lighting, binding, stand and exact original position. Keep the original full framing, colors and objects including the books, phone, ice cup, door, and bear pencil case. Crisp readable small print; retain original aspect ratio and full scene.
- `public/media/december2016-calendar-face.svg` · 2016년 12월의 날짜와 18일 칸의 ‘민지!’를 탁상달력 원근에 맞춰 겹치는 확대용 벡터 인쇄면입니다.
- `public/media/outroDecember.webp` · Precise object edit, existing game background. Image 1 is the exact edit target, preserve its entire widescreen illustration and proportions. Image 2 is the exact typeset desktop calendar page to use. Change exclusively the printed page on the existing spiral calendar, same coordinates, paper plane, binding, stand, size, and illumination. Transfer Image 2 typography and dates accurately: large 2026, DECEMBER, columns SUN MON TUE WED THU FRI SAT, rows [ ][ ] 1 2 3 4 5 / 6 7 8 9 10 11 12 / 13 14 15 16 17 18 19 / 20 21 22 23 24 25 26 / 27 28 29 30 31 [ ][ ]. Red circle precisely around number 18 in the Friday column of the third row. Leave the framing, background perspective, all lighting and every other item, open book, phone, door, and diary, exactly identical. Return the entire scene.
- `public/media/rackMale.webp` · Precisely edit this existing widescreen wardrobe room artwork. Remove ONLY the school uniform clothes (blazer, shirt, ties and lower garment) from the freestanding silver clothing rack at the right. Preserve the exact same position, proportions, silver pole, curved metal hooks and wheeled base of the original clothes rack. Keep the existing warm tan small wooden triangular clothes hanger suspended from the metal hook at exactly the original neck height x~997, y~305; show its slim shoulders and a thin bottom clipping bar as an EMPTY wooden hanger. Draw the occluded wardrobe door panel and silver stand pole in the now empty area. No clothes, dress form, mannequin, person, labels, or other new items. Preserve all other pixels, cabinetry, original wall colors, view, light and original widescreen frame. Return the entire same room with empty hanger.
- `public/media/rackFemale.webp` · Precisely edit this existing widescreen wardrobe room artwork. Remove ONLY the school uniform clothes (blazer, shirt, ties and lower garment) from the freestanding silver clothing rack at the right. Preserve the exact same position, proportions, silver pole, curved metal hooks and wheeled base of the original clothes rack. Keep the existing warm tan small wooden triangular clothes hanger suspended from the metal hook at exactly the original neck height x~997, y~305; show its slim shoulders and a thin bottom clipping bar as an EMPTY wooden hanger. Draw the occluded wardrobe door panel and silver stand pole in the now empty area. No clothes, dress form, mannequin, person, labels, or other new items. Preserve all other pixels, cabinetry, original wall colors, view, light and original widescreen frame. Return the entire same room with empty hanger.

</details>
