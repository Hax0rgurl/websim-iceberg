document.addEventListener('DOMContentLoaded', () => {
  const categoryInput = document.getElementById('categoryInput');
  const generateBtn = document.getElementById('generateBtn');
  const downloadBtn = document.getElementById('downloadBtn');
  const progressBar = document.getElementById('progressBar');
  const icebergChart = document.getElementById('icebergChart');
  const topicType = document.getElementById('topicType');
  const levelCount = document.getElementById('levelCount');

  let icebergData = [];

  generateBtn.addEventListener('click', () => generateIceberg(categoryInput.value.trim()));
  downloadBtn.addEventListener('click', downloadAllResearch);
  topicType.addEventListener('change', updatePlaceholder);

  function updatePlaceholder() {
    const type = topicType.value;
    categoryInput.placeholder = type === 'custom' 
      ? 'Enter your topic...' 
      : type === 'mystery' 
        ? 'e.g., Ancient Civilizations, UFO Sightings...'
        : 'e.g., Natural Disasters, Deep Sea Exploration...';
  }

  function getLevelTitle(depth, type) {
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
    } else { // custom type
      const category = categoryInput.value.toLowerCase();
      let titles;
      if (category.includes('food') || category.includes('cooking') || category.includes('cuisine')) {
        titles = {
          1: 'Mostly Found',
          2: 'Sometimes Found',
          3: 'Rarely Found',
          4: 'Strangely Found',
          5: 'Unexpectedly Found',
          6: 'Surprisingly Found',
          7: 'Shockingly Found'
        };
      } else if (category.includes('science') || category.includes('research') || category.includes('discovery')) {
        titles = {
          1: 'Established Theory',
          2: 'Recent Findings',
          3: 'Ongoing Research',
          4: 'Experimental',
          5: 'Theoretical',
          6: 'Groundbreaking',
          7: 'Revolutionary'
        };
      } else if (category.includes('history') || category.includes('ancient') || category.includes('civilization')) {
        titles = {
          1: 'Documented',
          2: 'Lesser Known',
          3: 'Partially Lost',
          4: 'Forgotten',
          5: 'Mysterious',
          6: 'Legendary',
          7: 'Mythical'
        };
      } else if (category.includes('tech') || category.includes('technology') || category.includes('digital')) {
        titles = {
          1: 'Consumer Issues',
          2: 'System Glitches',
          3: 'Hardware Hiccups',
          4: 'Software Bugs',
          5: 'Network Anomalies',
          6: 'Data Crashes',
          7: 'Code Catastrophes'
        };
      } else if (category.includes('art') || category.includes('culture') || category.includes('creative')) {
        titles = {
          1: 'Mainstream',
          2: 'Underground',
          3: 'Avant-garde',
          4: 'Experimental',
          5: 'Revolutionary',
          6: 'Visionary',
          7: 'Transcendent'
        };
      } else if (category.includes('nature') || category.includes('animal') || category.includes('wildlife')) {
        titles = {
          1: 'Ordinary Sightings',
          2: 'Rare Finds',
          3: 'Endangered',
          4: 'Near Mythical',
          5: 'Recently Spotted',
          6: 'Elusive',
          7: 'Legendary'
        };
      } else {
        titles = {
          1: 'Initial Observations',
          2: 'Emerging Trends',
          3: 'Notable Exceptions',
          4: 'Rare Occurrences',
          5: 'Extraordinary Cases',
          6: 'Unprecedented Findings',
          7: 'Ultimate Rarities'
        };
      }
      const title = titles[depth] || `Unique Level ${depth}`;
      // Ensure we do not output a duplicate such as "Level 1 - Level 1"
      if (title.toLowerCase() === `level ${depth}`.toLowerCase()) {
        const fallback = {
          1: 'Initial Observations',
          2: 'Emerging Trends',
          3: 'Notable Exceptions',
          4: 'Rare Occurrences',
          5: 'Extraordinary Cases',
          6: 'Unprecedented Findings',
          7: 'Ultimate Rarities'
        };
        return fallback[depth] || `Unique Level ${depth}`;
      }
      return title;
    }
  }

  function generateIcebergPrompt(topic, type, levels) {
    let specificInstructions = '';
    
    // Add topic-specific instructions
    if (type === 'custom') {
      const lowerTopic = topic.toLowerCase();
      if (lowerTopic.includes('food') || lowerTopic.includes('cooking') || lowerTopic.includes('cuisine')) {
        specificInstructions = `
        Focus on actual findings in food like:
        - Foreign objects found (hair, plastic, metal)
        - Surprising ingredients or contaminants
        - Manufacturing errors or quality control issues
        - Storage or handling incidents
        - Unexpected color changes or reactions
        - Packaging mishaps
        Avoid focusing on deliberately dangerous foods or toxic ingredients.`;
      } else if (lowerTopic.includes('tech') || lowerTopic.includes('technology')) {
        specificInstructions = `
        Focus on actual technology issues like:
        - Software glitches and bugs
        - Hardware malfunctions
        - User interface mistakes
        - Data storage failures
        - Network problems
        - Security vulnerabilities
        Avoid focusing on hypothetical or future technology.`;
      } else if (lowerTopic.includes('school') || lowerTopic.includes('education')) {
        specificInstructions = `
        Focus on actual school incidents like:
        - Unusual classroom events
        - Strange school rules or policies
        - Odd teaching methods
        - Peculiar student traditions
        - Unexpected school facilities
        - Administrative mishaps
        Avoid focusing on dangerous or harmful incidents.`;
      }
    }

    return `Generate a ${levels}-level research iceberg for the topic: "${topic}". Each level should have EXACTLY 3 facts/items/examples, getting progressively more ${type === 'danger' ? 'dangerous and disturbing' : type === 'mystery' ? 'mysterious and enigmatic' : 'obscure and unusual'}.

    ${specificInstructions}

    Requirements:
    - All information must be factually accurate and verifiable
    - Each fact must include an imagePrompt field containing a description of an image related to the fact
    - Each fact must include 2-3 sentences for each of the following sections: description, significance, and controversy (if any). Be detailed.
    - If the user's topic includes "DO NOT" or similar negative instructions, those elements must be completely omitted
    - Facts should be real, documented cases or findings
    - Each entry should be a specific, concrete example rather than a general category
    - Focus on actual occurrences and findings rather than theories or possibilities

    Guidelines for ${type === 'custom' ? 'Standard' : type.charAt(0).toUpperCase() + type.slice(1)} Mode:
    ${generateLevelGuidelines(type, levels)}

    interface Response {
      levels: Array<{
        depth: number;
        title: string;
        facts: Array<{
          name: string;
          description: string;
          significance: string;
          controversy?: string;
          imagePrompt: string;
        }>;
      }>;
    }
    {
      "levels": [
        {
          "depth": 1,
          "title": "Surface Level",
          "facts": [
            {
              "name": "Specific Example Name",
              "description": "Detailed description of actual finding (2-3 sentences).",
              "significance": "Real-world impact (2-3 sentences).",
              "imagePrompt": "An image of..."
            }
          ]
        }
      ]
    }
    `;
  }

  function generateLevelGuidelines(type, levels) {
    let guidelines = '';
    for (let i = 1; i <= levels; i++) {
      const title = getLevelTitle(i, type);
      guidelines += `- ${type === 'custom' ? title : `Level ${i} (${title})`}: ${getLevelDescription(i, type, levels)}\n`;
    }
    return guidelines;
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
    
    // Custom/Standard type
    if (progress < 0.3) return 'Common knowledge with detailed documentation';
    if (progress < 0.5) return 'Specialist knowledge from academic sources';
    if (progress < 0.7) return 'Obscure findings from verified archives';
    if (progress < 0.9) return 'Rare discoveries with limited documentation';
    return 'Ultra-rare cases with scholarly backing';
  }

  async function generateIceberg(topic) {
    if (!topic) return;
    
    const type = topicType.value;
    const levels = parseInt(levelCount.value);
    
    if (levels < 3 || levels > 7) {
      alert('Please select between 3 and 7 levels');
      return;
    }

    toggleButtonState(generateBtn, true, 'Generating...');
    resetProgress();
    icebergChart.innerHTML = '';

    try {
      // Store topic in localStorage for reference
      localStorage.setItem('lastTopic', topic);
      
      icebergData = await fetchIcebergData(topic, type, levels);
      await fetchAllImages(icebergData);
      displayIceberg(icebergData, type);
    } catch (error) {
      console.error('Error generating iceberg:', error);
      alert('Error generating iceberg');
    } finally {
      toggleButtonState(generateBtn, false, 'Generate');
      setProgress(100);
    }
  }

  async function fetchIcebergData(topic, type, levels) {
    const response = await fetch('/api/ai_completion', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({
        prompt: generateIcebergPrompt(topic, type, levels),
        data: topic
      })
    });
    const data = await response.json();
    return data.levels;
  }

  async function fetchAllImages(levels) {
    const imagePromises = levels.flatMap(level => level.facts.map(fact => generateImageForFact(fact)));
    await Promise.all(imagePromises);
  }

  async function generateImageForFact(fact) {
    try {
      const response = await fetch('/api/ai_completion', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          prompt: `Generate a detailed and vivid image description for the following prompt:
          "${fact.imagePrompt}"
          Ensure the description is suitable for image generation and avoid any disallowed content.`,
          data: fact.imagePrompt
        })
      });
      const data = await response.json();
      fact.imageURL = `https://dummyimage.com/300x300/000/fff&text=${encodeURIComponent(fact.name)}`;
    } catch (error) {
      console.error('Error generating image:', error);
      fact.imageURL = '';
    }
  }

  function displayIceberg(levels, type) {
    icebergChart.innerHTML = '';
    levels.forEach((level, index) => {
      const levelDiv = document.createElement('div');
      levelDiv.className = 'level';
      levelDiv.setAttribute('data-depth', level.depth);
      
      const titleEl = document.createElement('h2');
      titleEl.className = 'level-title';
      titleEl.textContent = `Level ${level.depth} - ${getLevelTitle(level.depth, type)}`;
      levelDiv.appendChild(titleEl);
      
      const entriesList = document.createElement('ul');
      entriesList.className = 'entries';
      level.facts.forEach((fact, i) => {
        const li = document.createElement('li');
        li.textContent = fact.name;
        li.addEventListener('click', () => toggleFactDetails(fact, li));
        li.style.animationDelay = `${(i * 0.1)}s`;
        entriesList.appendChild(li);
      });
      levelDiv.appendChild(entriesList);
      icebergChart.appendChild(levelDiv);
    });
  }

  function toggleFactDetails(fact, element) {
    const existingPanel = element.nextElementSibling;
    if (existingPanel && existingPanel.classList.contains('panel-content')) {
      existingPanel.classList.toggle('active');
    } else {
      const panel = document.createElement('div');
      panel.className = 'panel-content active';
      panel.innerHTML = generateEntryContent(fact);
      element.parentNode.insertBefore(panel, element.nextSibling);
    }
  }

  function generateEntryContent(fact) {
    return `<img src="${fact.imageURL}" alt="${fact.imagePrompt}" width="300" height="300" class="float-left"/>
            <h3>${fact.name}</h3>
            <p><strong>Description</strong>: ${fact.description}</p>
            <p><strong>Significance</strong>: ${fact.significance}</p>
            ${fact.controversy ? `<p><strong>Controversy</strong>: ${fact.controversy}</p>` : ''}
            <div style="clear: both;"></div>`;
  }

  async function downloadAllResearch() {
    const category = categoryInput.value.trim();
    if (!category || !icebergData.length) {
      alert('Please generate an iceberg chart first!');
      return;
    }
    toggleButtonState(downloadBtn, true, 'Downloading...');
    resetProgress();
    try {
      const zip = new JSZip();
      const imgFolder = zip.folder('images');
      let totalFacts = 0;
      let processedFacts = 0;
      const researchContent = icebergData.reduce((acc, level) => {
        acc += `\n=== Level ${level.depth} - ${getLevelTitle(level.depth, topicType.value)} ===\n\n`;
        level.facts.forEach(fact => {
          totalFacts++;
          const content = stripHTML(generateEntryContent(fact));
          acc += `--- ${fact.name} ---\n${content}\n\n`;
        });
        return acc;
      }, `COMPLETE RESEARCH: ${category.toUpperCase()}\n\n`);
      zip.file(`${sanitizeFilename(category)}_research.txt`, researchContent);
      for (const level of icebergData) {
        for (const fact of level.facts) {
          await addImageToZip(imgFolder, fact);
          processedFacts++;
          setProgress((processedFacts / totalFacts) * 100);
        }
      }
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      triggerDownload(zipBlob, `${sanitizeFilename(category)}_research.zip`);
    } catch (error) {
      console.error('Error downloading research:', error);
      alert('Error downloading research');
    } finally {
      toggleButtonState(downloadBtn, false, 'Download All');
      setProgress(100);
    }
  }

  async function addImageToZip(imgFolder, fact) {
    try {
      const response = await fetch(fact.imageURL);
      const blob = await response.blob();
      imgFolder.file(`${sanitizeFilename(fact.name)}.jpg`, blob);
    } catch (error) {
      console.error(`Error downloading image for "${fact.name}":`, error);
    }
  }

  function toggleButtonState(button, isLoading, text) {
    button.classList.toggle('generating', isLoading);
    button.textContent = text;
  }

  function resetProgress() {
    setProgress(0);
  }

  function setProgress(percentage) {
    progressBar.style.width = `${percentage}%`;
  }

  function sanitizeFilename(name) {
    return name.replace(/[^a-z0-9]/gi, '_').toLowerCase();
  }

  function stripHTML(html) {
    const div = document.createElement('div');
    div.innerHTML = html;
    return div.textContent || div.innerText || '';
  }

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }
});