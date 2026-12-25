import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const androidDir = path.join(rootDir, 'android');
const srcPluginPath = path.join(rootDir, 'android-native', 'GallerySaverPlugin.java');
const pkgPath = path.join('com', 'novapixelstudio', 'app');
const javaDir = path.join(androidDir, 'app', 'src', 'main', 'java', pkgPath);
const destPluginPath = path.join(javaDir, 'GallerySaverPlugin.java');
const mainActivityPath = path.join(javaDir, 'MainActivity.java');
const manifestPath = path.join(androidDir, 'app', 'src', 'main', 'AndroidManifest.xml');

if (!fs.existsSync(androidDir)) {
  console.error('Error: android/ directory not found. Run "npx cap add android" first.');
  process.exit(1);
}

if (!fs.existsSync(srcPluginPath)) {
  console.error(`Error: Missing native plugin source at ${srcPluginPath}`);
  process.exit(1);
}

// 1. Copy GallerySaverPlugin.java into the Capacitor Android app package
fs.mkdirSync(javaDir, { recursive: true });
fs.copyFileSync(srcPluginPath, destPluginPath);
console.log(`Copied GallerySaverPlugin.java -> ${path.relative(rootDir, destPluginPath)}`);

// 2. Patch MainActivity.java idempotently to register GallerySaverPlugin before super.onCreate
if (!fs.existsSync(mainActivityPath)) {
  console.error(`Error: MainActivity.java not found at ${mainActivityPath}`);
  process.exit(1);
}

let mainActivity = fs.readFileSync(mainActivityPath, 'utf8');

if (!mainActivity.includes('import android.os.Bundle;')) {
  mainActivity = mainActivity.replace(
    /package\s+com\.novapixelstudio\.app;\s*/,
    'package com.novapixelstudio.app;\n\nimport android.os.Bundle;\n'
  );
}

