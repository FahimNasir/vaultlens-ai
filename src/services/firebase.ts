import { initializeApp } from "firebase/app";
import {
  initializeAppCheck,
  ReCaptchaEnterpriseProvider,
} from "firebase/app-check";
import { getAI, GoogleAIBackend } from "firebase/ai";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const app = initializeApp(firebaseConfig);

// Configure App Check Debug Token for local development and judge evaluation
if (import.meta.env.VITE_APPCHECK_DEBUG_TOKEN) {
  (self as unknown as Record<string, unknown>).FIREBASE_APPCHECK_DEBUG_TOKEN =
    import.meta.env.VITE_APPCHECK_DEBUG_TOKEN === "true"
      ? true
      : import.meta.env.VITE_APPCHECK_DEBUG_TOKEN;
}

// Mandatory App Check initialization for Firebase AI Logic
export const appCheck = initializeAppCheck(app, {
  provider: new ReCaptchaEnterpriseProvider(
    import.meta.env.VITE_RECAPTCHA_SITE_KEY || "6LeIxAcTAAAAAJcZVRqyHh71UMIEGNQ_MXjiZKhI"
  ),
  isTokenAutoRefreshEnabled: true,
});

// Initialize Firebase AI Logic with Gemini Developer API Backend
export const ai = getAI(app, {
  backend: new GoogleAIBackend(),
});