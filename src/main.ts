import { createApp } from "vue";
import { registerPlugins } from "@/plugins";

import App from "./App.vue";
import router from "./router";

import { useSessionStore } from "@/stores/session";

const app = createApp(App);

registerPlugins(app);

const sessionStore = useSessionStore();

// `/sign-in` is left to the router as it is, so that its query (`returnPath`, `error`) is kept
if (window.location.pathname === "/") {
  router.push({
    path: sessionStore.isAuthenticated ? "/dashboard" : "/sign-in",
  });
}

app.mount("#app");