if (!mainActivity.includes('registerPlugin(GallerySaverPlugin.class)')) {
  const onCreateSnippet = [
    'public class MainActivity extends BridgeActivity {',
    '    @Override',
    '    public void onCreate(Bundle savedInstanceState) {',
    '        registerPlugin(GallerySaverPlugin.class);',
    '        super.onCreate(savedInstanceState);',
    '    }',
  ].join('\n');

  if (/public\s+class\s+MainActivity\s+extends\s+BridgeActivity\s*\{\s*\}/.test(mainActivity)) {
    mainActivity = mainActivity.replace(
      /public\s+class\s+MainActivity\s+extends\s+BridgeActivity\s*\{\s*\}/,
      `${onCreateSnippet}\n}`
    );
  } else if (/public\s+void\s+onCreate\s*\(\s*Bundle\s+\w+\s*\)\s*\{/.test(mainActivity)) {
    mainActivity = mainActivity.replace(
      /(super\.onCreate\s*\([^)]*\)\s*;)/,
      'registerPlugin(GallerySaverPlugin.class);\n        $1'
    );
  } else if (/public\s+class\s+MainActivity\s+extends\s+BridgeActivity\s*\{/.test(mainActivity)) {
    mainActivity = mainActivity.replace(
      /public\s+class\s+MainActivity\s+extends\s+BridgeActivity\s*\{/,
      onCreateSnippet
    );
  } else {
    console.error('Error: Could not recognize MainActivity class declaration to register GallerySaverPlugin.');
    process.exit(1);
  }
}

fs.writeFileSync(mainActivityPath, mainActivity, 'utf8');
console.log(`Patched MainActivity.java -> registerPlugin(GallerySaverPlugin.class)`);

// 3. Patch AndroidManifest.xml idempotently with legacy-only WRITE_EXTERNAL_STORAGE (maxSdkVersion="28")
if (!fs.existsSync(manifestPath)) {
  console.error(`Error: AndroidManifest.xml not found at ${manifestPath}`);
  process.exit(1);
}

let manifest = fs.readFileSync(manifestPath, 'utf8');
const originalManifest = manifest;
const permissionLine =
  '    <uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" android:maxSdkVersion="28" />';

if (!manifest.includes('android.permission.WRITE_EXTERNAL_STORAGE')) {
  if (!manifest.includes('<application')) {
    console.error('Error: <application tag not found in AndroidManifest.xml');
    process.exit(1);
  }
  manifest = manifest.replace(
    /(\s*<application\b)/,
    `\n    <!-- Needed only on Android 8-9 (API 26-28); Android 10+ uses Scoped Storage MediaStore with zero storage permissions -->\n${permissionLine}\n$1`
  );
  console.log('Patched AndroidManifest.xml -> WRITE_EXTERNAL_STORAGE (maxSdkVersion="28")');
} else if (!manifest.includes('maxSdkVersion="28"')) {
  manifest = manifest.replace(
    /<uses-permission\s+android:name="android\.permission\.WRITE_EXTERNAL_STORAGE"\s*\/?>/,
    '<uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" android:maxSdkVersion="28" />'
  );
  console.log('Updated AndroidManifest.xml -> scoped WRITE_EXTERNAL_STORAGE to maxSdkVersion="28"');
} else {
  console.log('AndroidManifest.xml already includes scoped WRITE_EXTERNAL_STORAGE (maxSdkVersion="28").');
}

// 4. Write res/xml/network_security_config.xml idempotently to block cleartext HTTP traffic while allowing HTTPS
const xmlDir = path.join(androidDir, 'app', 'src', 'main', 'res', 'xml');
const networkSecurityConfigPath = path.join(xmlDir, 'network_security_config.xml');
const networkSecurityConfigContent = [
  '<?xml version="1.0" encoding="utf-8"?>',
  '<network-security-config>',
  '    <base-config cleartextTrafficPermitted="false" />',
  '</network-security-config>',
  '',
].join('\n');

fs.mkdirSync(xmlDir, { recursive: true });
const existingNetworkConfig = fs.existsSync(networkSecurityConfigPath)
  ? fs.readFileSync(networkSecurityConfigPath, 'utf8')
  : null;

if (existingNetworkConfig !== networkSecurityConfigContent) {
  fs.writeFileSync(networkSecurityConfigPath, networkSecurityConfigContent, 'utf8');
  console.log(
    `Wrote network_security_config.xml -> ${path.relative(rootDir, networkSecurityConfigPath)}`
  );
} else {
  console.log('network_security_config.xml already configured (cleartextTrafficPermitted="false").');
}

// 5. Harden <application> attributes idempotently (allowBackup="false" and networkSecurityConfig)
const appTagPattern = /<application\b([^>]*)>/;
const appTagMatch = manifest.match(appTagPattern);
if (!appTagMatch) {
  console.error('Error: Opening <application ...> tag not found in AndroidManifest.xml');
  process.exit(1);
}

const originalAppAttrs = appTagMatch[1];
let updatedAppAttrs = originalAppAttrs;

const upsertAppAttr = (attrs, attrName, desiredValue) => {
  const attrPattern = new RegExp(`\\b${attrName}\\s*=\\s*"[^"]*"`);
  const replacement = `${attrName}="${desiredValue}"`;
  if (attrPattern.test(attrs)) {
    return attrs.replace(attrPattern, replacement);
  }
  const multilineIndentMatch = attrs.match(/\r?\n([ \t]+)android:/);
  if (multilineIndentMatch) {
    const lineBreak = attrs.includes('\r\n') ? '\r\n' : '\n';
    return `${attrs}${lineBreak}${multilineIndentMatch[1]}${replacement}`;
  }
  return `${attrs} ${replacement}`;
};

updatedAppAttrs = upsertAppAttr(updatedAppAttrs, 'android:allowBackup', 'false');
updatedAppAttrs = upsertAppAttr(
  updatedAppAttrs,
  'android:networkSecurityConfig',
  '@xml/network_security_config'
);

if (updatedAppAttrs !== originalAppAttrs) {
  manifest = manifest.replace(appTagPattern, `<application${updatedAppAttrs}>`);
  console.log(
    'Patched AndroidManifest.xml -> android:allowBackup="false", android:networkSecurityConfig="@xml/network_security_config"'
  );
} else {
  console.log(
    'AndroidManifest.xml already sets android:allowBackup="false" and android:networkSecurityConfig="@xml/network_security_config".'
  );
}

if (manifest !== originalManifest) {
  fs.writeFileSync(manifestPath, manifest, 'utf8');
}

const variablesPath = path.join(androidDir, 'variables.gradle');
if (!fs.existsSync(variablesPath)) {
  console.error(`Error: variables.gradle not found at ${variablesPath}`);
  process.exit(1);
}

const TARGET_MIN_SDK = 26;
const variablesGradle = fs.readFileSync(variablesPath, 'utf8');
const minSdkPattern = /^([ \t]*minSdkVersion\s*=\s*)(\d+)([ \t]*)$/m;
const minSdkMatch = variablesGradle.match(minSdkPattern);

if (!minSdkMatch) {
  console.error('Error: Could not find minSdkVersion assignment inside android/variables.gradle.');
  process.exit(1);
}

const currentMinSdk = Number(minSdkMatch[2]);
if (currentMinSdk !== TARGET_MIN_SDK) {
  const updatedVariables = variablesGradle.replace(
    minSdkPattern,
    `$1${TARGET_MIN_SDK}$3`
  );
  fs.writeFileSync(variablesPath, updatedVariables, 'utf8');
  console.log(`Updated variables.gradle -> minSdkVersion = ${TARGET_MIN_SDK} (was ${currentMinSdk})`);
} else {
  console.log(`variables.gradle already uses minSdkVersion = ${TARGET_MIN_SDK}.`);
}

console.log('Android native GallerySaver setup complete.');
