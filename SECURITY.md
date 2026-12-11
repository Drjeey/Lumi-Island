# Security policy

## Supported versions

Only the newest release on the [releases page](https://github.com/Drjeey/Lumi-Island/releases) gets security fixes.

## Reporting a problem

Please **do not** open a public issue for a security problem.

Report it privately with GitHub's **Report a vulnerability** button on the [Security tab](https://github.com/Drjeey/Lumi-Island/security). Include the Lumi version, what an attacker could do, and the steps to show it.

You should hear back within 7 days. Once it is fixed, the release notes credit you if you want.

## What counts

Especially welcome:

- A web page, email, file or AI reply that can run code in Lumi or call its Python functions
- Ways for another program or website to approve a Claude Code request through Lumi
- Keys or passwords leaving Windows Credential Manager or being written to disk
- Lumi sending data somewhere [PRIVACY.md](PRIVACY.md) does not list

Out of scope: problems in Windows, WebView2 or the AI services themselves, and anything that needs an attacker who already controls your Windows account.

## Checking a download

Installers are only published on the releases page. Each release lists the installer's SHA-256; check it with:

```powershell
Get-FileHash .\LumiIsland-Setup-<version>-Windows.exe -Algorithm SHA256
```
