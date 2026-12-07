# Offline sales

- A1 certificate imports validate the ICP-Brasil SAN CNPJ, matching private key and validity server-side before an administrator-scoped ACBr upload; persist only metadata, never the certificate or password, to prevent cross-tenant replacement and secret exposure.

- Clinic WhatsApp tests reuse the saved reminder renderer and existing Evolution connection, reserve a unique attempt before sending, and store independent test rows with callback reconciliation so they never alter patient reminder/contact history or silently resend uncertain attempts.

- Automatic clinic reminders use independent tenant message models for upcoming vaccines, overdue vaccines and upcoming consultations; reservation and default rendering select by the same São Paulo calendar date, keeping manual reminder models separate.

- PDF imports use explicit collection dates first, falling back to report attendance dates for the exam date; conflicting dates require manual review. References stay on the exam snapshot and issuance is never inferred from exam, consultation, upload or validation dates, preserving source meaning. Patient charts reuse clinical RPCs and audited private attachment access.

- Consultation edits update the existing record through tenant-scoped responsible-veterinarian RPCs without generating addenda; explicit date overrides take precedence over legacy dated addenda, preserving old records.
- Legacy subscription schema compatibility stays in one explicitly typed client adapter because older installations may retain tables absent from generated types; it never provisions or seeds billing data.

- Pin React, React DOM and the mounted-test renderer to the same release and pre-optimize Radix Slot/compose-refs; dependency installs must not introduce a separate hook runtime on lazy navigation.

- Sales offline queues persist before clearing the cart, retain idempotency keys/payment parameters and reconcile the latest queue after uploads so concurrent sales are not lost; rejected sales remain visible.
- Offline app-shell caching uses vite-plugin-pwa generateSW and one preview/dev/iframe-guarded registrar; navigations are NetworkFirst and API/OAuth responses are never cached.
- PDV uses user/tenant-scoped base caches and an idempotent sale wrapper that pins the original cash register, preserving existing stock and authorization checks. Select the operator's newest open register before the tenant-wide fallback, matching the server; version cached base data when changing register selection to discard stale offline selections.
- Clinic WhatsApp campaigns send one tutor per server call with a client-side pause, cap 10 tutors per campaign id server-side and reserve a unique (campaign, tutor) row before sending, so retries never resend and bulk blasts cannot risk the number.
- NFS-e IBS/CBS from 2026-12-01 (Ato Conjunto RFB/CGIBS 4) is decided by Brasília competence date in nfse-ibs-cbs.ts; unclassified services use full taxation like NF-e, and calculation failures surface as a visible warning instead of silently omitting the group.
- Shopee orders arrive only through the signed generic webhook (`/api/public/webhooks/shopee`, HMAC of url|body with the partner key) and become sales via the service-only `shopee_gerar_venda`, which runs as the user who connected the shop so the normal stock (no negative balance) and NF-e rules apply; store tokens only in service-only `shopee_tokens`, and never auto-cancel a sale or note when Shopee cancels.
- Clinic reminder models the company saves are sent exactly as written (no appended consultation-time line or SAIR footer), so clinics control the whole text; system default models keep both. Replying SAIR still opts out.
- PDF exam reports without a result table (ultrasound, X-ray) fall back to lerIdentificacaoLaudo, which reads only labelled patient/species, and are saved as file-only attachments; values are never inferred from narrative text.
- Delivery drivers (restaurante_entregadores) have a daily fee plus a per-delivery fee; the per-delivery amount is frozen on the order at dispatch (restaurante_delivery_sair) so later fee edits never change past settlements; the daily settlement counts only delivered orders by São Paulo date.
- Dish extra costs (packaging, gas/energy, labour) live on cardapio_itens as R$ per unit sold, add to dish cost/margin only and never move stock. The factory stock panel classifies products by non-obsolete BOMs: BOM output = finished, BOM-only input = raw material, WIP valued by mf_ordens.custo_a_alocar.
- Factory and kitchen buying reuse the existing purchase route with an explicit warehouse search parameter; the kitchen link uses the saved configuration, and receipt alone uses receber_compra then invalidates shared stock, factory and restaurant queries, preventing duplicate inventory entries.
- Received NF-e queries reuse ACBr's per-company distribution scheduler and authorized provider history; unfinished requests are polled without a new distribution, and consulting documents never manifests or posts inventory, avoiding duplicate fiscal calls and accounting entries.
- Breed catalogs use tenant-scoped RPCs and one shared selector with inline creation; animals and price rules retain saved breed names so deactivation never rewrites clinical records or prices, and offline clinical drafts retain their existing queue path.
- Adjusted financial settlements store principal in financeiro_baixas.valor and actual cash in valor_liquido; balances and credit use principal, cash reports and reversals use liquid with legacy fallback. One shared dialog calls tenant/role-checked idempotent RPCs, and statement linking locks the line and settles/reconciles atomically to prevent duplicate money movements.

- Batch settlements reuse adjusted settlements in one idempotent database transaction; recurring templates generate unpaid monthly titles with anchor-day dates and unique occurrence keys, never retroactively recreating cancelled titles or paused months. Private financial files follow the title RLS, so documents cannot widen financial access.
- Receivables aging and WhatsApp collection are computed client-side from existing title balances (aging-receber.ts); collection only opens wa.me with a prefilled text and never sends automatically, keeping the paid WhatsApp module gating intact.
