import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(import.meta.env.VITE_GEMINI_API_KEY || "your-gemini-api-key");
const model = genAI.getGenerativeModel({ model: "gemini-1.5-pro" });

const fileToBase64 = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
            const result = reader.result as string;
            const comma = result.indexOf(",");
            resolve(comma >= 0 ? result.slice(comma + 1) : result);
        };
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
    });

const AUDIO_MIME_FALLBACK: Record<string, string> = {
    m4a: "audio/mp4",
    mp4: "audio/mp4",
    mp3: "audio/mpeg",
    wav: "audio/wav",
    webm: "audio/webm",
    ogg: "audio/ogg",
    aac: "audio/aac",
    flac: "audio/flac",
};

const resolveAudioMime = (file: File): string => {
    if (file.type && file.type.startsWith("audio/")) return file.type;
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    return AUDIO_MIME_FALLBACK[ext] ?? "audio/mpeg";
};

export const transcribeAudio = async (file: File): Promise<string> => {
    const base64 = await fileToBase64(file);
    const mimeType = resolveAudioMime(file);

    const prompt = `다음 오디오를 한국어로 정확하게 전사해주세요.
- 타임스탬프, 화자 태그, 기타 메타데이터 없이 전사 본문만 출력합니다.
- 원문 언어를 유지하고 자연스러운 문장 부호로 정리합니다.
- 알아들을 수 없는 구간은 [불분명]으로 표시합니다.`;

    try {
        const result = await model.generateContent([
            { inlineData: { data: base64, mimeType } },
            { text: prompt },
        ]);
        return (await result.response).text().trim();
    } catch (error) {
        console.error("Gemini Audio Transcription Error:", error);
        throw error;
    }
};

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
