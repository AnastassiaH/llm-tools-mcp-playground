"use client";
import { FormEvent, useState } from "react";

export default function Home() {
  const [message, setMessage] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);

  async function send(e: FormEvent) {
    e.preventDefault();
    const text = message.trim();
    if (!text || loading) return;

    setQuestion(text);
    setMessage("");
    setAnswer("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        body: JSON.stringify({ message: text }),
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setAnswer(data.text ?? "");
    } catch {
      setAnswer("Не вдалося отримати відповідь. Подробиці в терміналі.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-dvh bg-slate-100 px-4 py-10 text-slate-900">
      <div className="mx-auto flex max-w-xl flex-col gap-4">
        <h1 className="text-2xl font-semibold">Помічник із замовлень</h1>

        {question && (
          <p className="self-end rounded-2xl bg-indigo-600 px-4 py-2 text-white">
            {question}
          </p>
        )}
        {(loading || answer) && (
          <p className="self-start whitespace-pre-wrap rounded-2xl bg-white px-4 py-2 shadow-sm">
            {loading ? "Думаю..." : answer}
          </p>
        )}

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