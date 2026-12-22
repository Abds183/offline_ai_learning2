import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const hasOpenAI = Boolean(process.env.OPENAI_API_KEY);
  const hasGemini = Boolean(process.env.GEMINI_API_KEY);
  return NextResponse.json({
    ok: true,
    serverConfigured: hasOpenAI || hasGemini,
    providers: [
      ...(hasOpenAI ? ["openai"] : []),
      ...(hasGemini ? ["gemini"] : []),
    ],
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      prompt,
      history = [],
      style = "Intermediate",
      socraticMode = false,
      provider = "openai",
      userApiKey = "",
      allowCloud = false,
    } = body;

    if (!allowCloud) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Student Privacy Lock is enabled. Disable 'Local-Only Privacy Shield' in Settings to allow optional Cloud AI requests.",
        },
        { status: 403 }
      );
    }

    const systemInstruction = [
      "You are Edge Gallery, an educational AI workspace created by Kamran Hussain (Student ID: 929-2025).",
      `Respond at the ${style} academic depth.`,
      socraticMode
        ? "Use Interactive Socratic Teaching: ask guiding questions before revealing the complete solution."
        : "Provide clear headings, intuitive explanations, and accurate academic reasoning.",
    ].join(" ");

    if (provider === "gemini") {
      const apiKey = (userApiKey || process.env.GEMINI_API_KEY || "").trim();
      if (!apiKey) {
        return NextResponse.json(
          {
            ok: false,
            error:
              "GEMINI_API_KEY is not configured. Add a key in Settings or switch to Local Offline AI.",
          },
          { status: 400 }
        );
      }

      const geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-lite-latest:generateContent?key=${encodeURIComponent(
          apiKey
        )}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemInstruction }] },
            contents: [
              ...history.map((m: { role: string; content: string }) => ({
                role: m.role === "assistant" ? "model" : "user",
                parts: [{ text: m.content }],
              })),
              { role: "user", parts: [{ text: prompt }] },
            ],
          }),
        }
      );

      if (!geminiRes.ok) {
        return NextResponse.json(
          { ok: false, error: `Gemini API returned status ${geminiRes.status}` },
          { status: geminiRes.status }
        );
      }

      const data = await geminiRes.json();
      const text =
        data?.candidates?.[0]?.content?.parts?.[0]?.text ??
        "No response returned from Gemini.";
      return NextResponse.json({ ok: true, content: text, runtime: "cloud-api" });
    }

    // Default OpenAI compatible
    const apiKey = (userApiKey || process.env.OPENAI_API_KEY || "").trim();
    if (!apiKey) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "OPENAI_API_KEY is not configured. Add an optional key in Settings or use Edge Gallery's Offline AI Engine.",
        },
        { status: 400 }
      );
    }

    const openAiRes = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: systemInstruction },
          ...history,
          { role: "user", content: prompt },
        ],
        temperature: 0.5,
      }),
    });

    if (!openAiRes.ok) {
      return NextResponse.json(
        { ok: false, error: `OpenAI API returned status ${openAiRes.status}` },
        { status: openAiRes.status }
      );
    }

    const data = await openAiRes.json();
    const content =
      data?.choices?.[0]?.message?.content ?? "No response returned from OpenAI.";

    return NextResponse.json({ ok: true, content, runtime: "cloud-api" });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "Cloud gateway error",
      },
      { status: 500 }
    );
  }
}
