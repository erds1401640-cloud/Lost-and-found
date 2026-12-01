# KANDAEN — "I Found It!"
### Smart School Lost & Found Management System

A working model built directly from the Figma prototype specifications and design system.

---

## 🌟 Key Features

1. **Dual Viewport Experience**:
   - **Desktop Dashboard**: High-tech `#060F26` dark navy console with persistent navigation, live stats, table views, and quick actions.
   - **Mobile Frame**: Authentic 390×844 smartphone shell with dynamic island, live status bar clock, and bottom navigation.
   - **Quick Mode Switcher**: Easily toggle between Desktop and Mobile in the top bar.

2. **Working AI Camera Scanner**:
   - Live camera viewfinder using `navigator.mediaDevices.getUserMedia` with scanning laser beam.
   - Snapshot capture and image file upload (`PNG`, `JPEG`).
   - Quick one-click sample presets (Bottle, Backpack, Earphones, Pencil Case, Calculator) for instant testing.
   - Automated computer vision heuristics that analyze dominant color, estimate category, calculate confidence (92% - 97%), generate next sequential Item ID (`KD-2026-XXXX`), and assign the next available storage rack & slot.

3. **Storage & Rack Management (60 Slots)**:
   - Visual interactive grid for **Rack A** (Bags & Stationery), **Rack B** (Drinkware & Apparel), and **Rack C** (Electronics & Valuables).
   - Real-time slot status: `OCCUPIED`, `CLAIMED`, `EMPTY`.
   - Dynamic SVG QR code generator for item and storage slot tags.
   - One-click **Print Rack Tag** feature formatted for thermal/sticker label printing.

4. **Multi-Modal Search ("Find My Item")**:
   - **Real-time Keyword Search**: Instant filtering across names, categories, colors, locations, and descriptions.
   - **Web Speech Voice Search**: Speak queries naturally (e.g., *"I lost my blue water bottle"*) using the Web Speech Recognition API with animated audio waveform.
   - Dynamic confidence match scoring.

5. **Visual Possible Match Inspection**:
   - High-resolution found item photograph preview.
   - AI Match breakdown progress bars (Color Profile, Geometry & Contours, Category Taxonomy, Location Correlation).
   - "This Looks Like My Item" button directly feeds into the Claim flow.

6. **Student Claim & Staff Handover Workflow**:
   - Student claim submission form with verification checklist and proof description.
   - Staff handover gateway for physical ownership verification.
   - Generates an official **School Lost & Found Handover Certificate & Return Receipt** complete with QR verification token and printable layout.

7. **Zero-Configuration Persistence**:
   - Powered by `localStorage` — items you scan and register immediately appear in the Storage Grid, Search, and Dashboard.
   - "Reset Demo" button in the top bar restores original sample data at any time.

---

## 🚀 How to Run

### Method 1: One-Click Run (Windows)
Double-click `run.bat`. It will start the local server and automatically open your default browser.

### Method 2: Python Command Line
```powershell
cd "C:\Users\Kanishka A\.gemini\antigravity\scratch\kandaen-lost-and-found"
python serve.py
```
Then open `http://localhost:8080` in your web browser.

### Method 3: Direct Browser Open
Simply double-click `index.html` or open it directly in Google Chrome, Microsoft Edge, or Firefox.
