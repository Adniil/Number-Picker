import { GoogleGenAI } from "@google/genai";

let aiClient: GoogleGenAI | null = null;

// Initialize the client strictly with process.env.API_KEY
if (process.env.API_KEY) {
  aiClient = new GoogleGenAI({ apiKey: process.env.API_KEY });
}

export const generateChallenge = async (studentNumber: number): Promise<string> => {
  if (!aiClient) {
    return "請設定 API Key 以啟用 AI 挑戰功能 (Please set API_KEY in env)";
  }

  try {
    const response = await aiClient.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Generate a fun, short, and safe classroom challenge or question for student number ${studentNumber}. 
      Examples: "Do 5 jumping jacks", "Sing a song", "Answer: 5 * 8 = ?", "Tell a joke".
      Keep it under 20 words.
      Output ONLY the challenge text.
      Language: Traditional Chinese (Taiwan).`,
      config: {
        systemInstruction: "You are a playful and helpful elementary school teacher's assistant.",
        temperature: 1.0, 
      },
    });

    return response.text?.trim() || "今天運氣不錯，不用挑戰！";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "AI 暫時休息中，請老師出題！";
  }
};