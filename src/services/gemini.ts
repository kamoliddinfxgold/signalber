import { GoogleGenAI, Type } from "@google/genai";
import { getRealTimePrice } from "./marketService";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface TradingSignal {
  pair: string;
  type: 'BUY' | 'SELL';
  entry: number;
  tp: number;
  sl: number;
  strategy: string;
  confidence: number;
  reasoning: string;
  timestamp: string;
}

export interface SignalResponse {
  currentPrice: number;
  signals: TradingSignal[];
}

export async function generateSignals(pair: string): Promise<SignalResponse> {
  const model = "gemini-3-flash-preview";
  
  // 1. Get real-time price from API first
  const realPrice = await getRealTimePrice(pair);
  
  const now = new Date().toISOString();
  const prompt = `Bugungi sana va vaqt: ${now}. 
  ${pair} juftligining hozirgi aniq bozor narxi: ${realPrice || 'aniqlanmadi'}.
  
  VAZIFA:
  Shu narxdan (${realPrice}) kelib chiqib, professional trading signallarini ishlab chiq (3 ta signal).
  Agar narx 0 bo'lsa, Google Search orqali eng oxirgi narxni topib ishlat.
  Strategiyalar: Scalping, Day Trading va Trend Following.
  
  Javobni FAQAT JSON formatida qaytar:
  {
    "currentPrice": ${realPrice || 'topilgan_narx'},
    "signals": [
      {
        "pair": "${pair}",
        "type": "BUY/SELL",
        "entry": kirish_narxi,
        "tp": foyda_olish_narxi,
        "sl": zararni_toxtatish_narxi,
        "strategy": "strategiya_nomi",
        "confidence": ishonch_foizi,
        "reasoning": "texnik_sababi_ozbekcha",
        "timestamp": "${now}"
      }
    ]
  }`;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }], // Keep search as fallback for analysis
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            currentPrice: { type: Type.NUMBER },
            signals: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  pair: { type: Type.STRING },
                  type: { type: Type.STRING, enum: ['BUY', 'SELL'] },
                  entry: { type: Type.NUMBER },
                  tp: { type: Type.NUMBER },
                  sl: { type: Type.NUMBER },
                  strategy: { type: Type.STRING },
                  confidence: { type: Type.NUMBER },
                  reasoning: { type: Type.STRING },
                  timestamp: { type: Type.STRING }
                },
                required: ['pair', 'type', 'entry', 'tp', 'sl', 'strategy', 'confidence', 'reasoning', 'timestamp']
              }
            }
          },
          required: ['currentPrice', 'signals']
        }
      }
    });

    const data = JSON.parse(response.text || "{}");
    
    return {
      currentPrice: data.currentPrice || realPrice || (pair === 'XAU/USD' ? 2650 : 1.0850),
      signals: data.signals || []
    };
  } catch (error) {
    console.error("Error generating signals:", error);
    return { 
      currentPrice: realPrice || (pair === 'XAU/USD' ? 2650 : 1.0850), 
      signals: [] 
    };
  }
}
