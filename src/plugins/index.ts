/**
 * plugins/index.ts
 *
 * Automatically included in `./src/main.ts`
 */

// Plugins
import vuetify from "./vuetify";
import pinia from "@/stores";
import router from "@/router";
import { i18n } from "@/i18n";
import "@/styles/base.css";

// Types
import type { App } from "vue";

// Components
import ShuttleButton from "@/components/ShuttleButton.vue";
import ShuttleButtonAdd from "@/components/ShuttleButtonAdd.vue";
import ShuttleButtonAlert from "@/components/ShuttleButtonAlert.vue";
import ShuttleButtonEdit from "@/components/ShuttleButtonEdit.vue";
import ShuttleButtonUrl from "@/components/ShuttleButtonUrl.vue";
import ShuttleButtonView from "@/components/ShuttleButtonView.vue";
import ShuttleClearFilters from "@/components/ShuttleClearFilters.vue";
import ShuttleContainer from "@/components/ShuttleContainer.vue";
import ShuttleDataTable from "@/components/ShuttleDataTable.vue";
import ShuttleDateInput from "@/components/ShuttleDateInput.vue";
import ShuttleDateRangeFilter from "@/components/ShuttleDateRangeFilter.vue";
import ShuttleDrawer from "@/components/ShuttleDrawer.vue";
import ShuttleFilterBar from "@/components/ShuttleFilterBar.vue";
import ShuttleFindInResults from "@/components/ShuttleFindInResults.vue";
import ShuttleForm from "@/components/ShuttleForm.vue";
import ShuttleList from "@/components/ShuttleList.vue";
import ShuttleListFilterBar from "@/components/ShuttleListFilterBar.vue";
import ShuttleListView from "@/components/ShuttleListView.vue";
import ShuttleMaximumRows from "@/components/ShuttleMaximumRows.vue";
import ShuttleNumberInput from "@/components/ShuttleNumberInput.vue";
import ShuttlePage from "@/components/ShuttlePage.vue";
import ShuttleReadOnly from "@/components/ShuttleReadOnly.vue";
import ShuttleSections from "@/components/ShuttleSections.vue";
import ShuttleStrip from "@/components/ShuttleStrip.vue";
import ShuttleTextField from "@/components/ShuttleTextField.vue";
import ShuttleTimePicker from "@/components/ShuttleTimePicker.vue";
import ShuttleTitle from "@/components/ShuttleTitle.vue";

document.querySelector("html")?.setAttribute("lang", i18n.global.locale.value);

export function registerPlugins(app: App) {
  app.use(vuetify).use(router).use(pinia).use(i18n);

  app.component("s-btn", ShuttleButton);
  app.component("s-btn-add", ShuttleButtonAdd);
  app.component("s-btn-alert", ShuttleButtonAlert);
  app.component("s-btn-edit", ShuttleButtonEdit);
  app.component("s-btn-url", ShuttleButtonUrl);
  app.component("s-btn-view", ShuttleButtonView);
  app.component("s-clear-filters", ShuttleClearFilters);
  app.component("s-container", ShuttleContainer);
  app.component("s-data-table", ShuttleDataTable);
  app.component("s-date-input", ShuttleDateInput);
  app.component("s-date-range-filter", ShuttleDateRangeFilter);
  app.component("s-drawer", ShuttleDrawer);
  app.component("s-filter-bar", ShuttleFilterBar);
  app.component("s-find-in-results", ShuttleFindInResults);
  app.component("s-form", ShuttleForm);
  app.component("s-list", ShuttleList);
  app.component("s-list-filter-bar", ShuttleListFilterBar);
  app.component("s-list-view", ShuttleListView);
  app.component("s-maximum-rows", ShuttleMaximumRows);
  app.component("s-number-input", ShuttleNumberInput);
  app.component("s-page", ShuttlePage);
  app.component("s-read-only", ShuttleReadOnly);
  app.component("s-sections", ShuttleSections);
  app.component("s-strip", ShuttleStrip);
  app.component("s-text-field", ShuttleTextField);
  app.component("s-time-picker", ShuttleTimePicker);
  app.component("s-title", ShuttleTitle);
}
