# POST-LAUNCH 30-DAY PLAN (V5.3.0)

*Starts only AFTER all 7 mandatory launch gates reach `VERIFIED` and the Owner explicitly switches `BUSINESS_MODE=commercial`.*

## Days 1–7: Controlled Launch & Close Monitoring
- Monitor `/api/health`, `/api/health?probe=db`, Sentry error rate, and Vercel Function cold-start logs daily.
- Verify real PayOS transactions end-to-end (webhook signature, order fulfillment, receipt email via `mail.nexoone.asia`).
- Audit daily reconciliation between `/admin/finance` and PayOS/bank statements.
- Collect early customer feedback on login/logout experience across desktop and mobile.

## Days 8–14: Email Deliverability & Support Hygiene
- Check Resend bounce/complaint metrics (`< 2%` bounce, `< 0.1%` complaint target).
- Review Email Center 360 inbound threading, attachment quarantine logs, and SLA response times (`WF014`).
- Confirm daily Vercel Cron run (`0 2 * * *`) completes cleanly with zero stuck leases.

## Days 15–21: Partner/Affiliate & SEO Activation
- Verify `robots.txt` opens only public marketing pages while continuing to block `/admin/`, `/super-admin/`, `/account/`, `/partner/`, `/workspace/`, `/checkout`, `/payment/`, `/auth/`, `/api/`.
- Pilot manual commission reconciliation with first vetted partners before ever considering `AUTO_SETTLEMENT_ENABLED`.
- Review `WF018` self-referral fraud flags.

## Days 22–30: Reliability Review & Capacity Planning
- Run a restore drill from Firestore Scheduled Backups into a secondary test database.
- Re-evaluate whether traffic warrants enabling optional **Upstash Redis** (not required until sustained load grows).
- Publish Day-30 commercial KPI, margin, refund rate, and incident review for the Owner.
