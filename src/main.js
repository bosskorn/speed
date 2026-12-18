import { createApp } from 'vue'
import { createPinia } from 'pinia'
import 'element-plus/theme-chalk/display.css'
import './assets/main.css'
import App from './App.vue'
import router from './router'

createApp(App).use(createPinia()).use(router).mount('#app')

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.register('/sw.js').catch(() => {})
}
