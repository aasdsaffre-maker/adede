// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// Never set ssr.external or resolve.external: the Worker has no runtime module resolution, so
// the build fails. Never add compression (compressPublicAssets, vite-plugin-compression):
// hosting already compresses at the edge.
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import type { Plugin } from "vite";

// Dev-only: Vite appends ~14 MB of inline base64 source maps to pre-bundled
// node_modules (recharts, lucide-react, react-dom, supabase), causing remote
// preview proxies / Safari to abort ES module loading. Production builds are untouched.
function trimDevDepSourceMaps(): Plugin {
  return {
    name: "trim-dev-dep-sourcemaps",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url ?? "";
        if (req.method !== "GET" || !url.startsWith("/node_modules/")) {
          return next();
        }
        const origEnd = res.end.bind(res);
        res.end = ((chunk?: unknown, encoding?: unknown, cb?: unknown) => {
          const ct = String(res.getHeader("content-type") ?? "");
          if (
            ct.includes("javascript") &&
            (typeof chunk === "string" || Buffer.isBuffer(chunk))
          ) {
            const text = typeof chunk === "string" ? chunk : chunk.toString("utf8");
            const idx = text.lastIndexOf("\n//# sourceMappingURL=data:");
            if (idx !== -1) {
              const trimmed = Buffer.from(text.slice(0, idx), "utf8");
              if (!res.headersSent) {
                res.setHeader("content-length", trimmed.length);
              }
              return origEnd(trimmed, cb as (() => void) | undefined);
            }
          }
          return origEnd(chunk as never, encoding as never, cb as never);
        }) as typeof res.end;
        next();
      });
    },
  };
}

export default defineConfig({
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
    router: {
      // Load route components statically so navigation never fails on lazy
      // ?tsr-split=component dynamic imports in non-HMR preview iframes.
      codeSplittingOptions: {
        defaultBehavior: [],
      },
    },
  },
  vite: {
    server: {
      // Preview iframe disables HMR; avoid dead WS reconnects and ?t= re-imports.
      hmr: false,
    },
    optimizeDeps: {
      include: ["seroval", "seroval-plugins/web", "cookie-es"],
    },
  },
  plugins: [trimDevDepSourceMaps()],
});
