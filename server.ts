import { localApiOnly } from './local-api-guard.mjs';
import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const PORT = 3000;

async function startServer() {
  const app = express();
app.use('/api', localApiOnly(() => PORT));
  app.use(express.json({ limit: "10mb" }));

  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });

  // API to generate text posts
  app.post("/api/generate-posts", async (req, res) => {
    try {
      const { idea, tone } = req.body;

      if (!idea || !tone) {
        return res.status(400).json({ error: "Missing idea or tone" });
      }

      const prompt = `You are an expert social media manager.
Given the following idea and desired tone, generate 3 drafted posts tailored for:
1. LinkedIn (long-form, professional, engaging)
2. Twitter (short, punchy, under 280 characters, use relevant hashtags)
3. Instagram (visual-focused, engaging caption, heavy use of emojis and hashtags)

Idea: ${idea}
Tone: ${tone}

For each post, also suggest a highly descriptive visual prompt for an image that pairs well with the post. Return the response as JSON.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.1-pro-preview",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              linkedin: {
                type: Type.OBJECT,
                properties: {
                  content: { type: Type.STRING },
                  imagePrompt: { type: Type.STRING },
                },
                required: ["content", "imagePrompt"],
              },
              twitter: {
                type: Type.OBJECT,
                properties: {
                  content: { type: Type.STRING },
                  imagePrompt: { type: Type.STRING },
                },
                required: ["content", "imagePrompt"],
              },
              instagram: {
                type: Type.OBJECT,
                properties: {
                  content: { type: Type.STRING },
                  imagePrompt: { type: Type.STRING },
                },
                required: ["content", "imagePrompt"],
              },
            },
            required: ["linkedin", "twitter", "instagram"],
          },
        },
      });

      const text = response.text;
      if (!text) throw new Error("No text returned from Gemini");
      res.json(JSON.parse(text));
    } catch (error: any) {
      console.error("Error generating posts:", error);
      res.status(500).json({ error: error.message || "Failed to generate posts" });
    }
  });

  // API to generate an image
  app.post("/api/generate-image", async (req, res) => {
    try {
      const { prompt, aspectRatio, imageSize } = req.body;

      if (!prompt) {
        return res.status(400).json({ error: "Missing prompt" });
      }

      // Check if aspect ratio is 21:9 which is not standard.
      // The supported standard aspect ratios are "1:1", "3:4", "4:3", "9:16", and "16:9".
      // gemini-3-pro-image doesn't explicitly support 21:9, maybe we can try or map it to 16:9?
      // "gemini-3.1-flash-image additionally supports "1:4", "1:8", "4:1", and "8:1"."
      // Actually we are using gemini-3-pro-image. We'll pass it anyway, if it errors, we can catch it.
      let finalRatio = aspectRatio;
      if (finalRatio === "21:9") finalRatio = "16:9"; // fallback just in case

      const response = await ai.models.generateContent({
        model: "gemini-3-pro-image",
        contents: {
          parts: [{ text: prompt }],
        },
        config: {
          imageConfig: {
            aspectRatio: finalRatio || "1:1",
            imageSize: imageSize || "1K",
          },
        },
      });

      let base64Image = null;
      if (response.candidates && response.candidates.length > 0) {
        for (const part of response.candidates[0].content.parts) {
          if (part.inlineData) {
            base64Image = part.inlineData.data;
            break;
          }
        }
      }

      if (!base64Image) {
        throw new Error("No image generated");
      }

      res.json({ image: `data:image/png;base64,${base64Image}` });
    } catch (error: any) {
      console.error("Error generating image:", error);
      res.status(500).json({ error: error.message || "Failed to generate image" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "127.0.0.1", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
