// Multi-Modal Search Engine (Text, Voice, and Image upload) and Voice Assistance for KANDAEN

class KandaenSearchAndVoice {
  constructor() {
    this.recognition = null;
    this.isListening = false;
    this.synth = window.speechSynthesis;
    this.isSpeaking = false;
    this.selectedLang = 'en-US'; // 'en-US' or 'ta-IN'
    this.initSpeech();
  }

  initSpeech() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      try {
        this.recognition = new SpeechRecognition();
        this.recognition.continuous = false;
        this.recognition.interimResults = true;
        this.recognition.lang = 'en-US';
      } catch (e) {
        console.warn('SpeechRecognition initialization error:', e);
        this.recognition = null;
      }
    }
  }

  startVoiceSearch(onInterim, onFinal, onError) {
    if (!this.recognition) {
      this.initSpeech();
    }

    if (!this.recognition) {
      if (onError) onError('Speech Recognition is unavailable in this browser environment. You can use the quick voice chips or type directly.');
      return false;
    }

    try {
      this.isListening = true;
      this.recognition.lang = this.selectedLang || 'en-US';

      this.recognition.onresult = (event) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            this.isListening = false;
            onFinal(event.results[i][0].transcript);
          } else {
            interim += event.results[i][0].transcript;
            if (onInterim) onInterim(interim);
          }
        }
      };

      this.recognition.onerror = (event) => {
        this.isListening = false;
        console.warn('Speech recognition error:', event.error);
        if (onError) onError(`Voice input notice: ${event.error}. Use quick voice chips below to test.`);
      };

      this.recognition.onend = () => {
        this.isListening = false;
      };

      this.recognition.start();
      return true;
    } catch (e) {
      this.isListening = false;
      if (onError) onError('Microphone access could not be activated. Use quick voice chips below.');
      return false;
    }
  }

  stopVoiceSearch() {
    if (this.recognition && this.isListening) {
      try {
        this.recognition.stop();
      } catch (e) {}
      this.isListening = false;
    }
  }

  // Voice Assistance (Text to Speech Output)
  speakMatchAnnouncement(item, lang = 'en-US', onStart, onEnd) {
    if (!this.synth) return;
    this.synth.cancel();

    const slotNum = (item.slot || '').replace(/[A-Z]/i, '');
    let text = '';

    if (lang === 'ta-IN') {
      text = `பொருந்தக்கூடிய பொருள் ஒன்று கண்டறியப்பட்டுள்ளது. தயவுசெய்து புகைப்படத்தை சரிபார்க்கவும். இப்பொருள் ${item.place || 'வளாகத்தில்'} கண்டெடுக்கப்பட்டு, ரேக் ${item.rack}, ஸ்லாட் ${slotNum}-ல் வைக்கப்பட்டுள்ளது.`;
    } else {
      text = `A possible match has been found. Please check the photograph. The item was found at the ${item.place || 'campus'} and is stored in Rack ${item.rack}, Slot ${slotNum}.`;
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = 0.95;
    utterance.pitch = 1.0;

    utterance.onstart = () => {
      this.isSpeaking = true;
      if (onStart) onStart();
    };
    utterance.onend = () => {
      this.isSpeaking = false;
      if (onEnd) onEnd();
    };
    utterance.onerror = () => {
      this.isSpeaking = false;
      if (onEnd) onEnd();
    };

    this.synth.speak(utterance);
    return text;
  }

  speakSearchResult(count, topItem, lang = 'en-US', onStart, onEnd) {
    if (!this.synth) return;
    this.synth.cancel();

    let text = '';
    if (count === 0) {
      text = lang === 'ta-IN' 
        ? 'பொருந்தக்கூடிய பொருட்கள் எதுவும் கிடைக்கவில்லை. மற்றொரு முறையை முயற்சிக்கவும்.' 
        : 'No matching items found in the campus lost and found repository.';
    } else {
      const slotNum = (topItem.slot || '').replace(/[A-Z]/i, '');
      if (lang === 'ta-IN') {
        text = `${count} பொருட்கள் கண்டறியப்பட்டுள்ளன. முதன்மையானது ${topItem.name}, ரேக் ${topItem.rack}, ஸ்லாட் ${slotNum}-ல் வைக்கப்பட்டுள்ளது.`;
      } else {
        text = `Found ${count} matching item${count > 1 ? 's' : ''}. Primary match: ${topItem.name} at ${topItem.place || 'campus'}, stored in Rack ${topItem.rack}, Slot ${slotNum}.`;
      }
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = 0.96;
    utterance.pitch = 1.0;

    utterance.onstart = () => {
      this.isSpeaking = true;
      if (onStart) onStart();
    };
    utterance.onend = () => {
      this.isSpeaking = false;
      if (onEnd) onEnd();
    };
    utterance.onerror = () => {
      this.isSpeaking = false;
      if (onEnd) onEnd();
    };

    this.synth.speak(utterance);
    return text;
  }

  speakText(text, lang = 'en-US', onStart, onEnd) {
    if (!this.synth) return;
    this.synth.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = 0.98;
    utterance.pitch = 1.0;

    utterance.onstart = () => {
      this.isSpeaking = true;
      if (onStart) onStart();
    };
    utterance.onend = () => {
      this.isSpeaking = false;
      if (onEnd) onEnd();
    };
    utterance.onerror = () => {
      this.isSpeaking = false;
      if (onEnd) onEnd();
    };

    this.synth.speak(utterance);
  }

  stopSpeaking() {
    if (this.synth) {
      this.synth.cancel();
      this.isSpeaking = false;
    }
  }

  // Natural Language & Multi-Modal Search Engine
  searchItems({ query = '', category = 'all', color = 'all', size = 'all', photoSearch = null }) {
    const items = window.store.getAllItems();
    const rawQuery = (query || '').trim();
    // Strip punctuation for clean tokenization (so "court." matches "court")
    const cleanQuery = rawQuery.toLowerCase().replace(/[^\w\s]/g, ' ').replace(/\s+/g, ' ').trim();

    // Comprehensive school color vocabulary & multi-word shades
    const KNOWN_COLORS = [
      'navy blue', 'sky blue', 'dark blue', 'light blue', 'blue',
      'dark grey', 'light grey', 'grey', 'gray', 'silver',
      'dark green', 'light green', 'lime', 'green', 'teal', 'cyan',
      'maroon', 'crimson', 'dark red', 'red',
      'golden', 'gold', 'yellow',
      'orange', 'purple', 'violet', 'pink', 'brown', 'black', 'white'
    ];
    // Known campus places from school catalog (25 locations)
    const KNOWN_PLACES = [
      'basketball court', 'tennis court', 'court', 'library', 'science lab', 'physics lab', 
      'chemistry lab', 'biology lab', 'computer lab', 'lab', 'canteen', 'cafeteria', 
      'auditorium', 'main block', 'main office corridor', 'sports ground', 'ground', 'field',
      'bus area', 'bus', 'art room', 'sports store', 'corridor', 'school assembly area',
      'mathematics classroom', 'classroom 9-a', 'classroom 9-b', 'classroom 10-a', 'classroom 10-b',
      'classroom 11-a', 'classroom 11-b', 'classroom 11-c', 'classroom', 'room 402'
    ];
    // Known school brands
    const KNOWN_BRANDS = [
      'milton', 'cello', 'tupperware', 'signoraware', 'classmate', 'camlin', 'reynolds',
      'parker', 'flair', 'apsara', 'nataraj', 'faber-castell', 'maped', 'casio', 'citizen',
      'orpat', 'doms', 'navneet', 'paperkraft', 'ncert', 'nike', 'adidas', 'puma', 'sparx',
      'wildcraft', 'decathlon', 'nivia', 'cosco', 'spalding', 'mikasa', 'ss', 'sg', 'mrf',
      'wilson', 'head', 'yonex', 'li-ning', 'apacs', 'fastrack', 'titan', 'jbl', 'boat',
      'realme', 'sandisk', 'hp', 'kingston', 'portronics', 'apple', 'samsung', 'lenovo',
      'dell', 'logitech'
    ];
    // Stop words to remove from conversational queries ("I lost my blue water bottle near...")
    const STOP_WORDS = new Set(['i', 'my', 'near', 'the', 'in', 'at', 'left', 'did', 'anyone', 'a', 'an', 'please', 'help', 'me', 'have', 'is', 'it', 'was', 'on', 'of', 'to', 'some', 'where']);

    // Extract query tokens
    const queryTokens = cleanQuery ? cleanQuery.split(' ').filter(t => t.length > 0) : [];
    const significantTokens = queryTokens.filter(t => !STOP_WORDS.has(t));

    // Extract entities from natural language
    const queryColors = KNOWN_COLORS.filter(c => cleanQuery.includes(c));
    const queryPlaces = KNOWN_PLACES.filter(p => cleanQuery.includes(p));
    const queryBrands = KNOWN_BRANDS.filter(b => cleanQuery.includes(b));
    const isLostIntent = cleanQuery.includes('lost') || cleanQuery.includes('missing') || cleanQuery.includes('left');
    const isFoundIntent = cleanQuery.includes('found') || cleanQuery.includes('picked');

    return items
      .map(item => {
        let score = 0;
        const matchReasons = [];
        const name = (item.name || '').toLowerCase();
        const cat = (item.category || '').toLowerCase();
        const col = (item.colour || '').toLowerCase();
        const brand = (item.brand || '').toLowerCase();
        const model = (item.model || '').toLowerCase();
        const feat = (item.features || (item.characteristics || []).join(' ')).toLowerCase();
        const sz = (item.size || '').toLowerCase();
        const desc = (item.description || '').toLowerCase();
        const place = (item.place || '').toLowerCase();
        const id = (item.id || '').toLowerCase();

        // 1. TEXT / NATURAL LANGUAGE / VOICE QUERY MATCHING
        if (cleanQuery) {
          // Exact ID Match (e.g. LF-0142, LF-1005, 0142)
          if (cleanQuery.includes(id) || id.includes(cleanQuery)) {
            score += 85;
            matchReasons.push(`Item ID: ${item.id}`);
          }

          // Exact full name match or phrase match
          if (cleanQuery.includes(name) || name.includes(cleanQuery)) {
            score += 55;
            matchReasons.push(`Item Name: "${item.name}"`);
          }

          // ── KANDAEN MATCHING GUIDANCE WEIGHTS ──
          // A. Model match (Very High: +35 pts)
          if (model && model !== 'unknown' && (cleanQuery.includes(model) || model.includes(cleanQuery))) {
            score += 35;
            matchReasons.push(`Model: "${item.model}"`);
          }

          // B. Distinguishing Features match (Very High: +35 pts) (stickers, damage, initials, lanyards, notes)
          if (feat) {
            const featureKeywords = ['sticker', 'scratch', 'lanyard', 'tear', 'initials', 'notes', 'clip', 'zipper', 'broken', 'compartment', 'dent', 'grip', 'mark'];
            for (const fk of featureKeywords) {
              if (cleanQuery.includes(fk) && feat.includes(fk)) {
                score += 35;
                matchReasons.push(`Distinguishing Feature: "${fk}"`);
                break;
              }
            }
          }

          // C. Brand match (High: +30 pts)
          if (brand && brand !== 'unknown' && (cleanQuery.includes(brand) || queryBrands.includes(brand))) {
            score += 30;
            matchReasons.push(`Brand: "${item.brand}"`);
          }

          // Significant word-by-word token matching
          let matchedTokens = 0;
          significantTokens.forEach(term => {
            if (term.length < 2) return;
            let termMatched = false;

            // Name match (Very High: +40 pts)
            if (name.includes(term)) {
              score += 40;
              termMatched = true;
              if (!matchReasons.some(r => r.includes(term))) {
                matchReasons.push(`Name term: "${term}"`);
              }
            }

            // Model token match
            if (model && model.includes(term) && !matchReasons.some(r => r.includes(item.model))) {
              score += 30;
              termMatched = true;
              matchReasons.push(`Model term: "${term}"`);
            }

            // Colour match (High: +30 pts) (direct + school synonym mapping)
            const isDirectColor = col.includes(term) || (term.length > 3 && term.includes(col));
            const isSynonymColor = 
              (term === 'navy' && col.includes('blue')) ||
              (term === 'sky' && col.includes('blue')) ||
              (term === 'maroon' && (col.includes('red') || col.includes('maroon'))) ||
              (term === 'crimson' && (col.includes('red') || col.includes('maroon'))) ||
              ((term === 'grey' || term === 'gray') && col.includes('silver')) ||
              (term === 'gold' && (col.includes('yellow') || col.includes('gold'))) ||
              (term === 'golden' && (col.includes('yellow') || col.includes('gold')));

            if (isDirectColor || isSynonymColor) {
              score += 30;
              termMatched = true;
              if (!matchReasons.some(r => r.includes(item.colour))) {
                matchReasons.push(`Colour: "${item.colour}"`);
              }
            }

            // Location match (Medium: +20 pts)
            if (place.includes(term)) {
              score += 20;
              termMatched = true;
              if (!matchReasons.some(r => r.includes(item.place))) {
                matchReasons.push(`Location: "${item.place}"`);
              }
            }

            // Category match (Very High: +30 pts)
            if (cat.includes(term)) {
              score += 30;
              termMatched = true;
            }

            // Distinguishing features / description match
            if (feat.includes(term) || desc.includes(term)) {
              score += 20;
              termMatched = true;
            }

            if (termMatched) matchedTokens++;
          });

          // Natural language status synergy: Match Lost search intent against Found stored items
          if (isLostIntent && (item.status === 'stored' || item.status === 'found')) {
            score += 15;
            matchReasons.push('Status: Stored Found Item');
          } else if (isFoundIntent && item.status === 'lost') {
            score += 15;
            matchReasons.push('Status: Registered Lost Report');
          }

          // Natural language entity synergy bonuses
          // If query mentions item color AND matches this item's color
          if (queryColors.some(c => col.includes(c))) {
            score += 20;
          }
          // If query mentions place AND matches this item's place
          if (queryPlaces.some(p => place.includes(p))) {
            score += 25;
          }

          // Multi-attribute synergy: If item name AND color AND place match (e.g. "blue water bottle near basketball court")
          const hasNameMatch = matchReasons.some(r => r.toLowerCase().includes('name'));
          const hasColorMatch = matchReasons.some(r => r.toLowerCase().includes('colour') || r.toLowerCase().includes('color'));
          const hasPlaceMatch = matchReasons.some(r => r.toLowerCase().includes('location') || r.toLowerCase().includes('place'));

          if (hasNameMatch && hasColorMatch) {
            score += 15; // Bonus for Name + Color combo
          }
          if (hasNameMatch && hasPlaceMatch) {
            score += 15; // Bonus for Name + Place combo
          }
          if (hasNameMatch && hasColorMatch && hasPlaceMatch) {
            score += 25; // Perfect 3-entity match bonus!
          }

          // FILTER OUT IRRELEVANT ITEMS:
          // If user searched for something specific and this item scored 0 (or below threshold), EXCLUDE IT!
          if (score < 25) {
            return null;
          }
        }

        // 2. IMAGE SIMILARITY SEARCH (When user uploads photo or takes camera snapshot)
        if (photoSearch) {
          let photoScore = 0;
          const photoName = (photoSearch.displayName || photoSearch.name || '').toLowerCase();
          const photoCat = (photoSearch.category || '').toLowerCase();
          const photoCol = (photoSearch.colour || '').toLowerCase();
          const photoOcr = (photoSearch.ocrText || photoSearch.ocrMatchedKeyword || '').toLowerCase();
          const photoCandidates = (photoSearch.candidates || []).map(c => c.toLowerCase());

          // Direct Item Name Match from Computer Vision
          if (photoName) {
            if (name.includes(photoName) || photoName.includes(name)) {
              photoScore += 55;
              matchReasons.push(`Visual AI Object: "${photoSearch.displayName || photoSearch.name}"`);
            } else if (photoCandidates.some(c => name.includes(c) || c.includes(name))) {
              photoScore += 40;
              matchReasons.push(`Visual AI Candidate: "${item.name}"`);
            }
          }

          // Colour Match from Dominant Color Detection
          if (photoCol && col.includes(photoCol)) {
            photoScore += 25;
            matchReasons.push(`Visual Color: "${photoSearch.colour}"`);
          }

          // Category Match from Optical Taxonomy
          if (photoCat && (cat === photoCat || cat.includes(photoCat) || photoCat.includes(cat))) {
            photoScore += 20;
            matchReasons.push(`Category: "${photoSearch.category}"`);
          }

          // OCR Text Match on Image Surface
          if (photoOcr && (name.includes(photoOcr) || desc.includes(photoOcr) || photoOcr.includes(name))) {
            photoScore += 35;
            matchReasons.push(`OCR Surface Text: "${photoOcr}"`);
          }

          // If query was empty and image was searched, use photoScore
          if (!cleanQuery) {
            // Filter out items that have no visual similarity to the uploaded image
            if (photoScore < 30) {
              return null;
            }
            score = photoScore;
          } else {
            // Combined text + image search bonus
            score += photoScore;
          }
        }

        // 3. Category filter dropdown
        if (category !== 'all' && cat !== category.toLowerCase()) {
          return null;
        }

        // 4. Color filter dropdown
        if (color !== 'all' && !col.includes(color.toLowerCase())) {
          return null;
        }

        // 5. Size filter dropdown
        if (size !== 'all' && sz !== size.toLowerCase()) {
          return null;
        }

        // If no query and no photoSearch, return default confidence
        let confidence = 88;
        if (cleanQuery || photoSearch) {
          confidence = Math.min(99, Math.max(60, Math.round(score * 0.5 + 40)));
        } else {
          confidence = item.confidence || 90;
        }

        return {
          ...item,
          rawScore: score,
          matchScore: confidence,
          matchReasons: matchReasons.length > 0 ? matchReasons : [`Campus Item (${item.category})`]
        };
      })
      .filter(Boolean)
      .sort((a, b) => (b.rawScore - a.rawScore) || (b.matchScore - a.matchScore));

    // Dynamic normalization across top matches
    if (results.length > 0 && (cleanQuery || photoSearch)) {
      const maxRaw = Math.max(...results.map(r => r.rawScore || 0));
      if (maxRaw > 0) {
        results.forEach((item, idx) => {
          if (idx === 0) {
            item.matchScore = Math.min(99, Math.max(94, Math.round((item.rawScore / maxRaw) * 20 + 79)));
          } else {
            item.matchScore = Math.min(95, Math.max(55, Math.round((item.rawScore / maxRaw) * 40 + 52)));
          }
        });
      }
    }

    return results;
  }

  renderResults(containerEl, results, searchContext = {}) {
    if (!containerEl) return;

    if (results.length === 0) {
      containerEl.innerHTML = `
        <div style="text-align:center; padding: 48px 20px; background:rgba(11,31,74,0.4); border:1px dashed var(--border-subtle); border-radius:16px; margin-top:12px;">
          <div style="margin-bottom:12px; color: var(--blue-light);">
            <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          </div>
          <div style="font-size:18px; font-weight:800; color:#fff;">No Matching Items Found</div>
          <div style="font-size:13px; color:var(--text-muted); margin:8px auto 20px; max-width:440px; line-height:1.5;">
            No registered items matched your criteria. Try adjusting your query keywords, using natural language, or searching across all categories.
          </div>
          <div style="display:flex; gap:8px; justify-content:center; flex-wrap:wrap;">
            <button class="btn btn-secondary btn-sm" onclick="window.app.fillSearch('water bottle')">Try "water bottle"</button>
            <button class="btn btn-secondary btn-sm" onclick="window.app.fillSearch('backpack')">Try "backpack"</button>
            <button class="btn btn-secondary btn-sm" onclick="window.app.fillSearch('calculator')">Try "calculator"</button>
            <button class="btn btn-primary btn-sm" onclick="window.app.filterByCat('all', null)">Reset All Filters</button>
          </div>
        </div>
      `;
      return;
    }

    let html = `
      <div style="margin-bottom:14px; display:flex; justify-content:space-between; align-items:center;">
        <div style="font-size:14px; font-weight:700; color:#fff; display:flex; align-items:center; gap:8px;">
          <span>Found ${results.length} Matching Item${results.length > 1 ? 's' : ''}</span>
          ${searchContext.query ? `<span style="font-size:12px; color:var(--text-muted); font-weight:400;">for "${searchContext.query}"</span>` : ''}
        </div>
        <div style="font-size:12px; color:var(--blue-light); font-family:'DM Mono', monospace;">
          Ranked by Multi-Modal Match Score
        </div>
      </div>
      <div style="display:grid; grid-template-columns: repeat(auto-fill, minmax(310px, 1fr)); gap:20px;">
    `;

    results.forEach(item => {
      const matchScore = item.matchScore || item.confidence || 91;
      const isClaimed = item.status === 'claimed';
      const isReturned = item.status === 'returned';
      const slotNum = (item.slot || '').replace(/[A-Z]/i, '');

      html += `
        <div class="k-card" style="display:flex; flex-direction:column; justify-content:space-between; overflow:hidden; padding:16px; border:1px solid rgba(59,130,246,0.3); transition: transform 0.2s, box-shadow 0.2s;">
          <div>
            <!-- Item Photo Frame -->
            <div style="position:relative; border-radius:12px; overflow:hidden; margin-bottom:14px; height:190px; background:#000;">
              <img src="${item.photo}" alt="${item.name}" style="width:100%; height:100%; object-fit:cover;" />
              <div style="position:absolute; top:10px; right:10px; background:rgba(6,15,38,0.88); backdrop-filter:blur(8px); border:1px solid rgba(56,189,248,0.5); border-radius:8px; padding:4px 10px; font-size:12px; font-weight:800; color:#38BDF8; display:flex; align-items:center; gap:5px; box-shadow:0 4px 12px rgba(0,0,0,0.5);">
                <span>${matchScore}%</span> MATCH
              </div>
              <div style="position:absolute; bottom:10px; left:10px; background:rgba(11,31,74,0.92); backdrop-filter:blur(8px); border-radius:6px; padding:4px 10px; font-family:'DM Mono', monospace; font-size:11px; color:#fff; border:1px solid rgba(255,255,255,0.1);">
                Rack ${item.rack} &bull; Slot ${slotNum}
              </div>
            </div>

            <!-- Item Name & Status Badge -->
            <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:4px;">
              <div style="font-size:17px; font-weight:800; color:#fff;">${item.name}</div>
              <span class="badge ${isReturned ? 'badge-returned' : (isClaimed ? 'badge-claimed' : 'badge-stored')}">
                ${(item.status || 'stored').toUpperCase()}
              </span>
            </div>

            <!-- Item ID & Category -->
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
              <div style="font-family:'DM Mono', monospace; font-size:12px; color:var(--blue-light);">${item.id}</div>
              <div style="font-size:12px; color:#94A3B8;">${item.category}</div>
            </div>

            <!-- Match Reasons Tags -->
            ${item.matchReasons && item.matchReasons.length > 0 ? `
              <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:12px;">
                ${item.matchReasons.map(r => `
                  <span style="background:rgba(56,189,248,0.12); border:1px solid rgba(56,189,248,0.3); border-radius:6px; padding:2px 8px; font-size:11px; font-weight:600; color:#38BDF8;">
                    ${r}
                  </span>
                `).join('')}
              </div>
            ` : ''}

            <div style="font-size:12px; color:var(--text-muted); margin-bottom:14px; line-height:1.45;">
              ${item.description || 'Registered campus lost & found asset.'}
            </div>

            <!-- Metadata Badges -->
            <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:14px; font-size:11px;">
              <span style="background:rgba(255,255,255,0.06); padding:3px 8px; border-radius:6px; color:#CBD5E1;">Location: ${item.place}</span>
              <span style="background:rgba(255,255,255,0.06); padding:3px 8px; border-radius:6px; color:#CBD5E1;">Color: ${item.colour}</span>
              <span style="background:rgba(255,255,255,0.06); padding:3px 8px; border-radius:6px; color:#CBD5E1;">Size: ${item.size || 'Medium'}</span>
            </div>
          </div>

          <!-- Action Buttons -->
          <div style="display:flex; gap:8px; margin-top:10px; border-top:1px solid var(--border-subtle); padding-top:12px;">
            <button class="btn btn-secondary btn-sm" style="flex:1;" onclick="window.app.navigate('match', { itemId: '${item.id}' })">
              Compare Match
            </button>
            <button class="btn btn-primary btn-sm" style="flex:1;" onclick="window.app.navigate('claim', { itemId: '${item.id}' })">
              Initiate Claim
            </button>
          </div>
        </div>
      `;
    });

    html += `</div>`;
    containerEl.innerHTML = html;
  }
}

window.searchService = new KandaenSearchAndVoice();
window.searchEngine = window.searchService;
