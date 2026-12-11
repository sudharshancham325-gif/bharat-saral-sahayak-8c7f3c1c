import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { Landmark, HeartPulse, Scale, Mic, SendHorizontal, RotateCcw } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Sahaay — Ask about schemes, health and your rights" },
      { name: "description", content: "Clear answers in everyday English or Hindi about government schemes, healthcare and legal rights in India." },
      { property: "og:title", content: "Sahaay — Public information in simple words" },
      { property: "og:description", content: "Ask about schemes, health and your rights. Type or speak your question." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

type Lang = "en" | "hi";
type Topic = "schemes" | "health" | "legal";
type Msg = { role: "user" | "assistant"; content: string };

const T = {
  en: {
    tagline: "Public information, in simple words",
    title: "Ask about schemes, health and your rights.",
    sub: "Get a clear answer in everyday words. Type your question or tap the microphone and speak.",
    placeholder: "Type your question here",
    finding: "Finding an answer…",
    listening: "Listening…",
    footer: "General information only, not medical or legal advice. In an emergency call 108.",
    reset: "Start again",
    mic: "Speak your question",
    send: "Send",
    noMic: "Voice input is not supported in this browser.",
    topics: {
      schemes: { label: "Government schemes", intro: "Who qualifies, what you get and how to apply. Try one of these:",
        q: ["What is Ayushman Bharat and who can get it?", "How do I apply for a ration card?", "Which pension schemes are there for senior citizens?"] },
      health: { label: "Healthcare", intro: "Everyday health information and public health services. Try one of these:",
        q: ["Which vaccines does a newborn baby need?", "What are the early signs of diabetes?", "What free services does a government hospital give pregnant women?"] },
      legal: { label: "Legal rights", intro: "Know your rights and where to get free help. Try one of these:",
        q: ["What are my rights if the police arrest me?", "How can I get a free lawyer?", "How do I file an RTI application?"] },
    },
  },
  hi: {
    tagline: "सरकारी जानकारी, आसान शब्दों में",
    title: "योजनाओं, स्वास्थ्य और अपने अधिकारों के बारे में पूछें।",
    sub: "रोज़ की भाषा में साफ़ जवाब पाएँ। अपना सवाल लिखें या माइक दबाकर बोलें।",
    placeholder: "अपना सवाल यहाँ लिखें",
    finding: "जवाब ढूँढ रहे हैं…",
    listening: "सुन रहे हैं…",
    footer: "यह सिर्फ़ सामान्य जानकारी है, डॉक्टरी या कानूनी सलाह नहीं। आपातकाल में 108 पर कॉल करें।",
    reset: "फिर से शुरू करें",
    mic: "अपना सवाल बोलें",
    send: "भेजें",
    noMic: "इस ब्राउज़र में आवाज़ से लिखना उपलब्ध नहीं है।",
    topics: {
      schemes: { label: "सरकारी योजनाएँ", intro: "कौन पात्र है, क्या मिलता है और आवेदन कैसे करें। इनमें से कोई पूछें:",
        q: ["आयुष्मान भारत क्या है और इसे कौन ले सकता है?", "राशन कार्ड के लिए आवेदन कैसे करें?", "बुज़ुर्गों के लिए कौन-सी पेंशन योजनाएँ हैं?"] },
      health: { label: "स्वास्थ्य", intro: "रोज़ की स्वास्थ्य जानकारी और सरकारी स्वास्थ्य सेवाएँ। इनमें से कोई पूछें:",
        q: ["नवजात शिशु को कौन-से टीके चाहिए?", "डायबिटीज़ के शुरुआती लक्षण क्या हैं?", "सरकारी अस्पताल गर्भवती महिलाओं को कौन-सी मुफ़्त सेवाएँ देता है?"] },
      legal: { label: "कानूनी अधिकार", intro: "अपने अधिकार जानें और मुफ़्त मदद कहाँ मिलती है। इनमें से कोई पूछें:",
        q: ["पुलिस गिरफ़्तार करे तो मेरे क्या अधिकार हैं?", "मुफ़्त वकील कैसे मिल सकता है?", "RTI आवेदन कैसे करें?"] },
    },
  },
} as const;

const ICONS = { schemes: Landmark, health: HeartPulse, legal: Scale };
const TOPICS: Topic[] = ["schemes", "health", "legal"];

function Index() {
  const [lang, setLang] = useState<Lang>("en");
  const [topic, setTopic] = useState<Topic>("schemes");
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const t = T[lang];

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, busy]);

  async function ask(text: string) {
    const q = text.trim();
    if (!q || busy) return;
    const history: Msg[] = [...messages, { role: "user", content: q }];
    setMessages(history);
    setInput("");
    setBusy(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lang, topic, messages: history.slice(-20) }),
      });
      if (!res.ok || !res.body) throw new Error("failed");
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let acc = "";
      setMessages([...history, { role: "assistant", content: "" }]);
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += dec.decode(value, { stream: true });
        setMessages([...history, { role: "assistant", content: acc }]);
      }
    } catch {
      setMessages([...history, { role: "assistant", content: lang === "hi" ? "माफ़ करें, कुछ गड़बड़ हो गई। फिर से कोशिश करें।" : "Sorry, something went wrong. Please try again." }]);
    } finally {
      setBusy(false);
    }
  }

  function speak() {
    const w = window as unknown as Record<string, unknown>;
    const SR = (w["SpeechRecognition"] ?? w["webkitSpeechRecognition"]) as (new () => {
      lang: string; interimResults: boolean; start: () => void;
      onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      onend: () => void; onerror: () => void;
    }) | undefined;
    if (!SR) { alert(t.noMic); return; }
    const rec = new SR();
    rec.lang = lang === "hi" ? "hi-IN" : "en-IN";
    rec.interimResults = false;
    rec.onresult = (e) => {
      const said = e.results[0]?.[0]?.transcript ?? "";
      if (said) void ask(said);
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    setListening(true);
    rec.start();
  }

  const chatting = messages.length > 0;
  const last = messages[messages.length - 1];

  return (
    <div className="flex h-dvh flex-col bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto grid max-w-3xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-mint">
              <div className="relative flex size-6 items-center justify-center rounded-md bg-background/90">
                <span className="size-2 rounded-full bg-accent" />
              </div>
            </div>
            <div className="min-w-0">
              <p className="font-serif text-2xl font-bold leading-none">Sahaay</p>
              <p className="truncate text-sm text-muted-foreground">{t.tagline}</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {chatting && (
              <button onClick={() => setMessages([])} aria-label={t.reset} title={t.reset}
                className="flex size-11 items-center justify-center rounded-xl border border-secondary bg-transparent text-foreground hover:bg-muted">
                <RotateCcw className="size-5" />
              </button>
            )}
            <div role="group" aria-label="Language" className="flex rounded-full border border-secondary p-1">
              {(["en", "hi"] as const).map((l) => (
                <button key={l} onClick={() => setLang(l)} aria-pressed={lang === l}
                  className={`rounded-full px-4 py-1.5 font-semibold transition-colors ${lang === l ? "bg-primary text-primary-foreground" : "text-secondary-foreground"}`}>
                  {l === "en" ? "English" : "हिन्दी"}
                </button>
              ))}
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-3xl px-4 py-6">
          {!chatting && (
            <>
              <h1 className="font-serif text-4xl font-bold leading-tight sm:text-5xl">{t.title}</h1>
              <p className="mt-3 text-lg text-muted-foreground">{t.sub}</p>
            </>
          )}

          <div className={`grid grid-cols-3 gap-3 ${chatting ? "" : "mt-6"}`}>
            {TOPICS.map((k) => {
              const Icon = ICONS[k];
              const on = topic === k;
              return (
                <button key={k} onClick={() => setTopic(k)} aria-pressed={on}
                  className={`flex min-h-24 flex-col items-center justify-center gap-2 rounded-2xl border p-3 text-center text-sm font-semibold transition-colors sm:text-base ${on ? "border-ring bg-primary text-primary-foreground" : "border-border bg-card hover:bg-muted"}`}>
                  <Icon className={`size-7 ${on ? "text-accent" : "text-mint"}`} />
                  {t.topics[k].label}
                </button>
              );
            })}
          </div>

          {!chatting && (
            <>
              <p className="mt-6 text-muted-foreground">{t.topics[topic].intro}</p>
              <div className="mt-3 space-y-3">
                {t.topics[topic].q.map((q) => (
                  <button key={q} onClick={() => void ask(q)}
                    className="block w-full rounded-2xl border border-border bg-card px-5 py-4 text-left text-lg hover:bg-muted">
                    {q}
                  </button>
                ))}
              </div>
            </>
          )}

          {chatting && (
            <div className="mt-6 space-y-4">
              {messages.map((m, i) =>
                m.role === "user" ? (
                  <div key={i} className="ml-auto w-fit max-w-[85%] rounded-3xl bg-primary px-5 py-3 text-lg text-primary-foreground">{m.content}</div>
                ) : m.content ? (
                  <div key={i} className="prose-answer border-l border-r border-border px-4 text-lg leading-relaxed">
                    <ReactMarkdown>{m.content}</ReactMarkdown>
                  </div>
                ) : null,
              )}
              {busy && (!last || last.role === "user" || !last.content) && (
                <div className="w-fit rounded-full border border-border px-5 py-3 text-muted-foreground animate-pulse">{t.finding}</div>
              )}
              <div ref={endRef} />
            </div>
          )}
        </div>
      </main>

      <footer className="border-t border-border">
        <form className="mx-auto max-w-3xl px-4 pt-3" onSubmit={(e) => { e.preventDefault(); void ask(input); }}>
          <div className="flex items-center gap-2 rounded-full border border-input bg-background py-1.5 pl-5 pr-1.5">
            <input value={input} onChange={(e) => setInput(e.target.value)} placeholder={listening ? t.listening : t.placeholder}
              aria-label={t.placeholder} disabled={busy}
              className="min-w-0 flex-1 bg-transparent py-2 text-lg outline-hidden placeholder:text-muted-foreground" />
            <button type="button" onClick={speak} aria-label={t.mic} disabled={busy}
              className={`flex size-12 shrink-0 items-center justify-center rounded-full bg-secondary text-mint ${listening ? "animate-pulse ring-2 ring-accent" : ""}`}>
              <Mic className="size-5" />
            </button>
            <button type="submit" aria-label={t.send} disabled={busy || !input.trim()}
              className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground disabled:opacity-70">
              <SendHorizontal className="size-5" />
            </button>
          </div>
        </form>
        <p className="mx-auto max-w-3xl px-4 py-3 text-center text-sm text-muted-foreground">{t.footer}</p>
      </footer>
    </div>
  );
}
