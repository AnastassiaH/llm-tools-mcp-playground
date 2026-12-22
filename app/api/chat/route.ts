import { Content, GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const model = "gemini-3.5-flash-lite";

// Вигадані дані замість API компанії
const orders: Record<string, object> = {
  "4512": { status: "У дорозі", item: "Кросівки", delivery: "Нова пошта" },
  "4513": { status: "Доставлено", item: "Рюкзак", delivery: "Укрпошта" },
};

// Опис інструмента: з нього модель дізнається, коли його викликати
const config = {
  tools: [
    {
      functionDeclarations: [
        {
          name: "get_order",
          description: "Повертає статус замовлення за номером",
          parameters: {
            type: Type.OBJECT,
            properties: { orderId: { type: Type.STRING } },
            required: ["orderId"],
          },
        },
        {
          name: "list_orders_in_transit",
          description: "Повертає всі замовлення, які ще в дорозі",
        },
      ],
    },
  ],
};

export async function POST(req: Request) {
  const { messages }: { messages: { role: string; text: string }[] } = await req.json();
  const contents: Content[] = messages.map((m) => ({
    role: m.role,
    parts: [{ text: m.text }],
  }));

  // 1. Питаємо модель
  let response = await ai.models.generateContent({ model, contents, config });
  const call = response.functionCalls?.[0];

  // 2. Якщо модель просить інструмент, виконуємо його
  if (call) {
    const orderId = String(call.args?.orderId);
    console.log("Модель викликає", call.name, orderId);
    const result =
      call.name === "list_orders_in_transit"
        ? Object.entries(orders)
            .filter(([, order]) => "status" in order && order.status === "У дорозі")
            .map(([id, order]) => ({ id, ...order }))
        : (orders[orderId] ?? { error: "Замовлення не знайдено" });

    // 3. Повертаємо результат моделі, щоб вона сформулювала відповідь
    contents.push(response.candidates![0].content!, {
      role: "user",
      parts: [
        {
          functionResponse: { id: call.id, name: call.name, response: { result } },
        },
      ],
    });
    response = await ai.models.generateContent({ model, contents, config });
  }

  return Response.json({ text: response.text });
}