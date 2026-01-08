import { generateIcebergData, generateImage } from './ai-service.js';
import { AI_CONFIG } from './config.js';

document.addEventListener('DOMContentLoaded', () => {
  const categoryInput = document.getElementById('categoryInput');
  const generateBtn = document.getElementById('generateBtn');
  const downloadBtn = document.getElementById('downloadBtn');
  const tipBtn = document.getElementById('tipBtn');
  const tipsContainer = document.getElementById('tipsContainer');
  const progressBar = document.getElementById('progressBar');
  const icebergChart = document.getElementById('icebergChart');
  const topicType = document.getElementById('topicType');
  const levelCount = document.getElementById('levelCount');
  const noImagesToggle = document.getElementById('noImagesToggle');
  
  // Create hidden element to store research
  const researchTextEl = document.createElement('div');
  researchTextEl.id = 'researchText';
  researchTextEl.style.display = 'none';
  document.body.appendChild(researchTextEl);

  let icebergData = [];
  let researchContent = '';

  generateBtn.addEventListener('click', () => generateIceberg(categoryInput.value.trim()));
  downloadBtn.addEventListener('click', downloadAllResearch);
  tipBtn.addEventListener('click', handleTip);
  topicType.addEventListener('change', updatePlaceholder);

  // Load and listen for tips
  loadTips();
  window.websim.addEventListener('comment:created', (data) => {
    if (data.comment.card_data && data.comment.card_data.type === 'tip_comment') {
      loadTips();
    }
  });

  // Load JSZip once
  let JSZip;
  import('https://cdn.jsdelivr.net/npm/jszip@3.10.1/+esm')
    .then(module => {
      JSZip = module.default;
      console.log("JSZip loaded successfully");
    })
    .catch(error => console.error("Error loading JSZip:", error));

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
    } else {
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
          1: 'Consumer Grade',
          2: 'Professional',
          3: 'Cutting Edge',
          4: 'Experimental',
          5: 'Prototype',
          6: 'Classified',
          7: 'Future Tech'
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
          1: 'Common Species',
          2: 'Rare Finds',
          3: 'Endangered',
          4: 'Near Mythical',
          5: 'Recently Discovered',
          6: 'Unconfirmed',
          7: 'Legendary'
        };
      } else {
        titles = {
          1: 'Surface Level',
          2: 'Intermediate',
          3: 'Advanced',
          4: 'Expert',
          5: 'Specialist',
          6: 'Master',
          7: 'Ultimate'
        };
      }
      return titles[depth] || `Level ${depth}`;
    }
  }

  async function generateIceberg(topic) {
    if (!topic) return;

    const type = topicType.value;
    const levels = parseInt(levelCount.value);

    if (levels < 3) {
      alert('Please select at least 3 levels');
      return;
    }

    toggleButtonState(generateBtn, true, 'Generating...');
    resetProgress();
    icebergChart.innerHTML = '';

    try {
      localStorage.setItem('lastTopic', topic);
      setProgress(20); // AI generation started
      
      // Use the new AI service
      const data = await generateIcebergData(topic, type, levels);
      icebergData = data.levels;
      
      // Check if we got fewer levels than requested and show notification
      if (data.adjustedLevels && data.adjustedLevels < levels) {
        showNotification(`Generated ${data.adjustedLevels} levels instead of ${levels} due to complexity limits.`);
      }
      
      // Store research content both in element and variable
      researchContent = generateResearchText(icebergData, topic);
      researchTextEl.textContent = researchContent;
      console.log("Research text generated:", researchContent.substring(0, 100) + "...");
      
      setProgress(50); // AI generation completed
      
      if (!noImagesToggle.checked) {
        await fetchAllImages(icebergData);
      } else {
        setProgress(100);
      }
      
      displayIceberg(icebergData, type);
      
    } catch (error) {
      console.error('Error generating iceberg:', error);
      alert('Error generating iceberg: ' + error.message);
    } finally {
      toggleButtonState(generateBtn, false, 'Generate');
      setProgress(100);
    }
  }
  
  function showNotification(message) {
    const notification = document.createElement('div');
    notification.className = 'notification';
    notification.textContent = message;
    document.body.appendChild(notification);
    
    setTimeout(() => {
      notification.classList.add('fade-out');
      setTimeout(() => notification.remove(), 500);
    }, 5000);
  }

  function generateResearchText(levels, topic) {
    let content = `COMPLETE RESEARCH: ${topic.toUpperCase()}\n\n`;
    
    levels.forEach(level => {
      content += `\n=== Level ${level.depth} - ${getLevelTitle(level.depth, topicType.value)} ===\n\n`;
      level.facts.forEach(fact => {
        content += `--- ${fact.name} ---\n`;
        content += `Description: ${fact.description}\n`;
        content += `Significance: ${fact.significance}\n`;
        if (fact.controversy) content += `Controversy: ${fact.controversy}\n`;
        content += '\n';
      });
    });
    
    return content;
  }

  async function fetchAllImages(levels) {
    let totalFacts = 0;
    let completedFacts = 0;
    
    // Count total facts
    levels.forEach(level => totalFacts += level.facts.length);
    
    const progressIncrement = 50 / totalFacts; // 50% of the progress bar for images (50-100%)
    
    // Process each level and fact
    for (const level of levels) {
      for (const fact of level.facts) {
        await generateImageForFact(fact);
        completedFacts++;
        setProgress(50 + (completedFacts * progressIncrement));
      }
    }
  }

  async function generateImageForFact(fact) {
    try {
      // Use the AI image generation service - falls back to pollinations in the ai-service.js
      fact.imageURL = await generateImage(fact.imagePrompt);
    } catch (error) {
      console.error(`Error generating image for "${fact.name}":`, error);
      // Fallback directly to pollinations
      const seed = Math.floor(Math.random() * 1000000);
      const encodedPrompt = encodeURIComponent(fact.imagePrompt);
      fact.imageURL = `${AI_CONFIG.imageApiUrl}${encodedPrompt}?nologo=true&seed=${seed}&width=1280&height=1280`;
    }
  }

  function displayIceberg(levels, type) {
    icebergChart.innerHTML = '';
    levels.forEach((level) => {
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
    const imageHtml = fact.imageURL 
      ? `<img src="${fact.imageURL}" alt="${fact.imagePrompt}" width="300" height="300" class="float-left"/>` 
      : '';
      
    return `${imageHtml}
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
    
    if (!JSZip) {
      alert('JSZip library is not loaded yet. Please try again in a few seconds.');
      return;
    }
    
    toggleButtonState(downloadBtn, true, 'Downloading...');
    resetProgress();
    
    try {
      // Create new ZIP file
      const zip = new JSZip();
      const imgFolder = zip.folder('images');
      
      // First, add the text content to the ZIP file
      console.log("Adding research text to ZIP...");
      if (!researchContent) {
        // Regenerate if somehow missing
        researchContent = generateResearchText(icebergData, category);
      }
      
      zip.file(`${sanitizeFilename(category)}_research.txt`, researchContent);
      console.log("Text file added to ZIP");
      
      // Count total facts for progress calculation
      let totalFacts = 0;
      icebergData.forEach(level => totalFacts += level.facts.length);
      let processedFacts = 0;
      
      // Process each image if enabled
      if (!noImagesToggle.checked) {
        console.log("Starting to process images...");
        for (const level of icebergData) {
          for (const fact of level.facts) {
            try {
              if (fact.imageURL) {
                console.log(`Processing image for: ${fact.name}`);
                await addImageToZip(imgFolder, fact);
              }
              processedFacts++;
              setProgress((processedFacts / totalFacts) * 100);
            } catch (imageError) {
              console.error(`Failed to add image for "${fact.name}":`, imageError);
              // Add text file with image URL as fallback
              const encodedPrompt = encodeURIComponent(fact.imagePrompt);
              const pollinationsUrl = `${AI_CONFIG.imageApiUrl}${encodedPrompt}?nologo=true&width=1280&height=1280`;
              imgFolder.file(`${sanitizeFilename(fact.name)}_image_url.txt`, pollinationsUrl);
            }
          }
        }
      }
      
      console.log("Generating ZIP blob...");
      const zipBlob = await zip.generateAsync({type: 'blob'});
      console.log("ZIP blob generated, size:", zipBlob.size);
      
      // Trigger the download
      triggerDownload(zipBlob, `${sanitizeFilename(category)}_research.zip`);
      console.log("Download triggered");
      
    } catch (error) {
      console.error('Error in downloadAllResearch:', error);
      alert('Failed to download: ' + error.message);
    } finally {
      toggleButtonState(downloadBtn, false, 'Download All');
      setProgress(100);
    }
  }

  async function addImageToZip(imgFolder, fact) {
    return new Promise(async (resolve, reject) => {
      try {
        // Add unique timestamp to URL to prevent caching issues
        const imageUrl = fact.imageURL + (fact.imageURL.includes('?') ? '&' : '?') + 'cachebust=' + Date.now();
        console.log(`Fetching image from: ${imageUrl}`);
        
        const response = await fetch(imageUrl, {
          mode: 'cors',
          cache: 'no-cache'
        });
        
        if (!response.ok) {
          throw new Error(`Failed to fetch image: ${response.status} ${response.statusText}`);
        }
        
        const blob = await response.blob();
        console.log(`Image downloaded, size: ${blob.size} bytes`);
        
        imgFolder.file(`${sanitizeFilename(fact.name)}.jpg`, blob);
        console.log(`Image added to ZIP: ${fact.name}`);
        resolve();
      } catch (error) {
        console.error(`Error in addImageToZip for "${fact.name}":`, error);
        
        try {
          // Fallback: Try to render the image on a canvas and get the data
          console.log("Trying canvas fallback method...");
          const img = new Image();
          img.crossOrigin = 'anonymous';
          
          const imageLoaded = new Promise((resolveImg, rejectImg) => {
            img.onload = resolveImg;
            img.onerror = rejectImg;
            // Add timestamp to prevent caching
            img.src = fact.imageURL + (fact.imageURL.includes('?') ? '&' : '?') + 'nocache=' + Date.now();
          });
          
          await imageLoaded;
          
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth || 1280;
          canvas.height = img.naturalHeight || 1280;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0);
          
          canvas.toBlob(blob => {
            imgFolder.file(`${sanitizeFilename(fact.name)}.jpg`, blob);
            console.log(`Image added to ZIP via canvas: ${fact.name}`);
            resolve();
          }, 'image/jpeg', 0.95);
        } catch (canvasError) {
          console.error("Canvas fallback also failed:", canvasError);
          // Fallback to pollinations
          const seed = Math.floor(Math.random() * 1000000);
          const encodedPrompt = encodeURIComponent(fact.imagePrompt);
          const pollinationsUrl = `${AI_CONFIG.imageApiUrl}${encodedPrompt}?nologo=true&seed=${seed}&width=1280&height=1280`;
          imgFolder.file(`${sanitizeFilename(fact.name)}_image_url.txt`, pollinationsUrl);
          resolve();
        }
      }
    });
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

  async function handleTip() {
    try {
      await window.websim.postComment({
        content: "Supporting the Iceberg Maker! 🧊✨",
        credits: 50
      });
    } catch (err) {
      console.error("Tip failed:", err);
    }
  }

  async function loadTips() {
    try {
      const project = await window.websim.getCurrentProject();
      if (!project) return;
      
      const response = await fetch(`/api/v1/projects/${project.id}/comments?only_tips=true&first=5`);
      const data = await response.json();
      
      if (data.comments && data.comments.data) {
        renderTips(data.comments.data);
      }
    } catch (err) {
      console.error("Error loading tips:", err);
    }
  }

  function renderTips(tips) {
    tipsContainer.innerHTML = '';
    tips.forEach(item => {
      const comment = item.comment;
      const tipCard = document.createElement('div');
      tipCard.className = 'tip-card';
      
      const avatar = comment.author.avatar_url || `https://images.websim.com/avatar/${comment.author.username}`;
      const credits = comment.card_data.credits_spent;
      
      tipCard.innerHTML = `
        <img src="${avatar}" alt="${comment.author.username}">
        <span><strong>${comment.author.username}</strong></span>
        <span class="tip-amount">+${credits} 🪙</span>
      `;
      tipsContainer.appendChild(tipCard);
    });
  }

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link); // Append to body for Firefox compatibility
    link.click();
    setTimeout(() => {
      document.body.removeChild(link); // Clean up
      URL.revokeObjectURL(url);
    }, 100);
  }
});