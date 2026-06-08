# 📄 KeyVault 기술 소개서

## 1. 개요
KeyVault는 인터넷·SNS·쇼핑·AI·은행 등 흩어진 자격증명을 한 금고로 모으는
**제로-나레지(Zero-Knowledge) 비밀번호 관리 플랫폼**입니다. 마스터 비밀번호 하나로
모든 계정을 관리하고, 암호화 백업으로 핸드폰 교체를 무통증으로 만듭니다.

## 2. 핵심 기술
- **Frontend**: React 19, Vite, Tailwind CSS, lucide-react
- **암호화 코어**: 브라우저 Web Crypto API
  - 키 파생: PBKDF2-HMAC-SHA256 (310,000회)
  - 암호화: AES-GCM 256bit (인증된 암호화)
- **로드맵 인프라**: Firebase(암호화 blob 동기화), Gemini(통계 기반 AI 보안 코치)

## 3. 차별점
- **신뢰가 곧 제품**: 서버·개발자도 내용을 볼 수 없는 제로-나레지 설계.
- **기기 이전 UX 정조준**: 암호화 백업/복원으로 폰 교체 마찰 제거.
- **한국 현지화 + AI 보안 코치**: 국내 서비스 카탈로그·한국어·로컬 보안 진단.

## 4. 기대 효과
- 비밀번호 재사용/유출로 인한 계정 탈취 리스크 감소.
- 기기 교체·복구 시간 대폭 단축.
- Freemium SaaS로 B2C → Family/Business로 확장.

> 보안 세부 설계는 [`SECURITY.md`](./SECURITY.md), 사업 모델은 [`BUSINESS_PLAN.md`](./BUSINESS_PLAN.md) 참고.
