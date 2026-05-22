import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';

// 取得目前檔案目錄路徑
const __dirname = path.dirname(fileURLToPath(import.meta.url));

// 定義路徑 (透過相對路徑找到旁邊的 Laravel 專案)
const laravelPublicPath = path.resolve(__dirname, '../../CharliePHP/AvengerBot/public/backend-vue');
const laravelViewPath = path.resolve(__dirname, '../../CharliePHP/AvengerBot/resources/views/backend-spa.blade.php');
const vueDistPath = path.resolve(__dirname, 'dist/backend-vue');

console.log('🚀 開始將 Vue 打包檔案搬移至 Laravel...');

// 1. 清理舊的 Laravel public/backend-vue 資料夾
if (fs.existsSync(laravelPublicPath))
{
    console.log('🗑️  刪除舊的靜態檔案...');
    fs.rmSync(laravelPublicPath, {recursive: true, force: true});
}

// 2. 複製所有的打包檔案到 Laravel 的 public/backend-vue
if (fs.existsSync(vueDistPath))
{
    console.log('📦 複製新的打包檔案...');
    fs.cpSync(vueDistPath, laravelPublicPath, {recursive: true});
    console.log('✅ 靜態檔案 (Assets / 圖片) 複製完成');
}
else
{
    console.error('❌ 找不到 Vue 的打包資料夾，請確認 build 是否成功！');
    process.exit(1);
}

// 3. 把 public/backend-vue 裡面的 index.html 搬移到 resources/views/ 並改名為 backend-spa.blade.php
const distHtml = path.join(laravelPublicPath, 'index.html');
if (fs.existsSync(distHtml))
{
    // 如果原本的 blade 檔存在，先刪除
    if (fs.existsSync(laravelViewPath))
    {
        fs.rmSync(laravelViewPath, {force: true});
    }
    fs.renameSync(distHtml, laravelViewPath);
    console.log('✅ index.html 已轉換為 backend-spa.blade.php');
}

console.log('🎉 部署整合完成！現在可以直接去 Laravel 專案測試或 Commit 囉！');