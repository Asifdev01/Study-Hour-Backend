const fetch = require("node-fetch");
const { GoogleGenerativeAI } = require('@google/generative-ai');
const { prompt } = require('../prompts/config');
const extractJsonFromText = require('../utils/jsonExtraction');

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const DEFAULT_MODEL = "gemini-1.5-flash";
const MODEL_NAME = process.env.GEMINI_MODEL_FOR_COURSE || DEFAULT_MODEL;
const USE_MOCK_GEMINI = process.env.USE_MOCK_GEMINI === 'true';

/**
 * Returns a mock course JSON response for development.
 */
const getMockCourse = (courseTitle, courseOverview) => {
    console.log("🚀 Using Mock Gemini Response for development");
    return {
        courseTitle,
        courseOverview: courseOverview || "Comprehensive overview of " + courseTitle,
        weeks: [
            {
                weekNumber: 1,
                weekTitle: "Fundamentals of " + courseTitle,
                days: [
                    {
                        day: 1,
                        topic: "Introduction",
                        title: "Introduction",
                        description: "Getting started with the basics of " + courseTitle
                    },
                    {
                        day: 2,
                        topic: "Core Concepts",
                        title: "Core Concepts",
                        description: "Deep dive into the architecture of " + courseTitle
                    }
                ]
            }
        ]
    };
};

/**
 * Generates course content using Gemini API with automatic fallback to mock data.
 * @param {string} courseTitle 
 * @param {string} courseOverview 
 * @returns {Promise<Object>}
 */
async function generateCourse(courseTitle, courseOverview = courseTitle) {
    // Check if API key is missing or mock mode is explicitly enabled
    if (!process.env.GEMINI_API_KEY || USE_MOCK_GEMINI) {
        if (!process.env.GEMINI_API_KEY) {
            console.warn("⚠️ GEMINI_API_KEY is missing. System will default to Mock Mode.");
        }
        return getMockCourse(courseTitle, courseOverview);
    }

    try {
        const coursePrompt = prompt.coursePrompt
            .replace('{{courseTitle}}', courseTitle)
            .replace('{{courseOverview}}', courseOverview);

        const response = await fetch(
            `https://generativelanguage.googleapis.com/v1/models/${MODEL_NAME}:generateContent?key=${process.env.GEMINI_API_KEY}`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    contents: [
                        {
                            parts: [{ text: coursePrompt }],
                        },
                    ],
                }),
            }
        );

        if (!response.ok) {
            const errText = await response.text();
            console.error("Gemini API Error:", errText);
            return getMockCourse(courseTitle, courseOverview); // Fallback on API error
        }

        const data = await response.json();
        const text = data.candidates[0].content.parts[0].text;
        console.log("Generated course JSON:", text);
        return extractJsonFromText(text);
    } catch (error) {
        console.error("Unexpected error in course generation:", error);
        return getMockCourse(courseTitle, courseOverview); // Fallback on unexpected error
    }
}

module.exports = {
    generateCourse,
    USE_MOCK_GEMINI
};
