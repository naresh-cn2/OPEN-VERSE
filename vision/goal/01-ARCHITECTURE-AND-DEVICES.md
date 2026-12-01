# Architecture, Orchestration, Security & Infrastructure

## 1. Unified Task Orchestration System
Every command enters **one central execution system**, regardless of origin:
- Windows chat, Android voice, Website interface, Desktop voice, Remote device command, or Automated scheduled task.

The CN2 orchestration system must determine:
1. What the user wants.
2. Which agent or skill is required.
3. Which model is suitable.
4. Which device should execute the task.
5. Whether local or cloud execution is appropriate.
6. Which permissions are required.
7. How to monitor and report completion.

---

## 2. Hybrid Execution: Local Runtime, Cloud Relay & Device Mesh
**Important:** Cloud execution and local execution must use a **common task architecture** so capabilities never need separate implementations per environment.

- **Local Mode:** Full agent process runs directly on the user's PC/laptop.
- **Cloud Control-Plane & Relay Server:**
  - Google OAuth alone only proves identity—it does not connect a PC behind home NAT to a phone on mobile data.
  - Deploy a lightweight **Relay & Device Registry Backend** (Supabase Realtime / WebSockets + encrypted peer tunnel like Tailscale/Headscale) maintaining:
    - **Live Device Presence:** `online/offline`, `battery`, `OS`, `capabilities: [shell, screen, call]`.
    - **Task Routing Logic:** Rules deciding whether a mobile command executes locally on Android, routes to the Windows PC when awake, or fails over to the cloud VPS when the PC is off.
    - **Cross-Device Memory Sync:** Encrypted SQLite/CRDT or Supabase sync for `MEMORY.md` and `USER.md` so phone and laptop never have split personalities.
- **Cloud & Server Runtime:**
  - Cloud agent runtime, VPS deployment, containerization, multiple execution hosts, task queues, background workers, automatic recovery, backup/restore, and scaling.

---

## 3. Native Android Client Architecture
Because Hermes Agent ships desktop installers and messaging gateways (not a native Android APK):
- **Client Stack:** Capacitor / Tauri Mobile / React Native wrapper for the OPEN-VERSE UI.
- **Native Device Bridge:** Pair with an open-source Android Accessibility + Intent service (such as `droidrun/mobilerun-portal`) so the APK can read screens, dial phone calls, and run background wake-word detection.

---

## 4. Unified Google Account & Cross-Device Mesh
- **Single Identity:** Google OAuth login across Windows, macOS, Linux, Android, and Web.
- **Automatic Device Linking:** Signing into the same Google account on Windows and Android automatically registers and links both devices via the Relay & Device Registry.

---

## 5. Security, 3-Tier Action Policy & Anti-Prompt-Injection Guardrails
Goal: **Powerful access without uncontrolled access** (protecting against malicious prompt injection from webpages, emails, or messages).

- **3-Tier Action Policy Engine:**
  - **Tier 1 (Auto-Execute):** Read-only checks (GitHub status, news, weather, opening apps).
  - **Tier 2 (Voice/Tap Confirmation):** External side effects (placing phone calls, sending messages, submitting job applications, modifying system files).
  - **Tier 3 (Hard Block / PIN):** Financial transactions, credential exports, destructive shell commands (`rm -rf`, registry edits).
- **Infrastructure Security:** Device authentication, secure pairing, encrypted communication, credential vault, token encryption/refresh, device revocation, audit logs, and emergency access revocation.

### Configurable Action Policies

| Operation | Permission Approach |
|---|---|
| Open applications | Granted device permission |
| Read selected files | Granted file permissions |
| Edit files | Configurable permission |
| Send emails/messages | Configurable confirmation |
| Delete files | Confirmation policy |
| Submit job applications | Confirmation policy |
| Execute terminal commands | Configurable execution policy |

---

## 5. Core Product Infrastructure

| Component | Responsibility |
|---|---|
| User manager | Account profiles and identity |
| Device manager | Register and manage devices |
| Sync engine | Synchronize user data, memory, and sessions |
| Notification engine | Deliver task and system notifications |
| Update manager | Manage application updates |
| Logging system | Record execution and errors |
| Monitoring system | Monitor device, server, and agent health |
| Backup system | Protect user data |
| Recovery system | Recover failed tasks and sessions |
| Settings manager | Centralized configuration |
| Integration manager | Manage connected external services |
| Cost manager | Monitor model and infrastructure costs |
