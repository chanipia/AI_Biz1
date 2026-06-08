# 🔐 KeyVault 마스터 가이드

흩어진 아이디/비밀번호를 제로-나레지로 집중화하는 통합 자격증명 관리 플랫폼.

## 현재 상태
- **프로젝트명**: KeyVault
- **테크 스택**: React + Vite + Tailwind CSS, Web Crypto API (AES-GCM / PBKDF2)
- **단계**: Phase 0 — 로컬 제로-나레지 MVP 완료 ✅

## 문서 맵
- 제품/실행 개요 → [`README.md`](./README.md)
- 보안 아키텍처 → [`SECURITY.md`](./SECURITY.md)
- 사업 모델/로드맵 → [`BUSINESS_PLAN.md`](./BUSINESS_PLAN.md)

## 다음 단계 액션 플랜
- [ ] 클라우드 동기화(암호화 blob만 업로드) + 다중 기기
- [ ] 모바일 PWA / 브라우저 확장 자동완성
- [ ] HIBP 유출 점검(k-익명성), 2FA(TOTP) 보관
- [ ] 출시 전 제3자 보안 감사
