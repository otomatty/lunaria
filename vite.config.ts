import { defineConfig } from 'vite'

export default defineConfig(({mode})=>({
  base: './',
  server: { host:'127.0.0.1', port:5267 },
  build: {
    // The renderer chunk carries the WebGL implementation. Keep application
    // code, the reading library, and the UI runtime in smaller separate chunks.
    chunkSizeWarningLimit:570,
    reportCompressedSize:false,
    target:'es2022',
    rollupOptions:{
      output: mode==='portable' ? {inlineDynamicImports:true} : {
        manualChunks(id){
          if (id.includes('/node_modules/three/')) return 'rendering'
          if (id.includes('/node_modules/')) return 'ui'
          if (/\/(meanings|wands|cups|swords|pentacles|arcana|symbols)\.ts$/.test(id)) return 'tarot'
        }
      }
    }
  }
}))
