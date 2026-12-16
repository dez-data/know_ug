# Open source readiness checklist

Use this checklist from section 11 of [`governance_spec.md`](../governance_spec.md) before promoting the repository:

- [ ] Scan the full git history with Gitleaks. If a key was ever committed, revoke it; deleting the file is not enough.
- [ ] Rotate the Sunbird key after the scan because it has been used on a public project.
- [ ] Review and remove or move third-party/generated assets, including saved Framer HTML. Keep only design references that the project may retain.
- [ ] Review `legacy-hackathon/` and `PROJECT_SPEC.md`; keep only material that is yours and harmless, or move it to a branch.
- [ ] Confirm `.env*`, `.studio/`, and `content/kb/` are ignored, and `.env.example` exists.
- [ ] Add and confirm licences, README, and the repository files in governance section 4.
- [ ] Enable branch protection and required checks on `main`.
- [ ] Confirm the verifier and official-domain configuration.
- [ ] Add the site disclaimer and a linked privacy page.
