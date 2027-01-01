import '@fontsource-variable/inter/index.css'
import '@fontsource-variable/atkinson-hyperlegible-next/index.css'
import '@fontsource-variable/source-serif-4/index.css'
import '@fontsource-variable/jetbrains-mono/index.css'
import 'rei-kit/palettes.css'
import './stil/temel.css'
import './stil/kabuk.css'
import './stil/ekranlar.css'
import { createPinia } from 'pinia'
import { createApp } from 'vue'
import App from './App.vue'
import { yonlendirici } from './yonlendirici'

createApp(App).use(createPinia()).use(yonlendirici).mount('#app')
