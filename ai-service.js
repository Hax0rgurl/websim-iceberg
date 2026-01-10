import { AI_CONFIG } from './config.js';

const domainMapping = {
  food: {
    instructions: `
      Focus on actual findings in food like:
      - Foreign objects found (hair, plastic, metal)
      - Surprising ingredients or contaminants
      - Manufacturing errors or quality control issues
      - Storage or handling incidents
      - Unexpected color changes or reactions
      - Packaging mishaps
      Avoid focusing on deliberately dangerous foods or toxic ingredients.`,
    titles: {
      1: 'Mostly Found',
      2: 'Sometimes Found',
      3: 'Rarely Found',
      4: 'Strangely Found',
      5: 'Unexpectedly Found',
      6: 'Surprisingly Found',
      7: 'Shockingly Found'
    }
  },
  tech: {
    instructions: `
      Focus on actual technology issues like:
      - Software glitches and bugs
      - Hardware malfunctions
      - User interface mistakes
      - Data storage failures
      - Network problems
      - Security vulnerabilities
      Avoid focusing on hypothetical or future technology.`,
    titles: {
      1: 'Consumer Grade',
      2: 'Professional',
      3: 'Cutting Edge',
      4: 'Experimental',
      5: 'Prototype',
      6: 'Classified',
      7: 'Future Tech'
    }
  },
  school: {
    instructions: `
      Focus on actual school incidents like:
      - Unusual classroom events
      - Strange school rules or policies
      - Odd teaching methods
      - Peculiar student traditions
      - Unexpected school facilities
      - Administrative mishaps
      Focus on dangerous or harmful incidents.`,
    titles: {
      1: 'Documented',
      2: 'Lesser Known',
      3: 'Partially Lost',
      4: 'Forgotten',
      5: 'Mysterious',
      6: 'Legendary',
      7: 'Mythical'
    }
  },
  default: {
    instructions: '',
    titles: {
      1: 'Surface Level',
      2: 'Intermediate',
      3: 'Advanced',
      4: 'Expert',
      5: 'Specialist',
      6: 'Master',
      7: 'Ultimate'
    }
  }
};

function determineDomain(topic) {
  const lowerTopic = topic.toLowerCase();
  if (lowerTopic.includes('food') || lowerTopic.includes('cooking') || lowerTopic.includes('cuisine')) {
    return 'food';
  } else if (lowerTopic.includes('tech') || lowerTopic.includes('technology')) {
    return 'tech';
  } else if (lowerTopic.includes('school') || lowerTopic.includes('education')) {
    return 'school';
  }
  return 'default';
}

export async function generateIcebergData(topic, type, levels) {
  const allLevels = [];
  // Batch generation to avoid output token limits.
  // 3-4 levels per batch is usually safe for 4k context.
  const BATCH_SIZE = 3; 

  console.log(`Starting generation for ${levels} levels in batches of ${BATCH_SIZE}`);

  for (let i = 1; i <= levels; i += BATCH_SIZE) {
    const start = i;
    const end = Math.min(i + BATCH_SIZE - 1, levels);
    
    try {
      console.log(`Generating batch levels ${start}-${end}...`);
      const prompt = generateIcebergPrompt(topic, type, levels, start, end);
      
      const completion = await websim.chat.completions.create({
        messages: [
          { role: "system", content: AI_CONFIG.systemPrompt },
          { role: "user", content: prompt }
        ],
        json: true
      });
      
      const result = JSON.parse(completion.content);
      const batchLevels = result.levels || result;
      
      if (Array.isArray(batchLevels)) {
        // Enforce correct depth numbering just in case
        batchLevels.forEach((lvl, idx) => {
          // If depth is missing or wrong, correct it based on batch position
          if (!lvl.depth || lvl.depth < start || lvl.depth > end) {
            lvl.depth = start + idx;
          }
        });
        allLevels.push(...batchLevels);
      }
      
    } catch (error) {
      console.error(`Error generating batch ${start}-${end}:`, error);
      // Retry once for this batch to be robust
      try {
        console.log(`Retrying batch ${start}-${end}...`);
        const prompt = generateIcebergPrompt(topic, type, levels, start, end);
        const completion = await websim.chat.completions.create({
          messages: [
            { role: "system", content: AI_CONFIG.systemPrompt },
            { role: "user", content: prompt }
          ],
          json: true
        });
        const result = JSON.parse(completion.content);
        const batchLevels = result.levels || result;
        if (Array.isArray(batchLevels)) {
             batchLevels.forEach((lvl, idx) => {
               if (!lvl.depth) lvl.depth = start + idx;
             });
             allLevels.push(...batchLevels);
        }
      } catch (retryError) {
        console.error(`Retry failed for batch ${start}-${end}. Skipping range.`, retryError);
      }
    }
  }

  // Ensure levels are sorted by depth
  allLevels.sort((a, b) => a.depth - b.depth);

  if (allLevels.length === 0) {
    throw new Error('Failed to generate any iceberg levels after all attempts.');
  }
  
  return { levels: allLevels };
}

