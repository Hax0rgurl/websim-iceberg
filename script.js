document.addEventListener('DOMContentLoaded', () => {
  const categoryInput = document.getElementById('categoryInput');
  const generateBtn = document.getElementById('generateBtn');
  const downloadBtn = document.getElementById('downloadBtn');
  const progressBar = document.getElementById('progressBar');
  const icebergChart = document.getElementById('icebergChart');
  let icebergData = [];

  generateBtn.addEventListener('click', () => generateIceberg(categoryInput.value.trim()));
  downloadBtn.addEventListener('click', downloadAllResearch);

  async function generateIceberg(topic) {
    if (!topic) return;
    toggleButtonState(generateBtn, true, 'Generating...');
    resetProgress();
    icebergChart.innerHTML = '';
    try {
      icebergData = await fetchIcebergData(topic);
      await fetchAllImages(icebergData);
      displayIceberg(icebergData);
    } catch (error) {
      console.error('Error generating iceberg:', error);
      alert('Error generating iceberg');
    } finally {
      toggleButtonState(generateBtn, false, 'Generate');
      setProgress(100);
    }
  }

  async function fetchIcebergData(topic) {
    const response = await fetch('/api/ai_completion', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({ prompt: generateIcebergPrompt(topic), data: topic })
    });
    const data = await response.json();
    return data.levels;
  }

  function generateIcebergPrompt(topic) {
    return `Generate a 7-level research iceberg for the topic: "${topic}". Each level should have EXACTLY 3 facts/items/examples, getting progressively more obscure and mysterious.

Requirements:

- All information must be factually accurate and verifiable.
- Each fact must include an imagePrompt field containing a description of an image related to the fact.
- Each fact must include 2-3 sentences for each of the following sections: description, significance, and controversy (if any). Be detailed.
- If the user's topic includes "DO NOT" or similar negative instructions, those elements must be completely omitted.
- Facts should not be fabricated or embellished.

Guidelines:

- Level 1: Common knowledge, widely known examples with detailed factual backing.
- Level 2: Slightly less known but still recognizable, with historical documentation.
- Level 3: Enthusiast-level knowledge with academic sources.
- Level 4: Specialist knowledge and rare examples from primary sources.
- Level 5: Obscure historical or technical details from verified archives.
- Level 6: Rare, forgotten, or hidden examples with documented evidence.
- Level 7: Ultra-rare, mysterious, or controversial cases with scholarly backing.

<TypeScript-interface>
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
<TypeScript-interface>

<example>
{
  "levels": [
    {
      "depth": 1,
      "title": "Surface Level",
      "facts": [
        {
          "name": "Fact Name",
          "description": "Detailed description (2-3 sentences).",
          "significance": "Detailed significance (2-3 sentences).",
          "imagePrompt": "An image of..."
        }
      ]
    }
  ]
}
<example>
`;
  }

  async function fetchAllImages(levels) {
    const imagePromises = levels.flatMap(level =>
      level.facts.map(fact => generateImageForFact(fact))
    );
    await Promise.all(imagePromises);
  }

  async function generateImageForFact(fact) {
    try {
      // Using WebSim.ai image generation endpoint for images
      const response = await fetch('/api/generate_image', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({ prompt: fact.imagePrompt })
      });
      const data = await response.json();
      fact.imageURL = data.imageURL;
    } catch (error) {
      console.error('Error generating image:', error);
      fact.imageURL = '';
    }
  }

  function displayIceberg(levels) {
    icebergChart.innerHTML = '';
    levels.forEach((level, index) => {
      const levelDiv = document.createElement('div');
      levelDiv.className = 'level';
      const titleEl = document.createElement('h2');
      titleEl.className = 'level-title';
      titleEl.textContent = `Level ${level.depth} - ${level.title}`;
      levelDiv.appendChild(titleEl);
      const entriesList = document.createElement('ul');
      entriesList.className = 'entries';
      level.facts.forEach((fact, i) => {
        const li = document.createElement('li');
        li.textContent = fact.name;
        li.addEventListener('click', () => toggleFactDetails(fact, li));
        li.style.animationDelay = `${(index * 0.3) + (i * 0.1)}s`;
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
    return `
      <img src="${fact.imageURL}" alt="${fact.imagePrompt}" width="300" height="300" class="float-left"/>
      <h3>${fact.name}</h3>
      <p><strong>Description</strong>: ${fact.description}</p>
      <p><strong>Significance</strong>: ${fact.significance}</p>
      ${fact.controversy ? `<p><strong>Controversy</strong>: ${fact.controversy}</p>` : ''}
      <div style="clear: both;"></div>
    `;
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
        acc += `\n=== Level ${level.depth} - ${level.title} ===\n\n`;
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
    // If the button is downloadBtn, use generating-download class; otherwise, use generating class.
    if (isLoading) {
      if (button.id === 'downloadBtn') {
        button.classList.add('generating-download');
      } else {
        button.classList.add('generating');
      }
    } else {
      if (button.id === 'downloadBtn') {
        button.classList.remove('generating-download');
      } else {
        button.classList.remove('generating');
      }
    }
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