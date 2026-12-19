# GitHub repository settings

Switch on the following settings for `main` and the repository:

1. **Branch protection for `main`:**
   - Require a pull request before merging.
   - Require the `CI / checks` status check from `.github/workflows/ci.yml`.
   - Require review from code owners.
   - Do not allow force pushes.
2. **Secret scanning:** enable GitHub secret scanning and push protection.
3. **Dependabot alerts:** enable alerts for vulnerable dependencies.
4. **Private vulnerability reporting:** enable it so security reports have a private route.

Do not add secrets to CI. The workflow needs only the repository's read permission.

Run the same full-history Gitleaks scan locally:

```sh
gitleaks git --redact --config=.gitleaks.toml .
```
