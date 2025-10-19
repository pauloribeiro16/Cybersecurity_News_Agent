import { GoogleGenAI } from "@google/genai";
import { marked } from "marked";
import { Source } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });

const generateTitle = async (summary: string): Promise<string> => {
  try {
    const model = 'gemini-2.5-flash';
    const prompt = `Create a short, descriptive title (max 5 words) for the following cybersecurity news summary. Respond only with the title in English. Summary: "${summary}"`;
    const response = await ai.models.generateContent({
      model: model,
      contents: prompt,
    });
    return response.text.trim();
  } catch (error) {
    console.error("Error generating title:", error);
    return "News Summary"; // Fallback title
  }
};


export const analyzeNews = async (topic: string): Promise<{ id: string; timestamp: string; title: string; summary: string; sources: Source[]; topic: string }> => {
  try {
    const model = 'gemini-2.5-flash';
    
    const prompt = `
      You are a cybersecurity expert.
      Find the most important and recent cybersecurity news (last 24-48 hours) worldwide, focusing on the topic: "${topic}".
      Search in multiple languages, especially English, for the best coverage.
      Synthesize the findings into a concise and informative summary in English.
      The summary must be well-structured, using Markdown for formatting (headings, lists, bold).
      CRITICAL: Insert numeric citations in the format [1], [2], etc., within the summary text to reference the sources where the information was extracted. Every key fact or news item must have a corresponding citation.
      IMPORTANT: Start the summary directly with the main findings. Do not include any introductory sentences, conversational filler, or preamble like "As a cybersecurity expert, I have compiled..." or "The last 24 hours have seen...". Get straight to the point.
    `;

    const response = await ai.models.generateContent({
      model: model,
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
      },
    });

    const summary = response.text;
    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const sources: Source[] = groundingChunks;

    if (!summary) {
      throw new Error("The API did not return a summary. Please try again.");
    }

    const title = await generateTitle(summary);
    const id = `summary_${Date.now()}`;
    const timestamp = new Date().toLocaleString('en-US');

    return { id, timestamp, title, summary, sources, topic };
  } catch (error) {
    console.error("Error analyzing news:", error);
    if (error instanceof Error) {
        throw new Error(`Failed to analyze news: ${error.message}`);
    }
    throw new Error("An unknown error occurred while analyzing the news.");
  }
};