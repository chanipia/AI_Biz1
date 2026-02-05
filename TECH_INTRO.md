# 📄 유니콘 가드(Unicorn Guard) 기술 소개서 (초안)

**본 문서는 2026년 유니콘 브릿지 프로젝트 지원을 위한 기술 증빙 자료입니다.**

## 1. 프로젝트 개요
'유니콘 가드'는 급변하는 글로벌 AI 규제 환경에 대응하기 위한 **AI 기반 마이크로 SaaS**입니다. 기업이 개발한 AI 서비스의 기술 문서를 업로드하면, Gemini 1.5 Pro 모델이 EU AI Act 등 주요 규제 준수 여부를 자동으로 진단합니다.

## 2. 핵심 기술 스택
- **Frontend**: React, Tailwind CSS 4.0, Framer Motion (프리미엄 UI/UX 구현)
- **Backend/Infrastructure**: Firebase (Authentication, Firestore, Storage)
- **AI Engine**: Google Gemini 1.5 Pro (Deep Document Analysis)
- **IDE/Workflow**: Google Antigravity & Vibe Coding 방법론 적용

## 3. 선정 이유 및 차별점
- **딥테크 실현**: 단순한 규칙 기반 체크가 아닌, LLM의 추론 능력을 활용한 비정형 문서 분석 알고리즘 적용
- **빠른 시장 검증(MVP)**: Google Opal과 Antigravity를 활용한 에이전트 우선 개발 방식으로 개발 기간 70% 단축
- **확장성**: Firebase Studio를 통한 글로벌 CDN 배포 및 오토스케일링 인프라 확보

## 4. 기대 효과
- **규제 리스크 감소**: 기업의 법적 리스크를 실시간 점수화하여 가시성 제공
- **비용 절감**: 수동 법률 검토 대비 분석 속도 100배 이상 향상
- **유니콘 브릿지 목표**: 1년 내 누적 투자 100억 원 달성 및 글로벌 시장 진출 가속화
