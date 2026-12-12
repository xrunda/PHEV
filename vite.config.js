import { viteSingleFile } from "vite-plugin-singlefile";
export default {
  plugins: [viteSingleFile()],
  build: { chunkSizeWarningLimit: 2000 },
};
