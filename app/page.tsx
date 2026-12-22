"use client";
import { FormEvent, useState } from "react";
import ReactMarkdown from "react-markdown";

export default function Home() {
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<{ role: "user" | "model"; text: string }[]>([]);
  const [loading, setLoading] = useState(false);

  async function send(e: FormEvent) {
    e.preventDefault();
    const text = message.trim();
    if (!text || loading) return;

    const history = [...messages, { role: "user" as const, text }];
    setMessages(history);
    setMessage("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        body: JSON.stringify({ messages: history }),
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setMessages([...history, { role: "model", text: data.text ?? "" }]);
    } catch {
      setMessages(messages);
      setMessage(text);
      alert("Не вдалося отримати відповідь. Подробиці в терміналі.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-dvh bg-slate-100 px-4 py-10 text-slate-900">
      <div className="mx-auto flex max-w-xl flex-col gap-4">
        <h1 className="text-2xl font-semibold">Помічник із замовлень</h1>

        {messages.map((m, i) => (
          <div
            key={i}
            className={`whitespace-pre-wrap rounded-2xl px-4 py-2 ${m.role === "user" ? "self-end bg-indigo-600 text-white" : "self-start bg-white shadow-sm"
              }`}
          >
            {m.role === "model" ? <ReactMarkdown>{m.text}</ReactMarkdown> : m.text}
          </div>
        ))}
        {loading && <p className="self-start text-slate-500">Думаю...</p>}

        <form onSubmit={send} className="flex gap-2">
          <input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Напишіть запитання"
            aria-label="Запитання"
            className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-200"
          />
          <button
            disabled={loading || !message.trim()}
            className="rounded-xl bg-indigo-600 px-5 py-3 font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            Надіслати
          </button>
        </form>
      </div>
    </main>
  );
}