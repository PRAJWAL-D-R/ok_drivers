# CameraStream Local Setup Guide (Windows)

This guide will help you run the **CameraStream** project on a Windows machine. The system consists of two parts: a **Web Viewer** (where you watch the stream) and a **Mobile App** (the camera that captures the stream).

Both applications are built using JavaScript (Node.js) and are fully compatible with Windows.

## 🛠 Prerequisites

Before starting, ensure you have the following installed on your Windows PC:
1. **[Node.js](https://nodejs.org/en/)** (LTS version recommended)
2. **[Git](https://git-scm.com/downloads)** (To clone the code if you haven't already)
3. An **Android smartphone** (Connected to the exact same Wi-Fi network as your PC)

---

## 📺 Step 1: Start the Web Viewer

This is the browser-based dashboard where you will view your live video feed.

1. Open a terminal (Command Prompt or PowerShell).
2. Navigate to the web folder:
   ```cmd
   cd path\to\okDriver\camera-web
   ```
3. Install the required Node dependencies:
   ```cmd
   npm install
   ```
4. Start the development server:
   ```cmd
   npm run dev
   ```
5. Open your web browser (Chrome/Edge/Firefox) and navigate to: **`http://localhost:3000`**

Keep this terminal window open.

---

## 📱 Step 2: Start the Mobile App (Camera)

This requires compiling the Android app and running the Expo Metro Bundler.

1. **Open a new, second terminal window**.
2. Navigate to the mobile folder:
   ```cmd
   cd path\to\okDriver\camera-mobile
   ```
3. Install the required Node dependencies:
   ```cmd
   npm install
   ```

### How to install the App on your Android Phone:

Due to custom WebRTC video streaming code, standard "Expo Go" will **not** work. You will need to install the custom development build onto your phone. The easiest way to do this locally is via USB.

1. **Enable USB Debugging** on your Android phone (Settings > Developer Options > USB Debugging).
2. Connect your phone to your PC via a USB cable.
3. In your terminal (`camera-mobile` folder), run:
   ```cmd
   npx expo run:android
   ```
   *(Note: The first time you run this, it may take a few minutes as it downloads Android SDK requirements via Gradle).*

Once installed, it will automatically launch the Metro Server in your terminal and open the app on your phone.

### Alternative Method (Cloud Build / No USB):
If you do not want to install Android build tools on your Windows machine, you can build an APK completely in the cloud:
1. Run `npx eas-cli build -p android --profile preview`
2. Wait 5-10 minutes for it to finish.
3. It will give you a QR code. Scan the QR code with your phone and install the downloaded `.apk`.
4. Then run `npx expo start --dev-client` in your terminal to start the server.

---

## 🔗 Step 3: Connect!

1. Make sure your phone and your Windows PC are on the **exact same Wi-Fi network**.
2. Make sure both terminals (`camera-web` running `npm run dev` AND `camera-mobile` running `npx expo start`) are still open and running.
3. Open the CameraStream app on your phone, wait for the status to say "Ready", and tap **Play**.
4. Check your computer screen (`http://localhost:3000`), and enjoy your low-latency local stream!

## Troubleshooting
- **Cannot connect to stream?** Make sure Windows Defender/Firewall isn't blocking your Node.js ports (3000 and 8081). You can temporarily test this by allowing Node through your private network firewall.
- **Metro fails to start?** Ensure you don't have something else occupying port 8081.
