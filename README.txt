==============================================
  SMART LECTURE PAUSE - Chrome Extension
==============================================

HOW TO INSTALL:
---------------
1. Open Google Chrome
2. Go to:  chrome://extensions/
3. Turn ON "Developer mode" (toggle, top-right corner)
4. Click "Load unpacked"
5. Select this folder: smart-pause-extension
6. The extension icon appears in your toolbar!

HOW TO USE:
-----------
1. Go to any YouTube lecture video
2. Click the Smart Pause icon in your toolbar
3. Toggle the switch ON
4. Allow camera access when Chrome asks
5. Now just study normally:
   - Look at screen  -> video plays automatically
   - Look away (notes) -> video pauses after delay
   - Look back -> video resumes automatically!

TIPS:
-----
- Use the "Pause delay" slider in the overlay panel
  to set how long before it pauses (1-5 seconds)
- The green box in the camera preview shows your face
- Check your Focus % to track study sessions

FILES:
------
manifest.json      - Extension config
content.js         - Face detection + YouTube control
face-api-loader.js - Loads AI library from CDN
popup.html/js      - Toolbar popup UI
icons/             - Extension icons

NOTE: Internet connection required for first use
(loads the AI face detection model ~1MB from CDN)
==============================================
