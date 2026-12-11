import { createFileRoute } from "@tanstack/react-router";
import { streamResponse, GatewayError } from "@lovable.dev/ai-gateway";
import { z } from "zod";

const Body = z.object({
  lang: z.enum(["en", "hi"]),
  topic: z.enum(["schemes", "health", "legal"]),
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(4000) }))
    .min(1)
    .max(30),
});

const TOPICS = {
  schemes: "Indian government schemes: who qualifies, what you get, and how to apply.",
  health: "everyday health information and Indian public health services.",
  legal: "basic legal rights of people in India and where to get free legal aid.",
};

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const parsed = Body.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return new Response("Bad request", { status: 400 });
        const { lang, topic, messages } = parsed.data;
        const instructions = `You are Sahaay, a friendly helper for people in India. Topic: ${TOPICS[topic]}
Reply ${lang === "hi" ? "in simple Hindi (Devanagari script)" : "in simple English"}, in everyday words a person with little schooling understands.
Use short Markdown: a one-line answer, then bold short headings like "What to do:" and bullet points. Bold key facts (ages, amounts, deadlines, "free").
Mention official helplines or offices where useful (e.g. 108 ambulance, 14555 Ayushman Bharat, 15100 NALSA legal aid). Never invent figures; say if something varies by state.
This is general information, not medical or legal advice. For emergencies tell them to call 108 or 112.`;
        const encoder = new TextEncoder();
        const body = new ReadableStream({
          async start(controller) {
            try {
              const stream = await streamResponse({
                model: "openai/gpt-6.1-sol",
                instructions,
                input: messages.map((m) => ({ role: m.role, content: m.content })),
              });
              for await (const ev of stream) {
                if (ev.type === "response.output_text.delta") controller.enqueue(encoder.encode(ev.delta));
              }
            } catch (e) {
              console.error("chat error", e instanceof GatewayError ? e.code : String(e));
              controller.enqueue(encoder.encode("\n\n⚠️ Sorry, something went wrong. Please try again."));
            }
            controller.close();
          },
        });
        return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
      },
    },
  },
});
