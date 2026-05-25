import OpenAI from "openai";
import { NextResponse } from "next/server";

const client = new OpenAI({
  apiKey: process.env.GROQ_API_KEY,
  baseURL: "https://api.groq.com/openai/v1",
});

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const completion = await client.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [
  {
    role: "user",
    content: `
You are ProcureAI, an autonomous enterprise procurement agent.

The user needs:
${body.prompt}

Generate:
1. Vendor comparison
2. Negotiation result
3. Final vendor recommendation

Rules:
- Keep response under 120 words
- Sound futuristic and concise
- Use short negotiation-style sentences
- Mention pricing optimization
- Mention delivery speed
- Mention final selected vendor

Example:
"Analyzing GPU vendors...
Negotiated 8% discount with Lambda Labs.
CoreWeave offers lower pricing but slower delivery.
Selected Lambda Labs for optimal balance of speed and cost."
    `,
  },
],
    });

    return NextResponse.json({
      result: completion.choices[0].message.content,
    });

  } catch (error) {
    console.error(error);

    return NextResponse.json(
      {
        error: "AI generation failed",
      },
      { status: 500 }
    );
  }
}