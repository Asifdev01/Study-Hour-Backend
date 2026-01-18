const { generateCourse } = require('../services/geminiService');
const { getPerfectVideoLink } = require('./videoController');
const vectorDB = require('../db/vectorDB');
const { sendError, sendResponse } = require('../utils/responseTemplates');
const { Course } = require("../models");

const GEMINI_MODEL_FOR_COURSE = process.env.GEMINI_MODEL_FOR_COURSE || "gemini-1.5-flash";

// generateCourseJson has been moved to services/geminiService.js


/**
 * Iterates through each day in the course JSON and updates the supplementaryVideo field
 * by calling the external YouTube-link generator API.
 * @param {Object} courseJson - The course JSON structure.
 * @returns {Promise<Object>} - A promise that resolves with the updated course JSON.
 */
async function updateCourseJsonWithVideos(courseJson) {
  for (const week of courseJson.weeks) {
    for (const day of week.days) {
      const { topic, description } = day;
      const newVideoLink = await getPerfectVideoLink(topic, description);
      day.supplementaryVideo = newVideoLink;
    }
  }
  console.log('Youtube Link attached in course ');
  return courseJson;
}

/**
 * Main function to generate the course JSON and update it with video links.
 * @param {string} courseTitle - The course title.
 * @param {string} courseOverview - The course overview.
 */
async function createCompleteCourse(req, res) {
  const { courseTitle, courseOverview } = req.body;
  if (!courseTitle) {
    return res.status(400).json({ error: 'Course title and overview are required.' });
  }

  try {
    // Check if the course is available on my vector database or not.

    // console.log('Finding similar course in vector DB');
    //   const similarCourse = await vectorDB.findSimilarCourse(courseTitle, courseOverview);
    //   if (similarCourse) {
    //     return res.json(similarCourse);
    //   }
    // console.log(' similar course not found in vector DB');


    console.log('Course Generation Started with AI Model: ', GEMINI_MODEL_FOR_COURSE);
    const generatedCourseJson = await generateCourse(courseTitle, courseOverview);
    console.log("Generated Course JSON:", generatedCourseJson);

    // Step 2: Update the generated JSON with video links for each day.
    const updatedCourseJson = await updateCourseJsonWithVideos(generatedCourseJson);
    console.log("Updated Course JSON with Videos:");
    console.log(JSON.stringify(updatedCourseJson, null, 2));

    const savedCourse = await Course.create({
      courseTitle: courseTitle,
      courseOverview: courseOverview ? courseOverview : courseTitle,
      courseStructure: updatedCourseJson,
    });
    console.log("Course successfully saved to the database:", savedCourse.id);

    res.status(201).json({
      success: true,
      courseId: savedCourse.id, // ✅ THIS IS REQUIRED
    });

  } catch (error) {
    console.error("Error creating complete course JSON:", error);

    return sendError(res, error);
  }
}

async function generateMockCourse(req, res) {
  const { courseTitle } = req.body;
  if (!courseTitle) {
    return res.status(400).json({ error: 'Course title is required.' });
  }

  const mockResponse = {
    courseTitle: courseTitle,
    courseOverview: "Comprehensive overview of " + courseTitle,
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

  return res.status(200).json(mockResponse);
}

async function getCourseById(req, res) {
  const { id } = req.params;
  try {
    const course = await Course.findByPk(id);
    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }
    res.json(course);
  } catch (error) {
    console.error("Error fetching course:", error);
    return sendError(res, error);
  }
}

module.exports = {
  createCompleteCourse,
  generateMockCourse,
  getCourseById
};
