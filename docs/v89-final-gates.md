# 나가치 V89 최종 공개 관문 — 2026-12-25
## 실제 확인
- 운영 주소와 운영실은 접속되며 기존 관리자 인증 성공. 아직 운영 V88 화면. 실 DB에는 인증 계정 1개, 관리자 1개로 현재 일반 회원이 없어 실제 일반 회원 로그인 검수는 미수행.
- V89 고객센터 코드/격리 DB 검증은 성공. 운영 DB의 신규 스키마 및 두 함수는 anon/authenticated 모두 실행/직접 접근 불가로 잠겨 있으며 문의 0건. 기존 public 테이블 18개 유지.
- DB 지역: ap-southeast-2(호주 시드니). 인증 메타데이터 항목명만 확인: 이메일, 프로필 이미지 주소, 이름/별명, 공급자 식별자 등의 키가 있음. 실제 값은 열람하지 않음. 기존 "실명·연락처 수집하지 않음" 표현은 참가 신청 양식에 별도로 입력받지 않는다는 뜻으로 바로잡음.
- 보관 만료 조회(읽기 전용): analytics_events 전체 657건, 90일 경과 0건, 90일 만료된 계정/기기/모임 수신·모임 관심 0건, 일정 30일 경과 신청 0건, 신규 문의 0건. 기존 행을 삭제하지 않았음. 실제 삭제 가능 여부/법적 보존 여부와 작업 담당자 확정 후 처리.
- 고객센터 메일 발송 승인 후 수신 확인 메일을 1회 발송(메일 제공업체 SENT 확인). 실제 네이버 메일함 수신 여부는 운영자 확인 대기. 운영자 표기는 본인 선택대로 나가치 운영자(개인 실명 비공개)로 적용.
- Cloudflare GitHub check "Workers Builds: pyeonhanga"는 V89 3b2c389 및 이전 77f9d07, main f673894 모두 실패. 실제 빌드 로그는 Cloudflare 관리 화면 인증 오류로 열람하지 못했음. 실패 원인 미확정. 로컬 정적 파일 880개 및 최대 2,748,102바이트로 공식 Free 정적 파일 개수·개별 파일 크기 제한 이내. CI에 후보 빌드 파일 크기·공개 config·noindex 검증 추가. 현재 로컬 config는 연동 없는 미리보기로 운영 배포 환경변수 점검 필요.
## 공개 전 남은 작업
1. Cloudflare Workers Builds 실패 상세 로그 확인 → 원인 수정 → 비운영 브랜치 Preview Version 생성. 기존 production Worker/도메인/계정/환경 변수/데이터 보존. Free 플랜 유지. 실패 원인을 추정하여 설정이나 키를 임의로 변경하지 않는다.
2. 사용자는 실제 iPhone Safari 및 가능하면 Android Chrome/카카오 인앱 브라우저에서 홈/검색/4테마/게시판/모임/저장/두 영상/관심 등록/계정/뒤로가기/하단 안전영역을 검수한다. 브라우저 모바일 모의 검수는 실기 검수로 대체되지 않는다. Preview에서 운영 DB에 검증 데이터 쓰기 금지; 실제 쓰기 검증은 사전 승인된 별도 계정·분리 환경 사용.
3. 실제 일반 계정으로 로그인하여 관리 화면 차단, 로그인 유지/해지 검증. 테스트 계정으로 관심·문의·답변·개인정보 요청 절차 검증. 운영 데이터나 실회원 계정은 검증용 생성/삭제 대상이 아니다.
4. 고객센터 수신 확인, 운영주체 표기 나가치 운영자(개인 실명 비공개) 승인 완료. 법적 표기 요건 및 요청 처리 및 최대 90일 후속 대응 보관 기준을 운영자가 채택. 이메일, 서비스별 만료 기록, 인증 계정/게시판/참가/구독 및 식별 어려운 익명 기록 처리 절차 검증. 비밀번호/고유식별번호 수집 금지.
5. 개인정보 처리방침에는 현재 처리 지역 및 인증 metadata, 제공업체 처리 역할을 사실대로 보완했으나 공개를 위한 법적 검토 완료가 아님. 제26조 위탁 업무·수탁자/재수탁자 공개 및 계약 확인, 제28조의8 국외 이전 근거와 이전 받는 자/국가/항목/시기 방법/목적·기간/거부 방법 및 효과의 정확한 고지 또는 별도 동의(해당 근거에 따라) 여부 확인. Supabase 선택 지역을 서울로 변경하려면 새 프로젝트로 이관 필요. 호주→서울 이관은 기존 데이터·인증·권한·리디렉션·백업 영향 검증 및 별도 승인 전 실행하지 않는다. 서울 이관만으로 운영 로그·지원 등 다른 국가 처리가 모두 사라진다고 가정하지 않는다.
6. 상용 공개 전에 일정/지역/비용/취소/안전 정보가 확정된 코스만 실제 신청을 받는다. 아직 날짜 미정인 코스는 관심만 가능. 유료 예약·결제·유상 운송·여행상품 판매는 비활성 유지.
7. 기준 충족 및 최종 승인 후 V89 운영 병합/활성화. staged RPC의 권한은 authenticated 한정으로 활성화하고 RLS·테이블 직접 접근 차단을 재확인. 출시 후 직접 URL 소규모 공개로 실제 반응 관찰, 검색 색인 활성화는 별도 승인. 잘못된 배포 시 기존 production 버전 롤백. 일일 응답/문의/승인 확인. 데이터 삭제는 승인과 실제 요청을 확인한 후만 진행.
## 확인 자료
- https://developers.cloudflare.com/workers/platform/limits/
- https://developers.cloudflare.com/workers/ci-cd/builds/limits-and-pricing/
- https://supabase.com/docs/guides/platform/regions
- https://supabase.com/legal/customer-resources/data-processing-addendum
- https://supabase.com/legal/privacy-resources/data-residency-and-transfers-faq
- https://www.cloudflare.com/cloudflare-customer-dpa/
- https://www.law.go.kr/LSW/lsInfoP.do?lsId=011357 (개인정보 보호법 제21조, 제26조, 제28조의8, 제30조)

## 배포 오류 분석 (2026-12-25, 사용자 제공 Cloudflare 실행 로그)
- `npm run build` 성공 후 Wrangler 4.177.0의 `npx wrangler preview`가 필수 `previews` 블록 누락으로 실패한 로그 확인. 공식 Workers Previews 구성 안내에 따라 `wrangler.jsonc`에 `"previews": {}` 추가. 기존 name, compatibility date, dist assets 경로 유지.
- Cloudflare의 공식 `WORKERS_CI_BRANCH`로 main 이외 브랜치를 판별하여 빌드 시 운영 Supabase 연결값을 포함하지 않도록 했다. 실제 로그인/등록 검증은 이 정적 미리보기가 아닌 별도 승인·환경에서 수행해야 한다. 실제 CF preview 성공 여부는 새 실행에서 확인.
- 근거: https://developers.cloudflare.com/workers/previews/configuration/ 및 https://developers.cloudflare.com/changelog/post/2025-06-10-default-env-vars/