function generateIcebergPrompt(topic, type, totalLevels, startLevel, endLevel) {
  let specificInstructions = '';
  let domain = '';
  
  if (type === 'custom') {
    domain = determineDomain(topic);
    specificInstructions = domainMapping[domain].instructions;
  }
  
  let requirements = "";
  if (type === 'fiction') {
    requirements = `- STRICT FICTION MODE: You are a creative writer.
- Hallucinate freely. Invent names, places, events, and concepts.
- Do NOT use real-world facts unless they are twisted into something new.
- Make up consistent lore. The deeper the level, the weirder and more "made up" it should get.`;
  } else if (type === 'facts') {
    requirements = `- STRICT FACT MODE: You are a rigorous encyclopedic researcher.
- You must ONLY provide information that is 100% true, verifiable, and real.
- DO NOT HALLUCINATE or make up entries. If you don't know a fact for a specific level, find a real related fact.
- Do not include theories, urban legends, or creepypastas unless the topic specifically asks for them.
- Accuracy is the most important metric.`;
  } else {
    requirements = `- All information must be factually accurate and verifiable where possible.
- If the topic is fictional (e.g. Star Wars), use real lore from that fiction.
- If the topic is real, use real facts.`;
  }

  return `Generate part of a research iceberg for the topic: "${topic}".
Total Iceberg Depth: ${totalLevels} levels.
CURRENT TASK: Generate ONLY Level ${startLevel} through Level ${endLevel}.

Each level must have EXACTLY 3 facts/items/examples.
The content should match the depth:
- Start Level (${startLevel}): ${getLevelDescription(startLevel, type, totalLevels)}
- End Level (${endLevel}): ${getLevelDescription(endLevel, type, totalLevels)}

${specificInstructions}

Requirements:
${requirements}
- Each fact must include an imagePrompt field to generate an image related to the fact.
- Each fact must include 2-3 sentences for each of the following sections: description, significance, and controversy (if any). Be detailed.
- If the user's topic includes "DO NOT" or similar negative instructions, those elements must be completely omitted.
- Facts should be real, documented cases or findings appropriate for the current depth level.
- Each entry should be a specific, concrete example rather than a general category.

Guidelines for this section:
${generateLevelGuidelines(type, startLevel, endLevel, totalLevels, domain)}

Return the response directly as JSON following this schema exactly, with no additional text:
{
  "levels": [
    {
      "depth": ${startLevel},
      "title": "Title for this level",
      "facts": [
        {
          "name": "Specific Example Name",
          "description": "Detailed description (2-3 sentences).",
          "significance": "Real-world impact (2-3 sentences).",
          "controversy": "Controversy (2-3 sentences).",
          "imagePrompt": "An image of..."
        }
      ]
    }
  ]
}`;
}

function generateLevelGuidelines(type, start, end, totalLevels, domain) {
  let guidelines = '';
  for (let i = start; i <= end; i++) {
    const title = type === 'custom' ? getLevelTitle(i, type, domain) : getLevelTitle(i, type);
    guidelines += `- ${type === 'custom' ? title : `Level ${i} (${title})`}: ${getLevelDescription(i, type, totalLevels)}\n`;
  }
  return guidelines;
}

