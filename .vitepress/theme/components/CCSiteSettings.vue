<script setup lang="ts">
import { VPBadge } from "vitepress/theme";
import { nextTick, onBeforeUnmount, onMounted, shallowRef, useId, useTemplateRef } from "vue";

import type {
  ContributorsDisplay,
  ReadingTheme,
  SiteFontFamily,
} from "../composables/useSiteSettings";

import { SHORT_SITE_ORIGIN, SITE_ORIGIN } from "../../shared/site";
import { useSiteSettings } from "../composables/useSiteSettings";

const props = defineProps<{
  screenMenu?: boolean;
}>();

const { settings, updateSiteSettings, resetSiteSettings } = useSiteSettings();
const isInteractive = shallowRef(false);
const isOpen = shallowRef(false);
const dialogRef = useTemplateRef<HTMLDivElement>("dialog");
const editorDetails = useTemplateRef<HTMLDetailsElement>("editorDetails");
const editorToggle = useTemplateRef<HTMLInputElement>("editorToggle");
const betaNotice = useTemplateRef<HTMLDialogElement>("betaNotice");
const noticeMessageId = useId();
const mainSiteSettingsUrl = shallowRef("");
const editorSettingsParam = "editor-settings";

const openDialog = async () => {
  if (window.location.origin === SHORT_SITE_ORIGIN) {
    const target = new URL(window.location.href);
    target.host = new URL(SITE_ORIGIN).host;
    target.searchParams.set(editorSettingsParam, "1");
    mainSiteSettingsUrl.value = target.href;
  }
  isOpen.value = true;
  document.body.classList.add("cc-settings-modal-open");
  await nextTick();
  dialogRef.value?.focus();
};

onMounted(async () => {
  isInteractive.value = true;
  if (props.screenMenu || window.location.origin !== SITE_ORIGIN) return;
  const url = new URL(window.location.href);
  if (url.searchParams.get(editorSettingsParam) !== "1") return;
  url.searchParams.delete(editorSettingsParam);
  window.history.replaceState(window.history.state, "", url);
  await openDialog();
  if (editorDetails.value) editorDetails.value.open = true;
});

const closeDialog = () => {
  isOpen.value = false;
  document.body.classList.remove("cc-settings-modal-open");
};

const onKeydown = (event: KeyboardEvent) => {
  if (event.key === "Escape" && isOpen.value) closeDialog();
};

const updateBooleanSetting = (
  key: "showOutline" | "showComments" | "enableEditor",
  event: Event,
) => {
  const checked = (event.target as HTMLInputElement).checked;
  updateSiteSettings(key, checked);
  if (key === "enableEditor" && checked) betaNotice.value?.showModal();
};

const updateContributorsDisplay = (event: Event) => {
  updateSiteSettings(
    "contributorsDisplay",
    (event.target as HTMLSelectElement).value as ContributorsDisplay,
  );
};

const updateFontFamily = (event: Event) => {
  updateSiteSettings("fontFamily", (event.target as HTMLSelectElement).value as SiteFontFamily);
};

const updateReadingTheme = (event: Event) => {
  updateSiteSettings("readingTheme", (event.target as HTMLSelectElement).value as ReadingTheme);
};

onBeforeUnmount(() => {
  document.body.classList.remove("cc-settings-modal-open");
});

if (typeof window !== "undefined") {
  window.addEventListener("keydown", onKeydown);
}

onBeforeUnmount(() => {
  if (typeof window !== "undefined") {
    window.removeEventListener("keydown", onKeydown);
  }
});
</script>

