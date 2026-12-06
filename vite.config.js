import { defineConfig } from "vite";
import { resolve } from "node:path";
import { writeFileSync } from "node:fs";
import { VitePWA } from "vite-plugin-pwa";

// chỉ chạy khi `npm run dev`: trang tools/poster-editor.html ghi đè poster màn chờ
const posterSave = {
  name: "poster-save",
  apply: "serve",
  configureServer(server) {
    server.middlewares.use("/__save-poster", (req, res) => {
      if (req.method !== "POST") { res.statusCode = 405; return res.end(); }
      let body = "";
      req.on("data", (c) => { body += c; });
      req.on("end", () => {
        try {
          const { jpg, layout, portrait, name } = JSON.parse(body);
          const file = name ?? (portrait ? "layout-portrait.json" : "layout.json");
          if (!/^layout(-record)?(-portrait)?\.json$/.test(file)) throw new Error("tên file không hợp lệ");
          const m = /^data:image\/jpeg;base64,(.+)$/.exec(jpg);
          if (!m) throw new Error("ảnh không hợp lệ");
          const dir = resolve(import.meta.dirname, "public/mood");
          // bản dọc (điện thoại) chỉ lưu bố cục; poster.jpg là ảnh dự phòng của bản ngang
          if (file === "layout.json") writeFileSync(resolve(dir, "poster.jpg"), Buffer.from(m[1], "base64"));
          writeFileSync(resolve(dir, "edit", file), JSON.stringify(layout, null, 2));
          res.end("ok");
        } catch (e) { res.statusCode = 400; res.end(String(e.message)); }
      });
    });
  },
};

export default defineConfig({
  // GitHub Pages chạy web trong thư mục con /xmas-voice-match/ (đặt qua biến BASE_PATH khi build trên GitHub Actions)
  base: process.env.BASE_PATH || "/",
  build: {
    target: "es2020",
    rollupOptions: {
      input: { main: resolve(import.meta.dirname, "index.html"), keep: resolve(import.meta.dirname, "keep.html") },
    },
  },
  plugins: [
    posterSave,
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: "auto",
      includeAssets: ["icon.svg", "fonts/pulp.woff2"],
      manifest: {
        name: "Lều 1 · Giọng bạn là nhân vật nào?",
        short_name: "Lều 1",
        lang: "vi",
        start_url: "./",
        scope: "./",
        display: "fullscreen",
        orientation: "portrait",
        background_color: "#F4E6D0",
        theme_color: "#E6CFAB",
        icons: [{ src: "icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
      },
      workbox: {
        // chơi được khi mất mạng tạm thời (brief mục 11): lưu sẵn toàn bộ trang, font, hình nhân vật
        globPatterns: ["**/*.{js,css,html,svg,woff2,json,webp,jpg}"],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        navigateFallbackDenylist: [/keep\.html/],
      },
    }),
  ],
});
