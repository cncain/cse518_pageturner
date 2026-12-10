# cse518_pageturner
Author: Charlotte Cain, CSE 518, Fall 2026

Summary:
PageTurner is a Chrome extension for hands-free recipe navigation. Utilizing your devices webcam, you can scroll, jump between sections, and pin positions on the page through simple hand gestures. This product is perfect for busy or messy recipes.

Requirements
- Google Chrome
- A working webcam
- Node.js and npm (or include the node_modules folder in your downloads)

Installation
1.  Download files to local computer or clone repository
2.  If node_modules/ is missing, open a terminal within the project folder and run: npm install
3.  Open Chrom and go to chrome://extensions
4.  Turn on Developer mode (top-right corner)
5.  Click Load unpacked and select the folder containing the files (ensure to have the manifest.json)
6.  Move to usage section!
Note: If at any point you make changes to the code, click the reload icon for the extension at chrome://extensions, then refresh all open tabs

Usage:
1. Open a recipe page
2. Click the PageTurner icon or press Ctrl+Shift+1 (Cmd+Shift+1 on Mac)
3. Switch the toggle on, (if first use: choose Allow and accept Chrome's camera prompt)
4. Optionally toggle on the gesture key
5. A small camera panel will appear in the bottom-left of your screen. Hold gestures according to the gesture key and begin scrolling
6. Switch the toggle off when you are done

Gestures: <br>
Gesture: Action  <br>
Closed fist: Scroll down  <br>
Open palm: Scroll up  <br>
Thumbs down: Jump to the next section  <br>
Thumbs up: Jump to the previous section  <br>
Pointing up: Pin the current position (the pin will be initialized to the recipe's Ingredients section)  <br>
Victory: Jump to the pinned  <br>
Love: Return to where you were before jumping  <br>

How it Works:
1. Camera panel captures webcam video
2. MediaPipe's Gesture Recognizer processes frames every 100 ms
3. Once a gesture is recognized 5 times in a row (~0.5 sec) it triggers a response
4. After a response is triggered, the panel sends the gesture to the page's content script, which then scrolls the page

Project Structure:  <br>
cse518_pageturner/ <br>
├── manifest.json          Extension configuration (Manifest V3) <br>
├── package-lock.json <br>
├── package.json <br>
├── style.css              Style page <br>
├── html/ <br>
│   ├── landing.html       Popup landing page <br>
│   └── panel.html         Camera panel shown on the web page <br>
├── images/                Icon and gesture guide image <br>
├── models/ <br>
│   └── gesture_recognizer.task   MediaPipe gesture model <br>
├── scripts/ <br>
│   ├── background.js      Service worker: tracks which tabs are enabled <br>
│   ├── content.js         Runs on the page: scrolling, sections, ingredients pin <br>
│   ├── popup.js           Popup toggle, permissions, gesture guide <br>
│   └── panel.js           Webcam capture and gesture recognition <br>
└── node_modules/@mediapipe/tasks-vision/   MediaPipe library and WASM files <br>

Limitations:
- Only works on a Chrome browser
- Section detection may not work on all available websites
- Gesture recognition depends on lighting, camera angle, and distance from camera

Privacy Statement: <br>
All gesture recognition runs locally to your browser. The video is never recorded or stored.

Built with:
- MediaPipe Task Vision (Gesture Recognizer)
- Chrome Extensions API (Manifest V3)
