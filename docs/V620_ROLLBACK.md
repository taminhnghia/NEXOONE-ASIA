# NEXO ONE ASIA — V6.2.0 Rollback Procedure

## 1. Immediate Application Rollback (Vercel)

1. Open **Vercel Dashboard → Project `NEXOONE-ASIA` → Deployments**.
2. Locate the last verified `V6.1.0` production deployment.
3. Click **⋯ → Promote to Production** (instant atomic cutover, zero rebuild wait).
4. Verify `GET https://nexoone.asia/api/health` returns `"ok": true` and expected version.

## 2. Git Rollback

```bash
git revert --no-edit <v6.2.0-commit-sha>
git push origin main
```

- Do **NOT** run `git push --force` on `main`.
- All changes in `V6.2.0` are strictly additive / non-destructive to Firestore schemas and customer data.

## 3. Feature Flag / Safety Lock Rollback

If commercial flags were ever toggled later and need emergency halt:
1. Set `BUSINESS_MODE="precommercial"` and all 6 payment flags to `"false"` on Vercel Production.
2. Trigger **Redeploy** without changing code.
3. Keep `LEGACY_EMAIL_SUPER_ADMIN_FALLBACK="true"` if owner custom claims are not yet verified on all Super Admin accounts.

## 4. Database / Rules Safety

- `V6.2.0` made **zero** changes to Firestore collections, user data, or `firestore.rules`. No database restore is required for reverting `V6.2.0`.
