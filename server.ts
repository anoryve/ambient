import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const app = express();
const PORT = 3000;

// Allow JSON body parsing
app.use(express.json({ limit: "50mb" }));

// Endpoint to generate music using Lyria via Gemini SDK
app.post("/api/generate-music", async (req, res) => {
  const { prompt, duration = "30s", isPro = false } = req.body;

  if (!prompt) {
    return res.status(400).json({ error: "Prompt is required." });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return res.status(400).json({
      error: "API_KEY_MISSING",
      message: "Google Gemini API Key is missing. Please add GEMINI_API_KEY to your Secrets in AI Studio Settings.",
    });
  }

  try {
    // Lazy initialization of GoogleGenAI SDK to prevent startup crashes if key is initially absent
    const ai = new GoogleGenAI({ apiKey });

    // Select the appropriate Lyria model: Clip for <=30s, Pro for full-length
    const model = isPro ? "lyria-3-pro-preview" : "lyria-3-clip-preview";

    console.log(`Calling ${model} with prompt: "${prompt}"`);

    // Call Lyria model using generateContentStream
    const responseStream = await ai.models.generateContentStream({
      model,
      contents: prompt,
    });

    let audioBase64 = "";
    let lyrics = "";
    let mimeType = "audio/wav";

    for await (const chunk of responseStream) {
      const parts = chunk.candidates?.[0]?.content?.parts;
      if (!parts) continue;

      for (const part of parts) {
        if (part.inlineData?.data) {
          if (!audioBase64 && part.inlineData.mimeType) {
            mimeType = part.inlineData.mimeType;
          }
          audioBase64 += part.inlineData.data;
        }
        if (part.text && !lyrics) {
          lyrics = part.text;
        }
      }
    }

    if (!audioBase64) {
      throw new Error("No audio data was returned by the Lyria music generator.");
    }

    return res.json({
      success: true,
      audioBase64,
      lyrics,
      mimeType,
      model,
    });
  } catch (error: any) {
    console.error("Error generating music with Lyria:", error);
    
    const errMsg = typeof error === 'string' ? error : (error.message || "");
    const isQuotaExceeded = errMsg.includes("Quota exceeded") || 
                            errMsg.includes("RESOURCE_EXHAUSTED") || 
                            error.status === 429 || 
                            error.code === 429 ||
                            JSON.stringify(error).includes("RESOURCE_EXHAUSTED") ||
                            JSON.stringify(error).includes("Quota exceeded");

    if (isQuotaExceeded) {
      return res.status(429).json({
        error: "QUOTA_EXCEEDED",
        message: "Google Lyria AI 音乐大模型目前仅对开通了特定付费计划或测试白名单的 Google AI Studio 密钥开放（免费层额度为 0）。由于您的 API 密钥处于 Free Tier（免费层），调用 lyria-3-clip-preview 模型时被限制。",
      });
    }

    return res.status(500).json({
      error: "GENERATION_FAILED",
      message: error.message || "An error occurred during music generation with Lyria AI.",
    });
  }
});

// Configure Vite or Static asset serving
async function setupServer() {
  if (process.env.NODE_ENV !== "production") {
    // In development mode, mount Vite middleware to handle hot module loading & frontend assets
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // In production mode, serve the static assets from the 'dist' directory
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server is running at http://0.0.0.0:${PORT}`);
  });
}

setupServer();