<template>
  <button
    class="cc-settings-trigger"
    :class="{ 'cc-settings-trigger--screen': screenMenu }"
    type="button"
    :disabled="!isInteractive"
    aria-label="打开显示配置"
    title="显示配置"
    @click="openDialog"
  >
    <svg class="cc-settings-trigger__icon" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z"
        fill="none"
        stroke="currentColor"
        stroke-width="1"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
      <path
        d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1.08-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6 1.65 1.65 0 0 0 10 3.09V3a2 2 0 0 1 4 0v.09A1.65 1.65 0 0 0 15 4.6a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9c.14.46.49.82.93 1H21a2 2 0 0 1 0 4h-.09c-.47.18-.82.54-1.51 1Z"
        fill="none"
        stroke="currentColor"
        stroke-width="1"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>
    <span v-if="screenMenu" class="cc-settings-trigger__label">配置</span>
  </button>

  <Teleport to="body">
    <div v-if="isOpen" class="cc-settings-modal" @click.self="closeDialog">
      <div
        ref="dialog"
        class="cc-settings-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cc-settings-title"
        tabindex="-1"
      >
        <header class="cc-settings-dialog__header">
          <h2 id="cc-settings-title" class="cc-settings-dialog__title">显示配置</h2>
          <button
            class="cc-settings-dialog__close"
            type="button"
            aria-label="关闭显示配置"
            title="关闭"
            @click="closeDialog"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M18 6 6 18M6 6l12 12"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
              />
            </svg>
          </button>
        </header>

        <div class="cc-settings-dialog__body">
          <details ref="editorDetails" class="cc-settings-editor">
            <summary><span>站内编辑</span> <VPBadge type="info" text="Beta" /></summary>
            <a v-if="mainSiteSettingsUrl" :href="mainSiteSettingsUrl" class="cc-settings-option">
              在主站设置站内编辑
            </a>
            <label v-else class="cc-settings-option">
              <span class="cc-settings-option__text">显示「编辑此页」按钮</span>
              <input
                ref="editorToggle"
                class="cc-settings-option__control"
                type="checkbox"
                :checked="settings.enableEditor"
                @change="updateBooleanSetting('enableEditor', $event)"
              />
            </label>
          </details>
          <label class="cc-settings-select">
            <span class="cc-settings-select__label">本文贡献者</span>
            <select
              class="cc-settings-select__control"
              :value="settings.contributorsDisplay"
              @change="updateContributorsDisplay"
            >
              <option value="compact">缩略显示</option>
              <option value="detailed">详细显示</option>
              <option value="hidden">不显示</option>
            </select>
          </label>

          <label class="cc-settings-option">
            <span class="cc-settings-option__text">显示「大纲」</span>
            <input
              class="cc-settings-option__control"
              type="checkbox"
              :checked="settings.showOutline"
              @change="updateBooleanSetting('showOutline', $event)"
            />
          </label>

          <label class="cc-settings-option">
            <span class="cc-settings-option__text">显示「评论区」</span>
            <input
              class="cc-settings-option__control"
              type="checkbox"
              :checked="settings.showComments"
              @change="updateBooleanSetting('showComments', $event)"
            />
          </label>

          <label class="cc-settings-select">
            <span class="cc-settings-select__label">阅读主题</span>
            <select
              class="cc-settings-select__control"
              :value="settings.readingTheme"
              @change="updateReadingTheme"
            >
              <option value="default">默认</option>
              <option value="lapis">Lapis</option>
            </select>
          </label>

          <label class="cc-settings-select">
            <span class="cc-settings-select__label">字体</span>
            <select
              class="cc-settings-select__control"
              :value="settings.fontFamily"
              @change="updateFontFamily"
            >
              <option value="default">默认</option>
              <option value="serif">衬线体</option>
            </select>
          </label>
        </div>

        <footer class="cc-settings-dialog__footer">
          <button class="cc-settings-reset" type="button" @click="resetSiteSettings">
            恢复默认
          </button>
          <button class="cc-settings-done" type="button" @click="closeDialog">完成</button>
        </footer>
      </div>
      <dialog
        ref="betaNotice"
        class="cc-settings-dialog cc-editor-notice"
        role="alertdialog"
        aria-modal="true"
        aria-label="站内编辑测试提示"
        :aria-describedby="noticeMessageId"
        @keydown.esc.stop
        @close="editorToggle?.focus({ preventScroll: true })"
      >
        <p :id="noticeMessageId">站内编辑目前处于测试阶段，可能不稳定。</p>
        <form method="dialog">
          <button type="submit" class="cc-settings-done">知道了</button>
        </form>
      </dialog>
    </div>
  </Teleport>
