<script setup lang="ts">
import { ref } from 'vue';
import { css } from '@emotion/css';
import type { MicroVueProps } from './types';

const props = defineProps<MicroVueProps>();

const embedded = window.__POWERED_BY_QIANKUN__ === true;
const count = ref(0);

const ui = (() => {
  const app = css`
    display: flex;
    flex-direction: column;
    gap: 20px;
    width: 100%;
    min-height: 460px;
    padding: 28px;
    color: #10231b;
    font-family:
      'Inter', 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei',
      sans-serif;
    font-size: 14px;
    line-height: 1.6;
    background:
      radial-gradient(
        600px 260px at 100% 0%,
        rgba(52, 211, 153, 0.16),
        transparent 70%
      ),
      #f6fbf9;

    &,
    & *,
    & *::before,
    & *::after {
      box-sizing: border-box;
    }

    button {
      font: inherit;
      cursor: pointer;
    }

    code {
      font-family: 'JetBrains Mono', Consolas, monospace;
    }
  `;

  const standalone = css`
    max-width: 920px;
    min-height: calc(100vh - 56px);
    margin: 28px auto;
    border: 1px solid #d9ebe2;
    border-radius: 22px;
    box-shadow: 0 20px 50px -30px rgba(16, 35, 27, 0.35);
  `;

  const header = css`
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 4px;
  `;

  const badge = css`
    display: inline-flex;
    padding: 4px 9px;
    border-radius: 999px;
    background: #e3f6ee;
    color: #087f5b;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.06em;
  `;

  const title = css`
    margin: 6px 0 0;
    color: #10231b;
    font-size: 28px;
    font-weight: 800;
    line-height: 1.25;
    letter-spacing: -0.02em;
  `;

  const lead = css`
    margin: 0;
    color: #4b6659;
    font-size: 13px;
    line-height: 1.75;

    strong {
      color: #10231b;
    }
  `;

  const grid = css`
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 14px;

    @media (max-width: 700px) {
      grid-template-columns: minmax(0, 1fr);
    }
  `;

  const card = css`
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 18px;
    border: 1px solid #dcebe3;
    border-radius: 16px;
    background: #ffffff;
    box-shadow: 0 1px 2px rgba(16, 35, 27, 0.05);
  `;

  const label = css`
    color: #0f9f6e;
    font-size: 10.5px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  `;

  const value = css`
    margin: 0;
    color: #10231b;
    font-size: 18px;
    font-weight: 700;
  `;

  const countValue = css`
    margin: 0;
    color: #10231b;
    font-size: 32px;
    font-weight: 800;
    line-height: 1.1;
    font-variant-numeric: tabular-nums;
  `;

  const note = css`
    margin: 0;
    color: #738b80;
    font-size: 11.5px;
    line-height: 1.65;
  `;

  const row = css`
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  `;

  const button = css`
    padding: 8px 12px;
    border: 1px solid #dcebe3;
    border-radius: 9px;
    background: #ffffff;
    color: #194a36;
    font-size: 12.5px;
    font-weight: 600;
    transition:
      border-color 0.15s ease,
      filter 0.15s ease;

    &:hover:not(:disabled) {
      border-color: #0f9f6e;
    }

    &:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
  `;

  const buttonPrimary = css`
    border-color: transparent;
    background: #0f9f6e;
    color: #ffffff;

    &:hover:not(:disabled) {
      border-color: transparent;
      filter: brightness(1.05);
    }
  `;

  const classNote = css`
    margin: auto 0 0;
    color: #738b80;
    font-size: 11.5px;

    code {
      padding: 2px 5px;
      border-radius: 5px;
      background: #edf7f2;
      color: #0b6b4c;
      font-size: 10.5px;
    }
  `;

  return {
    app,
    standalone,
    header,
    badge,
    title,
    lead,
    grid,
    card,
    label,
    value,
    countValue,
    note,
    row,
    button,
    buttonPrimary,
    classNote,
  };
})();

function sayHello() {
  props.onSayHello?.('你好，React 主应用！');
}
</script>

<template>
  <section
    :class="[ui.app, embedded ? '' : ui.standalone]"
    data-testid="vue-app"
    :data-mode="embedded ? 'embedded' : 'standalone'"
  >
    <header :class="ui.header">
      <span :class="ui.badge" data-testid="vue-mode">
        Vue 3 子应用 · {{ embedded ? '被 qiankun 加载' : '独立运行' }}
      </span>
      <h2 :class="ui.title">我是 micro-vue</h2>
      <p :class="ui.lead">
        当前由 <strong>{{ hostName }}</strong> 加载。我的模板、计数器、按钮和样式都来自
        Vue 子应用自己，入口只导出 qiankun 需要的生命周期。
      </p>
    </header>

    <div :class="ui.grid">
      <section :class="ui.card">
        <span :class="ui.label">props from host</span>
        <p :class="ui.value" data-testid="vue-host">{{ hostName }}</p>
        <p :class="ui.note">
          这是主应用调用 loadMicroApp 时通过 props 传进来的值。
        </p>
      </section>

      <section :class="ui.card">
        <span :class="ui.label">Vue local state</span>
        <p :class="ui.countValue" data-testid="vue-count">{{ count }}</p>
        <div :class="ui.row">
          <button
            type="button"
            :class="[ui.button, ui.buttonPrimary]"
            data-testid="vue-inc"
            @click="count += 1"
          >
            Vue +1
          </button>
          <button
            type="button"
            :class="ui.button"
            data-testid="vue-say"
            :disabled="!onSayHello"
            @click="sayHello"
          >
            向主应用问好
          </button>
        </div>
        <p :class="ui.note">
          {{
            onSayHello
              ? '点击按钮会调用主应用传过来的 onSayHello 回调。'
              : '独立运行模式下没有主应用回调，所以按钮被禁用。'
          }}
        </p>
      </section>
    </div>

    <p :class="ui.classNote" data-testid="vue-class">
      卡片的 Emotion class：<code>{{ ui.card }}</code>
    </p>
  </section>
</template>
