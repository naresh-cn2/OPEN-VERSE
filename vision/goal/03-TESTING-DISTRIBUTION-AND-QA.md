# Cross-Platform Testing, Website Distribution & QA

## 1. Cross-Platform Acceptance Testing
Target platforms: **Windows desktop**, **Android mobile**, **macOS desktop**, **Linux desktop**, **Web application**, and **Server deployment**.

For every platform, verify:
1. Installation and uninstallation.
2. Google authentication.
3. Device registration.
4. Agent connectivity.
5. Local execution (where supported).
6. Remote execution.
7. Voice functionality.
8. File access.
9. Notifications.
10. Updates.
11. Data synchronization.
12. Recovery after disconnection.

*(Explicitly document actual OS/platform limitations—such as Android/iOS permission boundaries—separately from missing implementations.)*

---

## 2. Automated Build, Signing & Auto-Update Pipeline
Build the website early, but **only publish download links to verified release artifacts**:
- **GitHub Actions CI/CD Release Pipeline:** Automatically builds all 4 targets (Windows `.exe`/`.msixbundle`, macOS `.dmg`, Linux `.deb`/`.AppImage`, Android `.apk`) on every git tag (`v*`), publishes them to GitHub Releases, and updates website download URLs automatically.
- **Code Signing & Integrity:** Digital signatures for Windows/macOS/Android to prevent OS security blocks + SHA-256 verification.
- **In-App Auto-Updater:** Installed desktop and Android apps pull new CN2 skills and patches automatically without manual re-downloads.
- **Portal Features:** Installation guides, release notes, documentation, account management, support/issue reporting, and security & privacy policies.

---

## 3. Reliability & Quality Assurance
CN2 must verify that tasks actually succeeded:
- Unit, integration, end-to-end, cross-platform, security, and performance testing.
- Model routing tests & agent execution tests.
- Long-running task tests, failure recovery tests, multi-device synchronization tests, and regression testing.
- Every capability requires **actual verification evidence** before being marked complete.
