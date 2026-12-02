# Packaging & Force-Install (no developer mode)

By default this extension is loaded via **Load unpacked**, which requires
developer mode to stay on. Turning developer mode off **disables** all unpacked
extensions (they aren't deleted, but they stop running).

To run the extension permanently **without** developer mode on Edge or Chrome,
install it through Windows policy (`ExtensionInstallForcelist`).
Policy-installed extensions don't need developer mode, don't show the nag, and
can't be casually disabled. This requires a **stable extension ID**, a **signed
CRX**, and an **update manifest** hosted somewhere over HTTPS.

## This extension's identity

- **Extension ID:** `ihdekpgchlilbjboecfaemcllaadhaol`
- The ID is derived from `key.pem` (the signing key) and pinned in
  `manifest.json` via the `key` field, so the unpacked build and the CRX build
  share the same ID.

> `key.pem` is the private signing key. It is **gitignored** and must be kept
> secret and **backed up**. If you lose it you can't ship updates under the
> same ID. To recreate the manifest values from an existing key, run
> `npm run keygen`.

The extension has no `host_permissions`, no options page, and no
`chrome.storage.local` settings. A clean reinstall loses nothing.

## Forking: use your own key and host

The `key` and `update_url` in `manifest.json` belong to the original author's
build. To package your own copy:

1. Run `npm run keygen`. It creates your own `key.pem` and prints its `key`
   value and extension ID. Replace the `key` value in `manifest.json` with it.
2. Set `update_url` in `manifest.json` to `<your-base-url>/update.xml`.
3. Build with `UPDATE_BASE=<your-base-url> npm run build`.

## Build the CRX and update manifest

```bash
npm install          # installs crx3 (the packer)
npm run build        # -> dist/clean-url-copy.crx and dist/update.xml
```

`npm run build` stages only the runtime files (manifest, popup files, icons),
writes `dist/update.xml`, and, if `crx3` is installed, packs
`dist/clean-url-copy.crx` signed with `key.pem`.

The build **refuses to run** if `manifest.json`'s `update_url` is missing or
doesn't equal `${UPDATE_BASE}/update.xml` (see
[Auto-update requires `update_url`](#auto-update-requires-update_url-in-the-manifest)).

`UPDATE_BASE` defaults to `https://mcp.tendimensions.com/extensions/clean-url-copy`.

### Manual packing (if you skip crx3)

`edge://extensions` -> **Pack extension**:
- **Extension root directory:** `dist/unpacked`
- **Private key file:** `key.pem`

This produces `dist/unpacked.crx`; rename it to `clean-url-copy.crx`.

## Host the files

Serve both files as static files under `UPDATE_BASE`:

```
<UPDATE_BASE>/clean-url-copy.crx
<UPDATE_BASE>/update.xml
```

Verify after each upload:

```bash
curl -fsSI "$UPDATE_BASE/clean-url-copy.crx"   # 200
curl -fsS  "$UPDATE_BASE/update.xml"           # right id/version
```

## Force-install on each machine (Windows registry)

You don't open or drag the `.crx` in. Edge blocks off-store CRX installs.
Instead the policy tells Edge to fetch and install it itself from the update
URL. So "installing" means applying the registry entry and restarting Edge.

The value data is `<extension-id>;<update-manifest-url>`. All force-installed
extensions share this one registry key, each on its own numbered value, so
check `HKLM\SOFTWARE\Policies\Microsoft\Edge\ExtensionInstallForcelist` first
for the next free number.

Via an elevated PowerShell:

```powershell
$key = "HKLM:\SOFTWARE\Policies\Microsoft\Edge\ExtensionInstallForcelist"
New-Item -Path $key -Force | Out-Null
New-ItemProperty -Path $key -Name "<next-free-number>" `
  -Value "<extension-id>;<UPDATE_BASE>/update.xml" `
  -PropertyType String -Force | Out-Null
```

For Chrome, use `HKLM:\SOFTWARE\Policies\Google\Chrome\ExtensionInstallForcelist`.

Then:

1. Fully restart Edge (kill all `msedge.exe` processes, not just close windows).
2. Visit `edge://policy` and confirm `ExtensionInstallForcelist` is listed.
3. Visit `edge://extensions`. The extension appears as **Installed by your
   organization** and can't be toggled off. You can now turn developer mode off.
4. Remove the old unpacked copy if it's still loaded (to avoid a duplicate).

## Updating to a new version

1. Bump `version` in `manifest.json` (and `package.json`).
2. `npm run build`.
3. Upload **both** files again. `update.xml` must advertise the new version or
   Edge won't update.
4. Edge picks up the new version automatically (within a few hours, or
   immediately via `edge://extensions` -> **Update**).

## Auto-update requires `update_url` in the manifest

The force-install policy string (`<id>;<update-url>`) is only used for the
**initial** install. For ongoing update checks, Edge and Chrome use the
`update_url` field inside the installed extension's own `manifest.json`. If
that field is missing, the browser checks the **web stores** instead, which
don't have this off-store extension, so it silently never updates past the
first install. The only recovery is to remove the extension and let the policy
reinstall it.

`scripts/build.js` refuses to pack a CRX if this field is missing or wrong, as
a permanent guard against that mistake.
