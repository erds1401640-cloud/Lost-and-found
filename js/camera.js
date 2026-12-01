// Camera and Optical Inspection Station for KANDAEN Lost & Found

class KandaenCamera {
  constructor() {
    this.stream = null;
    this.activeVideoEl = null;
    this.mode = 'webcam'; // Default to real webcam
    this.facingMode = 'environment'; // Back camera on mobile, or primary webcam on PC
    this.audioCtx = null;
    this.initAudio();
  }

  initAudio() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.audioCtx = new AudioCtx();
      }
    } catch (e) {
      console.warn('Web Audio API not supported on this browser', e);
    }
  }

  ensureAudio() {
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }
  }

  playShutterSound() {
    this.ensureAudio();
    if (!this.audioCtx) return;
    try {
      const ctx = this.audioCtx;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(140, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(30, ctx.currentTime + 0.08);
      gain.gain.setValueAtTime(0.4, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.08);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.09);

      // Noise burst for mechanical shutter
      const bufferSize = ctx.sampleRate * 0.05;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = 1000;
      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.25, ctx.currentTime);
      noiseGain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.05);
      noise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(ctx.destination);
      noise.start();
    } catch (e) {
      // Audio failed silently
    }
  }

  playScanTone() {
    this.ensureAudio();
    if (!this.audioCtx) return;
    try {
      const ctx = this.audioCtx;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(880, ctx.currentTime + 0.25);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.3);
    } catch (e) {}
  }

  playSuccessChime() {
    this.ensureAudio();
    if (!this.audioCtx) return;
    try {
      const ctx = this.audioCtx;
      const notes = [587.33, 880]; // D5 -> A5
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const startTime = ctx.currentTime + idx * 0.12;
        gain.gain.setValueAtTime(0.18, startTime);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.22);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(startTime);
        osc.stop(startTime + 0.24);
      });
    } catch (e) {}
  }

  async start(videoEl, onError) {
    this.activeVideoEl = videoEl;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      this.mode = 'upload';
      if (onError) onError('Camera hardware not supported by this browser. Upload photos directly.');
      return false;
    }

    // Stop existing stream if any
    this.stop();

    let newStream = null;
    // Attempt 1: Preferred facingMode with HD dimensions
    try {
      newStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: this.facingMode },
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: false
      });
    } catch (err1) {
      // Attempt 2: Relaxed facingMode
      try {
        newStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: this.facingMode },
          audio: false
        });
      } catch (err2) {
        // Attempt 3: Any available video camera without constraints
        try {
          newStream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false
          });
        } catch (err3) {
          console.warn('Unable to access camera device:', err3);
          this.mode = 'upload';
          if (onError) onError('Camera access blocked or not detected. You can upload any real photo to scan.');
          return false;
        }
      }
    }

    this.stream = newStream;
    this.activeVideoEl = videoEl;
    if (videoEl) {
      videoEl.srcObject = this.stream;
      try {
        await videoEl.play();
      } catch (playErr) {
        console.warn('videoEl play error:', playErr);
      }
    }
    this.mode = 'webcam';
    return true;
  }

  async toggleFacingMode(videoEl, onError) {
    this.facingMode = this.facingMode === 'environment' ? 'user' : 'environment';
    return await this.start(videoEl, onError);
  }

  stop() {
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
      this.stream = null;
    }
    if (this.activeVideoEl) {
      this.activeVideoEl.srcObject = null;
    }
  }

  // High-Resolution Natural Camera Frame Capture
  captureFrame(videoEl) {
    if (videoEl && (videoEl.videoWidth > 0 || videoEl.naturalWidth > 0)) {
      const origW = videoEl.videoWidth || videoEl.naturalWidth || 640;
      const origH = videoEl.videoHeight || videoEl.naturalHeight || 480;
      
      const maxDim = 800;
      let w = origW;
      let h = origH;
      if (w > maxDim || h > maxDim) {
        if (w > h) {
          h = Math.round((h * maxDim) / w);
          w = maxDim;
        } else {
          w = Math.round((w * maxDim) / h);
          h = maxDim;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(videoEl, 0, 0, w, h);
      return canvas.toDataURL('image/jpeg', 0.90);
    }

    // Fallback if preview image exists
    const previewImg = document.getElementById('camera-captured-preview') || document.getElementById('camera-preview-captured');
    if (previewImg && previewImg.src) {
      return previewImg.src;
    }

    return null;
  }

  // Alias to captureFrame for backwards compatibility
  async captureStudioFrame(videoEl) {
    return this.captureFrame(videoEl);
  }

  readFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = e => {
        const rawUrl = e.target.result;
        const img = new Image();
        img.onload = () => {
          const maxDim = 800;
          let w = img.naturalWidth || img.width || 400;
          let h = img.naturalHeight || img.height || 400;
          if (w > maxDim || h > maxDim) {
            if (w > h) {
              h = Math.round((h * maxDim) / w);
              w = maxDim;
            } else {
              w = Math.round((w * maxDim) / h);
              h = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', 0.90));
        };
        img.onerror = () => resolve(rawUrl);
        img.src = rawUrl;
      };
      reader.onerror = err => reject(err);
      reader.readAsDataURL(file);
    });
  }
}

window.camera = new KandaenCamera();