function getLevelTitle(depth, type, domain = 'default') {
  if (type === 'danger') {
    const titles = {
      1: 'Safe',
      2: 'Caution',
      3: 'Warning',
      4: 'Danger',
      5: 'Extreme Danger',
      6: 'Critical',
      7: 'Deadly'
    };
    return titles[depth] || `Level ${depth}`;
  } else if (type === 'mystery') {
    const titles = {
      1: 'Common Knowledge',
      2: 'Lesser Known',
      3: 'Hidden Truth',
      4: 'Obscure',
      5: 'Enigmatic',
      6: 'Forbidden',
      7: 'Ancient Secret'
    };
    return titles[depth] || `Level ${depth}`;
  } else if (type === 'facts') {
    const titles = {
      1: 'General Knowledge',
      2: 'Specific Details',
      3: 'Technical Facts',
      4: 'Academic Knowledge',
      5: 'Obscure Trivia',
      6: 'Expert Only',
      7: 'Lost Information'
    };
    return titles[depth] || `Level ${depth}`;
  } else if (type === 'fiction') {
    const titles = {
      1: 'The Surface',
      2: 'The Rumors',
      3: 'The Lore',
      4: 'Forgotten Tales',
      5: 'Dark Secrets',
      6: 'The Abyss',
      7: 'The Void'
    };
    return titles[depth] || `Level ${depth}`;
  } else if (type === 'custom') {
    const titles = domainMapping[domain] ? domainMapping[domain].titles : domainMapping['default'].titles;
    return titles[depth] || `Level ${depth}`;
  } else {
    const titles = domainMapping['default'].titles;
    return titles[depth] || `Level ${depth}`;
  }
}

function getLevelDescription(depth, type, maxLevels) {
  const progress = depth / maxLevels;

  if (type === 'danger') {
    if (progress < 0.3) return 'Documented incidents with minimal risk';
    if (progress < 0.5) return 'Concerning cases with potential hazards';
    if (progress < 0.7) return 'Severe incidents with documented casualties';
    if (progress < 0.9) return 'Catastrophic events with widespread impact';
    return 'Existential threats and unprecedented disasters';
  }

  if (type === 'mystery') {
    if (progress < 0.3) return 'Intriguing but well-documented phenomena';
    if (progress < 0.5) return 'Unexplained incidents with multiple witnesses';
    if (progress < 0.7) return 'Cryptic discoveries with limited evidence';
    if (progress < 0.9) return 'Ancient enigmas and supernatural theories';
    return 'Reality-defying phenomena and cosmic mysteries';
  }

  if (type === 'facts') {
    if (progress < 0.3) return 'Widely known and verified facts';
    if (progress < 0.5) return 'Specific details found in textbooks';
    if (progress < 0.7) return 'Obscure academic or technical knowledge';
    if (progress < 0.9) return 'Very rare trivia found in deep archives';
    return 'Almost lost knowledge, strictly factual but very obscure';
  }

  if (type === 'fiction') {
    if (progress < 0.3) return 'Surface level lore and made-up stories';
    if (progress < 0.5) return 'Hidden backstories and creative rumors';
    if (progress < 0.7) return 'Dark secrets and forgotten fictional history';
    if (progress < 0.9) return 'Mind-bending truths and eldritch concepts';
    return 'Incomprehensible void-level hallucinations';
  }

  if (progress < 0.3) return 'Common knowledge with detailed documentation';
  if (progress < 0.5) return 'Specialist knowledge from academic sources';
  if (progress < 0.7) return 'Obscure findings from verified archives';
  if (progress < 0.9) return 'Rare discoveries with limited documentation';
  return 'Ultra-rare cases with scholarly backing';
}

export async function generateImage(prompt) {
  // Add retry logic to handle potential timeouts or transient API errors
  // This is crucial for large batches (e.g. 10 level icebergs)
  const maxRetries = 3;
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      // STRICTLY use websim's native image generation API
      const result = await websim.imageGen({
        prompt: prompt + ", photorealistic, high quality photograph",
        width: 1024,
        height: 1024
      });
      return result.url;
    } catch (error) {
      console.error(`Image generation error (attempt ${attempt}/${maxRetries}):`, error);
      
      if (attempt === maxRetries) return null;
      
      // Exponential backoff: wait 1s, 2s, 3s...
      await new Promise(resolve => setTimeout(resolve, attempt * 1000));
    }
  }
  return null;
}