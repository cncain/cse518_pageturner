import { GestureRecognizer, FilesetResolver } from "../node_modules/@mediapipe/tasks-vision/vision_bundle.mjs";

const REPEATABLE = new Set(['Thumb_Up', 'Thumb_Down', 'Closed_Fist', 'Open_Palm']);
const video = document.getElementById('video');
const label = document.getElementById('label');
const cameraButton = document.getElementById('cameraButton');

let gestureRecognizer = null;
let timeoutId = null;
let lastVideoTime = -1;
let lastGesture = null, count = 0;

async function startCamera() {
    cameraButton.hidden = true;
    label.textContent = 'Starting Camera...';

    try {
        if (gestureRecognizer) return;
        
        const vision = await FilesetResolver.forVisionTasks("../node_modules/@mediapipe/tasks-vision/wasm");
        
        gestureRecognizer = await createRecognizer(vision);

        // Chrome's camera prompt appears here the first time
        video.srcObject = await navigator.mediaDevices.getUserMedia({ video: true });        await video.play();
        label.textContent = "Camera on";
        await chrome.storage.local.set({ gavePermission: true });
        loop();
    } catch (error) {
        console.error('Camera error:', error);
        stopCamera();
        cameraButton.hidden = false;

        if (error.name === 'NotAllowedError') {
            label.textContent = 'Camera blocked';
            await chrome.storage.local.set({ gavePermission: false });
        } else if (error.name === 'NotFoundError') {
            label.textContent = 'No camera found';
        } else {
            label.textContent = 'Error: ' + error.message;
        }
    }
}

function stopCamera() {
    clearTimeout(timeoutId);
    timeoutId = null;
    video.srcObject?.getTracks().forEach(t => t.stop());
    video.srcObject = null;
    const recognizer = gestureRecognizer;
    gestureRecognizer = null;
    recognizer?.close();
}

function loop() {
    if (!gestureRecognizer) return;
    if (video.readyState >= 2 && video.currentTime !== lastVideoTime) {
        lastVideoTime = video.currentTime;
        const result = gestureRecognizer.recognizeForVideo(video, performance.now());
        const gesture = result.gestures[0]?.[0]?.categoryName ?? 'None';
        label.textContent = gesture;
        handle(gesture);
    }
    timeoutId = setTimeout(loop, 100);
}

// Must recognize gesture 5 times (holding for ~0.5 a second) so that accidental gestures aren't recognized
function handle(gesture) {
    count = gesture === lastGesture ? count + 1 : 1;
    lastGesture = gesture;
    if (count === 5 && gesture !== 'None') {
        window.parent.postMessage({ type: 'gc-gesture', name: gesture }, '*');
        if (REPEATABLE.has(gesture)) count = 0;
    }
}

async function createRecognizer(vision) {
    return GestureRecognizer.createFromOptions(vision, {
        baseOptions: { modelAssetPath: "../models/gesture_recognizer.task", delegate: "CPU" },
        numHands: 1,
        runningMode: "VIDEO"
    });
}

cameraButton.addEventListener('click', startCamera);
window.addEventListener('pagehide', stopCamera);

startCamera();