import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini SDK with custom User-Agent as instructed by System Skills
const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.warn("GEMINI_API_KEY environment variable is not defined. AI suggestions will operate in fail-safe fallback mode.");
    return null;
  }
  return new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
};

// POST end-point to retrieve structured clinical/nutritional diet advice from Gemini
app.post("/api/suggestions", async (req, res) => {
  try {
    const { recentReadings, mealDetailsToAnalyze, dailySugarGoal } = req.body;

    const ai = getGeminiClient();
    if (!ai) {
      // Return a professional offline fallback dataset if the API Key is not set up
      return res.json({
        status: "warning",
        summary: "API Key configure nahi hai, isliye hum aam sehat mand suggestions faraham kar rahy hain.",
        summaryEnglish: "The API Key is not configured, providing general diabetic nutrition guidelines.",
        dos: [
          "Fibre se bharpoor khana khayein jese sabziyan aur beans (Eat high-fiber foods like vegetables and beans).",
          "Koshish karein ke rozana kam se kam 30 mins tak chalein (Aim for at least 30 minutes of brisk walking daily).",
          "Ziada pani piyein (Stay hydrated with plenty of water)."
        ],
        donts: [
          "Meethi cheezein, cold drinks aur baazar k khano se parhez karein (Avoid sugary sweets, soft drinks, and junk food).",
          "Sufaid chawal aur maida se bani hui cheezon se parhez karein (Limit white rice and refined flour products)."
        ],
        analysis: "Tension aur be-waqt khane se blood sugar level up-down ho sakta hai (Irregular eating can cause spikes).",
        glycemicIndexImpact: "Medium",
        suggestedAlternatives: [
          "Brown rice ya multigrain roti (Brown rice or multigrain flatbread)",
          "Sada Dahi ya pheeka dukan wala dahi (Plain yogurt)"
        ]
      });
    }

    // Construct detailed prompt for Gemini based on user blood sugar status
    const readingsContext = recentReadings && recentReadings.length > 0
      ? recentReadings.slice(-5).map((r: any) => `${r.timestamp}: ${r.value} mg/dL (${r.type}) ${r.notes ? `[Notes: ${r.notes}]` : ""}`).join("\n")
      : "No readings logged yet.";

    const prompt = `
      You are a specialized diabetic advisor, nutritionist, and health assistant.
      A user is tracking their blood sugar level. You must analyze their health state and their request or meal details to provide accurate and encouraging nutrition, meal suggestions, and actionable life-saving advice.
      
      User's target blood sugar range is generally: ${dailySugarGoal?.min || 80} to ${dailySugarGoal?.max || 140} mg/dL.
      Recent Blood Sugar readings:
      ${readingsContext}

      User is asking for nutrition advice or wants to evaluate this meal / food item / question:
      "${mealDetailsToAnalyze || "Please provide overall healthy diabetic diet suggestions"}"

      IMPORTANT: Provide your response in both Roman Urdu (Urdu written in English alphabets so a Pakistani/North Indian patient can read it easily on screen) and simple English.
      Evaluate the Glycemic Index impact of the food they described: Low, Medium, or High.
      Provide healthier alternatives if the food is high in carbs or sugar.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: `You are an expert AI Diabetic Nutritionist. Your responses must be supportive, highly practical, and formatted strictly in JSON matching the specified schema. Keep advice short, clean, and directly related to the user's input meal and sugar trends.`,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: ["status", "summary", "summaryEnglish", "dos", "donts", "analysis", "glycemicIndexImpact", "suggestedAlternatives"],
          properties: {
            status: {
              type: Type.STRING,
              description: "Must be 'success' if sugar levels look completely normal/good, 'warning' if they are slightly fluctuating, or 'alert' if readings are spiking high or dropping very low.",
            },
            summary: {
              type: Type.STRING,
              description: "A summary of recommendations and current metabolic standing in friendly Roman Urdu.",
            },
            summaryEnglish: {
              type: Type.STRING,
              description: "The summary in clear, simple English.",
            },
            dos: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "List of 2-3 specific foods, activities, or actions to take right now (combine Urdu translation and English, e.g. 'Phalli aur Daal khayen (Eat beans and lentils)').",
            },
            donts: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "List of 2-3 specific foods, behaviors, or habits to avoid immediately (e.g. 'Meethay ka parhez karein (Avoid sweets/refined carbs)').",
            },
            analysis: {
              type: Type.STRING,
              description: "A brief 2-sentence metabolic analysis of how their food choice interacts with their recent/current blood sugar trend.",
            },
            glycemicIndexImpact: {
              type: Type.STRING,
              description: "Choose from: 'Low', 'Medium', 'High'.",
            },
            suggestedAlternatives: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "2-3 healthier diabetic-safe alternative foods with lower glycemic index matching their current food inquiry.",
            }
          }
        }
      }
    });

    const parsedData = JSON.parse(response.text || "{}");
    return res.json(parsedData);
  } catch (error: any) {
    console.error("Gemini Suggestions Error:", error);
    return res.status(500).json({
      error: "Safarishat faraham karne mein khata pesh aayi.",
      details: error.message
    });
  }
});

// Configure Vite middleware in development or direct static serving in production
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    console.log("Setting up Vite development middleware...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Serving static files in production...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server started successfully on http://0.0.0.0:${PORT}`);
  });
}

startServer();
