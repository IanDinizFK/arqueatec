/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const admin = mode === "admin";
  return {
  define: { __ARQUEATEC_ADMIN_BUILD__: JSON.stringify(admin) },
  publicDir: admin ? false : "public",
  plugins: [
    {
      name: "separar-entradas-admin",
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          const path = (req.url ?? "").split("?")[0];
          if (path.startsWith("/api/")) {
            const permitted = path.startsWith("/api/v1/public/") ||
              (admin && (path.startsWith("/api/v1/auth/") || path.startsWith("/api/v1/admin/")));
            if (!permitted) { res.statusCode = 404; res.end(); return; }
          }
          if (!admin && (path === "/admin" || path.startsWith("/admin/") || path === "/admin.html" || path === "/src/admin-main.tsx" || path.startsWith("/src/features/admin/"))) {
            res.statusCode = 404; res.end(); return;
          }
          if (admin && (path === "/" || path === "/admin" || path.startsWith("/admin/"))) req.url = "/admin.html";
          next();
        });
      },
    },
    react({
      babel: {
        plugins: [['babel-plugin-react-compiler']],
      },
    }),
  ],
  server: {
    host: "127.0.0.1",
    port: admin ? 5174 : 5173,
    watch: { ignored: ["**/dist/**", "**/dist-admin/**"] },
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: admin ? "dist-admin" : "dist",
    rollupOptions: {
      ...(admin ? { input: "admin.html" } : {}),
      output: {
        // Painel administrativo (spec 025): chunk sob demanda identificado como `admin`.
        chunkFileNames: (chunk) => (chunk.name === 'AdminApp' ? 'assets/admin-[hash].js' : 'assets/[name]-[hash].js'),
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router-dom'],
          mui: ['@mui/material', '@mui/icons-material'],
          charts: ['@mui/x-charts'],
          maps: ['maplibre-gl'],
          query: ['@tanstack/react-query'],
        },
      },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
    exclude: ['**/node_modules/**', '**/dist/**', '**/e2e/**'],
  },
  };
})
