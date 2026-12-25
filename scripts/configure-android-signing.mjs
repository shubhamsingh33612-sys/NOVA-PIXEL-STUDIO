import fs from 'node:fs';
import path from 'node:path';

const MAX_ANDROID_VERSION_CODE = 2100000000;

/**
 * Resolve and validate Android versionName and versionCode.
 * Auto formula: major * 10000 + minor * 100 + patch (matches APK workflow).
 * Enforces minor < 100 and patch < 100 so auto versionCodes stay strictly monotonic.
 */
function resolveVersions(rootDir) {
  let pkgVersion = '1.0.0';
  const pkgPath = path.join(rootDir, 'package.json');
  if (fs.existsSync(pkgPath)) {
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
    if (typeof pkg.version === 'string' && pkg.version.trim()) {
      pkgVersion = pkg.version.trim();
    }
  }

  const rawVersion = (process.env.APP_VERSION || pkgVersion).trim().replace(/^v/, '');
  if (!/^\d+\.\d+\.\d+([.-][0-9A-Za-z.-]+)?$/.test(rawVersion)) {
    throw new Error(`Invalid semantic versionName: "${rawVersion}"`);
  }

  const [corePart] = rawVersion.split(/[+-]/);
  const [major, minor, patch] = corePart.split('.').map((n) => parseInt(n, 10));

  const rawOverrideCode = (process.env.ANDROID_VERSION_CODE || '').trim();
  let versionCode;

  if (rawOverrideCode) {
    if (!/^\d+$/.test(rawOverrideCode)) {
      throw new Error(`Invalid ANDROID_VERSION_CODE "${rawOverrideCode}". Must be a positive integer.`);
    }
    versionCode = Number(rawOverrideCode);
    if (!Number.isSafeInteger(versionCode) || versionCode < 1 || versionCode > MAX_ANDROID_VERSION_CODE) {
      throw new Error(
        `ANDROID_VERSION_CODE must be between 1 and ${MAX_ANDROID_VERSION_CODE} (received ${rawOverrideCode}).`
      );
    }
  } else {
    if (minor >= 100 || patch >= 100) {
      throw new Error(
        `Version "${rawVersion}" has minor/patch >= 100. Provide an explicit ANDROID_VERSION_CODE to guarantee monotonic Play Store version codes.`
      );
    }
    versionCode = Math.max(1, major * 10000 + minor * 100 + patch);
    if (versionCode > MAX_ANDROID_VERSION_CODE) {
      throw new Error(`Calculated versionCode ${versionCode} exceeds Android max (${MAX_ANDROID_VERSION_CODE}).`);
    }
  }

  return { versionName: rawVersion, versionCode };
}

function stripMarkedBlock(content, startMarker, endMarker) {
  const escapedStart = startMarker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const escapedEnd = endMarker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`(?:\\r?\\n)*[ \\t]*${escapedStart}[\\s\\S]*?${escapedEnd}[ \\t]*(?:\\r?\\n)*`, 'g');
  return content.replace(pattern, '\n');
}

const rootDir = process.cwd();
const gradlePath = path.join(rootDir, 'android', 'app', 'build.gradle');

if (!fs.existsSync(gradlePath)) {
  console.error('Error: android/app/build.gradle not found. Run "npx cap add android" first.');
  process.exit(1);
}

const { versionName, versionCode } = resolveVersions(rootDir);
let gradle = fs.readFileSync(gradlePath, 'utf8');

// Remove previously injected NOVA_PIXEL_STUDIO blocks for idempotent updates
gradle = stripMarkedBlock(
  gradle,
  '// BEGIN NOVA_PIXEL_STUDIO_SIGNING_PROPS',
  '// END NOVA_PIXEL_STUDIO_SIGNING_PROPS'
);
gradle = stripMarkedBlock(
  gradle,
  '// BEGIN NOVA_PIXEL_STUDIO_SIGNING_CONFIGS',
  '// END NOVA_PIXEL_STUDIO_SIGNING_CONFIGS'
);
gradle = stripMarkedBlock(
  gradle,
  '// BEGIN NOVA_PIXEL_STUDIO_RELEASE_SIGNING_REF',
  '// END NOVA_PIXEL_STUDIO_RELEASE_SIGNING_REF'
);
gradle = stripMarkedBlock(
  gradle,
  '// BEGIN NOVA_PIXEL_STUDIO_BUNDLE_GUARD',
  '// END NOVA_PIXEL_STUDIO_BUNDLE_GUARD'
);

// 1. Update versionCode and versionName inside defaultConfig
if (!/versionCode\s+\d+/.test(gradle) || !/versionName\s+"[^"]*"/.test(gradle)) {
  console.error('Error: Could not find versionCode/versionName inside android/app/build.gradle.');
  process.exit(1);
}
gradle = gradle.replace(/versionCode\s+\d+/, `versionCode ${versionCode}`);
gradle = gradle.replace(/versionName\s+"[^"]*"/, `versionName "${versionName}"`);

