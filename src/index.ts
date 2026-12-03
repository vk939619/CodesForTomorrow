import { createApp } from "./app";
import { env } from "./config/env";
import { getMessageStore } from "./firestore";

// init message store early so misconfig shows up at boot, not on first request
getMessageStore();

const app = createApp();

app.listen(env.port, () => {
  console.log(`chat-backend listening on :${env.port}`);
  console.log(`firestore mock = ${env.useFirestoreMock}`);
});
