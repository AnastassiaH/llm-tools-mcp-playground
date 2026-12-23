import path from "node:path";
import { Content, GoogleGenAI } from "@google/genai";
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const model = "gemini-3.5-flash-lite";

export async function POST(req: Request) {
  const { messages }: { messages: { role: string; text: string }[] } = await req.json();
  const contents: Content[] = messages.map((m) => ({ role: m.role, parts: [{ text: m.text }] }));

  // 1. Запускаємо MCP-сервер і підключаємось до нього
  const mcp = new Client({ name: "my-shop-chat", version: "1.0.0" });
  await mcp.connect(
    new StdioClientTransport({
      command: "npx",
      args: ["tsx", "index.ts"],
      cwd: path.resolve(process.cwd(), "../shop-mcp-server"),
    }),
  );

  try {
    // 2. Питаємо сервер, що він вміє, і передаємо це моделі
    const { tools } = await mcp.listTools();
    const config = {
      tools: [
        {
          functionDeclarations: tools.map((t) => ({
            name: t.name,
            description: t.description,
            parametersJsonSchema: t.inputSchema,
          })),
        },
      ],
    };

    let response = await ai.models.generateContent({ model, contents, config });

    // 3. Поки модель просить інструменти, викликаємо їх через MCP (не більше 5 кроків)
    for (let step = 0; step < 5 && response.functionCalls?.length; step++) {
      const parts = [];
      for (const call of response.functionCalls) {
        console.log("Виклик через MCP:", call.name, call.args);
        const result = await mcp.callTool({ name: call.name!, arguments: call.args });
        parts.push({
          functionResponse: { id: call.id, name: call.name, response: { result: result.content } },
        });
      }
      contents.push(response.candidates![0].content!, { role: "user", parts });
      response = await ai.models.generateContent({ model, contents, config });
    }

    return Response.json({ text: response.text });
  } finally {
    await mcp.close();
  }
}