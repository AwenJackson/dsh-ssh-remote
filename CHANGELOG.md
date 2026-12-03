# Changelog

## 0.1.1 - 2026-12-03

- First public release.
- Settings page under **Settings → Remote connections** for up to 50 saved SSH servers, with in-form connection testing and connection state.
- Password or private-key authentication (local key file path, or pasted key with optional passphrase).
- Explicit per-session authorization: `ssh_exec`, `ssh_read_file`, and `ssh_write_file` only operate on servers the user named in that session.
- `/ssh <name>`, `/ssh off`, and `/ssh` commands for selecting, clearing, and listing servers.
- Keepalive plus exponential-backoff automatic reconnect (1s → 2s → 4s … capped at 30s), with one retry for connection-layer failures.
- Credentials are stored in the DSH credential store under `dsh-ssh-remote/<connection-id>`; `ssh-remote.json` keeps only connection metadata.
