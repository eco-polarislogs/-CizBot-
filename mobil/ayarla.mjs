// "cap add android" sonrasında bir kez çalışır: simge, tam ekran, titreşim izni ve sürüm numarası.
// Kullanım: node ayarla.mjs [sürüm kodu]
import { copyFile, readFile, readdir, rm, writeFile } from 'node:fs/promises';

const APP = 'android/app', RES = `${APP}/src/main/res`;
const edit = async (file, change) => {
  const before = await readFile(file, 'utf8'), after = change(before);
  if (before === after) throw new Error(`${file}: beklenen satır bulunamadı`);
  await writeFile(file, after);
};
const { version } = JSON.parse(await readFile('../package.json', 'utf8'));
await edit(`${APP}/build.gradle`, s => s.replace(/versionCode \d+/, `versionCode ${Number(process.argv[2]) || 1}`).replace(/versionName ".*?"/, `versionName "${version}"`));
await edit(`${APP}/src/main/AndroidManifest.xml`, s => s.includes('VIBRATE') ? `${s}\n` : s.replace('</manifest>', '    <uses-permission android:name="android.permission.VIBRATE" />\n</manifest>'));

for (const dir of await readdir(RES)) {
  if (/^mipmap-.*dpi$/.test(dir)) await rm(`${RES}/${dir}/ic_launcher_foreground.png`, { force: true });
  if (/^drawable/.test(dir)) await rm(`${RES}/${dir}/splash.png`, { force: true });
}
await copyFile('simge/on-yuz.png', `${RES}/mipmap-xxxhdpi/ic_launcher_foreground.png`);
await writeFile(`${RES}/drawable/splash.xml`, '<?xml version="1.0" encoding="utf-8"?>\n<shape xmlns:android="http://schemas.android.com/apk/res/android">\n    <solid android:color="#0A1638" />\n</shape>\n');

await writeFile(`${APP}/src/main/java/com/ecren/cizbot/MainActivity.java`, `package com.ecren.cizbot;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }

    /** Oyun tam ekran oynanır; kenardan kaydırınca sistem çubukları kısa süre görünür */
    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (!hasFocus) return;
        WindowInsetsControllerCompat bars = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        bars.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        bars.hide(WindowInsetsCompat.Type.systemBars());
    }
}
`);
console.log(`Android projesi hazır: ${version}`);