</template>

<style scoped>
.cc-settings-trigger {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: var(--vp-nav-height);
  color: var(--vp-c-text-1);
  transition: color 0.25s;
}

.cc-settings-trigger:enabled:hover {
  color: var(--vp-c-brand-1);
}

.cc-settings-trigger:disabled {
  color: var(--vp-c-text-3);
  cursor: default;
}

.cc-settings-trigger--screen {
  justify-content: flex-start;
  width: 100%;
  height: 40px;
  gap: 8px;
  padding: 0 12px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  background: var(--vp-c-bg-alt);
}

.cc-settings-trigger__icon {
  width: 18px;
  height: 18px;
}

.cc-settings-trigger__label {
  font-size: 14px;
  font-weight: 600;
}

.cc-settings-modal {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: rgba(0, 0, 0, 0.45);
}

.cc-settings-dialog {
  width: min(420px, 100%);
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  background: var(--vp-c-bg);
  box-shadow: var(--vp-shadow-4);
  color: var(--vp-c-text-1);
  outline: none;
}

.cc-settings-dialog__header,
.cc-settings-dialog__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 16px;
}

.cc-settings-dialog__header {
  border-bottom: 1px solid var(--vp-c-divider);
}

.cc-settings-dialog__footer {
  border-top: 1px solid var(--vp-c-divider);
}

.cc-settings-dialog__title {
  margin: 0;
  font-size: 18px;
  line-height: 1.4;
}

.cc-editor-notice {
  width: min(22rem, calc(100% - 2rem));
  margin: auto;
  padding: 20px;
}

.cc-editor-notice::backdrop {
  background: rgb(0 0 0 / 28%);
}

.cc-editor-notice form {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
}

.cc-settings-dialog__close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 8px;
  color: var(--vp-c-text-2);
  transition:
    background-color 0.25s,
    color 0.25s;
}

.cc-settings-dialog__close:hover {
  background: var(--vp-c-default-soft);
  color: var(--vp-c-text-1);
}

.cc-settings-dialog__close svg {
  width: 18px;
  height: 18px;
}

.cc-settings-dialog__body {
  display: grid;
  gap: 14px;
  padding: 16px;
}

.cc-settings-option,
.cc-settings-select {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 36px;
}
.cc-settings-editor summary {
  cursor: pointer;
  font-size: 14px;
  color: var(--vp-c-text-1);
}
.cc-settings-editor .cc-settings-option {
  margin: 6px 0 0 16px;
}
.cc-settings-editor a {
  color: var(--vp-c-brand-1);
  text-decoration: underline;
}

.cc-settings-option__text,
.cc-settings-select__label {
  color: var(--vp-c-text-1);
  font-size: 14px;
  line-height: 1.5;
}

.cc-settings-option__control {
  width: 18px;
  height: 18px;
  accent-color: var(--vp-c-brand-1);
}

.cc-settings-select__control {
  min-width: 116px;
  height: 34px;
  padding: 0 28px 0 10px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  background: var(--vp-c-bg-alt);
  color: var(--vp-c-text-1);
  font-size: 14px;
}

.cc-settings-reset,
.cc-settings-done {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 80px;
  height: 34px;
  padding: 0 14px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
}

.cc-settings-reset {
  color: var(--vp-c-text-2);
  background: var(--vp-c-default-soft);
}

.cc-settings-done {
  color: var(--vp-button-brand-text);
  background: var(--vp-button-brand-bg);
}

.cc-settings-reset:hover {
  color: var(--vp-c-text-1);
  background: var(--vp-c-default-2);
}

.cc-settings-done:hover {
  background: var(--vp-button-brand-hover-bg);
}

@media (max-width: 640px) {
  .cc-settings-modal {
    align-items: flex-end;
    padding: 12px;
  }
}
</style>
