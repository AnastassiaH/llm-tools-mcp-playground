import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function POST(req: Request) {
  const { message } = await req.json();

  const response = await ai.models.generateContent({
    // model: "gemini-3.8-flash",
    model: "gemini-3.5-flash-lite",
    contents: message,
  });

  return Response.json({ text: response.text });
}