import fs from "fs";
import admin from "firebase-admin";
import { env } from "../config/env";
import { FirestoreMessageStore } from "./firestoreStore";
import { MockMessageStore } from "./mockStore";
import { MessageStore } from "./types";

let store: MessageStore | null = null;

export function getMessageStore(): MessageStore {
  if (store) return store;

  if (env.useFirestoreMock) {
    console.log("[firestore] using in-memory mock store");
    store = new MockMessageStore();
    return store;
  }

  if (admin.apps.length === 0) {
    let credential: admin.ServiceAccount;

    if (env.firebaseServiceAccountJson) {
      credential = JSON.parse(env.firebaseServiceAccountJson) as admin.ServiceAccount;
    } else if (env.firebaseServiceAccountPath && fs.existsSync(env.firebaseServiceAccountPath)) {
      const raw = fs.readFileSync(env.firebaseServiceAccountPath, "utf8");
      credential = JSON.parse(raw) as admin.ServiceAccount;
    } else {
      throw new Error(
        "Firestore is enabled but no service account found. Set FIREBASE_SERVICE_ACCOUNT_PATH or FIREBASE_SERVICE_ACCOUNT_JSON, or USE_FIRESTORE_MOCK=true"
      );
    }

    admin.initializeApp({
      credential: admin.credential.cert(credential),
    });
  }

  console.log("[firestore] connected via firebase-admin");
  store = new FirestoreMessageStore(admin.firestore());
  return store;
}

export type { MessageStore };
