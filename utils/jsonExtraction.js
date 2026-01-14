function extractJsonFromText(text) {
    if (!text || typeof text !== "string") {
        throw new Error("Invalid input: expected string");
    }

    // 1. Remove markdown code fences if present
    let cleaned = text
        .replace(/```json\s*/gi, "")
        .replace(/```\s*/g, "")
        .trim();

    // 2. Find first JSON object
    const firstBrace = cleaned.indexOf("{");
    const lastBrace = cleaned.lastIndexOf("}");

    if (firstBrace === -1 || lastBrace === -1) {
        throw new Error("No JSON object found in text");
    }

    const jsonString = cleaned.substring(firstBrace, lastBrace + 1);

    // 3. Parse safely
    try {
        return JSON.parse(jsonString);
    } catch (err) {
        console.error("❌ JSON Parse Error");
        console.error(jsonString);
        throw err;
    }
}

module.exports = extractJsonFromText;
