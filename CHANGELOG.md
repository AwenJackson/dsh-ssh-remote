# Changelog

## 0.1.3 - 2026-12-27

- Declares DeepSeek Harness 0.4.x support. `engines.dsh` and `dsh.compatibility.dsh` now also accept
  `>=0.4.0-0 <0.5.0-0`, so the plugin loads on DSH `0.4.0-rc.1` instead of being held back by the host
  compatibility gate.
- Every `@deepseek-ai/dsh-*` peer range uses the same union, and `dsh.compatibility.dshReleases`
  records `0.4.0-rc.1` as exercised.
- No runtime, tool, or UI changes.

## 0.1.2 - 2026-12-14

- Declares DeepSeek Harness 0.3.x support. `engines.dsh` and `dsh.compatibility.dsh` now accept
  `>=0.2.2-0 <0.3.0-0 || >=0.3.0-0 <0.4.0-0`, so the plugin loads on DSH `0.3.0-rc.1` instead of being held back by the host
  compatibility gate.
- Every `@deepseek-ai/dsh-*` peer range uses the same union, and `dsh.compatibility.dshReleases`
  records `0.3.0-rc.1` as exercised.
- No runtime, tool, or UI changes.

## 0.1.1 - 2026-12-03

- First public release.
- Settings page under **Settings → Remote connections** for up to 50 saved SSH servers, with in-form connection testing and connection state.
- Password or private-key authentication (local key file path, or pasted key with optional passphrase).
- Explicit per-session authorization: `ssh_exec`, `ssh_read_file`, and `ssh_write_file` only operate on servers the user named in that session.
- `/ssh <name>`, `/ssh off`, and `/ssh` commands for selecting, clearing, and listing servers.
- Keepalive plus exponential-backoff automatic reconnect (1s → 2s → 4s … capped at 30s), with one retry for connection-layer failures.
- Credentials are stored in the DSH credential store under `dsh-ssh-remote/<connection-id>`; `ssh-remote.json` keeps only connection metadata.