// 2. Inject credential loader reading CI env vars first, then optional untracked android/key.properties
const signingPropsBlock = `// BEGIN NOVA_PIXEL_STUDIO_SIGNING_PROPS
def novaSigningProps = new Properties()
def novaKeyPropsFile = rootProject.file('key.properties')
if (novaKeyPropsFile.exists()) {
    novaKeyPropsFile.withInputStream { novaSigningProps.load(it) }
}

def novaStoreFileValue = (System.getenv('ANDROID_KEYSTORE_PATH') ?: novaSigningProps.getProperty('storeFile') ?: '').trim()
def novaStorePassword = System.getenv('ANDROID_KEYSTORE_PASSWORD') ?: novaSigningProps.getProperty('storePassword')
def novaKeyAlias = System.getenv('ANDROID_KEY_ALIAS') ?: novaSigningProps.getProperty('keyAlias')
def novaKeyPassword = System.getenv('ANDROID_KEY_PASSWORD') ?: novaSigningProps.getProperty('keyPassword')

def novaResolvedStoreFile = null
if (novaStoreFileValue) {
    def candidate = new File(novaStoreFileValue)
    novaResolvedStoreFile = candidate.isAbsolute() ? candidate : rootProject.file(novaStoreFileValue)
}

def novaHasReleaseSigning = [novaStoreFileValue, novaStorePassword, novaKeyAlias, novaKeyPassword]
    .every { it != null && !it.toString().trim().isEmpty() }
// END NOVA_PIXEL_STUDIO_SIGNING_PROPS`;

if (!/\bandroid\s*\{/.test(gradle)) {
  console.error('Error: Could not find android { block in android/app/build.gradle.');
  process.exit(1);
}
gradle = gradle.replace(/\r?\n*\bandroid\s*\{/, `\n\n${signingPropsBlock}\n\nandroid {`);

// 3. Inject signingConfigs.release immediately before buildTypes {
const signingConfigsBlock = `    // BEGIN NOVA_PIXEL_STUDIO_SIGNING_CONFIGS
    signingConfigs {
        release {
            if (novaHasReleaseSigning && novaResolvedStoreFile != null) {
                storeFile novaResolvedStoreFile
                storePassword novaStorePassword
                keyAlias novaKeyAlias
                keyPassword novaKeyPassword
            }
        }
    }
    // END NOVA_PIXEL_STUDIO_SIGNING_CONFIGS`;

if (!/^[ \t]*buildTypes\s*\{/m.test(gradle)) {
  console.error('Error: Could not find buildTypes { block in android/app/build.gradle.');
  process.exit(1);
}
gradle = gradle.replace(/^[ \t]*buildTypes\s*\{/m, `${signingConfigsBlock}\n    buildTypes {`);

// 4. Wire signingConfig signingConfigs.release into buildTypes.release when credentials exist
const releaseSigningRefBlock = `            // BEGIN NOVA_PIXEL_STUDIO_RELEASE_SIGNING_REF
            if (novaHasReleaseSigning) {
                signingConfig signingConfigs.release
            }
            // END NOVA_PIXEL_STUDIO_RELEASE_SIGNING_REF`;

const releaseProguardRegex = /(release\s*\{[\s\S]*?proguardFiles[^\n]*)/;
if (releaseProguardRegex.test(gradle)) {
  gradle = gradle.replace(releaseProguardRegex, `$1\n${releaseSigningRefBlock}`);
} else {
  const releaseBlockRegex = /(buildTypes\s*\{[\s\S]*?release\s*\{)/;
  if (!releaseBlockRegex.test(gradle)) {
    console.error('Error: Could not find buildTypes.release block in android/app/build.gradle.');
    process.exit(1);
  }
  gradle = gradle.replace(releaseBlockRegex, `$1\n${releaseSigningRefBlock}`);
}

// 5. Add fail-fast guard so bundleRelease cannot produce an accidentally unsigned AAB
const bundleGuardBlock = `// BEGIN NOVA_PIXEL_STUDIO_BUNDLE_GUARD
gradle.taskGraph.whenReady { taskGraph ->
    def requiresSignedBundle = taskGraph.allTasks.any {
        it.project == project && (it.name == 'bundleRelease' || it.name == 'signReleaseBundle')
    }
    if (requiresSignedBundle) {
        def hasInjectedSigning = project.hasProperty('android.injected.signing.store.file')
        if (!novaHasReleaseSigning && !hasInjectedSigning) {
            throw new GradleException(
                'Release AAB signing credentials are missing. Set ANDROID_KEYSTORE_PATH, ANDROID_KEYSTORE_PASSWORD, ANDROID_KEY_ALIAS, and ANDROID_KEY_PASSWORD (or configure untracked android/key.properties) before running bundleRelease.'
            )
        }
        if (novaHasReleaseSigning && !hasInjectedSigning && (novaResolvedStoreFile == null || !novaResolvedStoreFile.isFile())) {
            throw new GradleException(
                'Release signing keystore file was not found at the path specified by ANDROID_KEYSTORE_PATH / storeFile.'
            )
        }
    }
}
// END NOVA_PIXEL_STUDIO_BUNDLE_GUARD`;

gradle = `${gradle.trimEnd()}\n\n${bundleGuardBlock}\n`;

fs.writeFileSync(gradlePath, gradle, 'utf8');
console.log(
  `Configured Android release signing & versioning in ${path.relative(rootDir, gradlePath)} (versionName=${versionName}, versionCode=${versionCode}).`
);
