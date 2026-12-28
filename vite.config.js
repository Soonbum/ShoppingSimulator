import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// 결과물을 index.html 한 개로 묶습니다. 더블클릭만으로도 실행됩니다.
export default defineConfig({ base: './', plugins: [viteSingleFile()] });
