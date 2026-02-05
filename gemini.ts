import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(import.meta.env.VITE_GEMINI_API_KEY || "your-gemini-api-key");
const model = genAI.getGenerativeModel({ model: "gemini-1.5-pro" });

export const analyzeRegulationDoc = async (text: string) => {
    const prompt = `
    당신은 글로벌 AI 규제 전문가입니다. 다음 텍스트는 기업의 AI 서비스 관련 문서입니다. 
    이 문서를 EU AI Act 기준으로 분석하여 다음 정보를 JSON 형식으로 반환해주세요.
    
    1. checklist: 주요 위반 가능성 항목 리스트 (항목명, 설명, 위험도)
    2. riskScore: 0~100 사이의 점수 (낮을수록 안전)
    3. summary: 전체적인 진단 요약
    
    텍스트: ${text}
  `;

    try {
        const result = await model.generateContent(prompt);
        const response = await result.response;
        const jsonStr = response.text().replace(/```json|```/g, "");
        return JSON.parse(jsonStr);
    } catch (error) {
        console.error("Gemini API Error:", error);
        throw error;
    }
};
