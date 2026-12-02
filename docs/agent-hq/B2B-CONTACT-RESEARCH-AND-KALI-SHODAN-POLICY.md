# PPF PROFI Agent HQ — B2B contact research and authorized security tooling

Status: approved operating guidance for agent training; candidate knowledge until reviewed and promoted.
Audience: local agents and external/cloud agents (same research policy; different execution environments).
Scope: Moscow and Moscow Region B2B partnership research for PPF PROFI, including dealer groups, service centers, body shops, car washes and fleet/corporate sales.

## 1. Business objective

Find decision-makers and the shortest legitimate route to them. Prioritize publicly published professional contacts for:
- Service directors / heads of service departments.
- Aftersales directors and aftersales managers.
- Dealer-center directors / general managers.
- Body repair / bodyshop managers.
- Fleet, corporate sales and procurement managers.
- Customer-experience / quality leaders when they can route the proposal to the decision-maker.

Do not optimize for raw email volume. Optimize for verified role relevance, contact validity, source quality, and a documented next action.

## 2. Contact research hierarchy

Use sources in this order:
1. Official dealer/company team pages that name a person and role.
2. Official company contact pages listing department-specific phones/emails.
3. Official brand/dealer pages and official press releases.
4. Credible business publications or conference/interview biographies.
5. Public professional profiles only as corroboration; do not infer or guess private contact details.

Prefer named, publicly published work email and direct department phone. If no direct email is published, record the official department number and ask for the named decision-maker or the correct proposal route. Do not generate email patterns and present them as confirmed.

For each lead capture:
- company and dealer brand;
- person's full name exactly as published;
- published role and target relevance;
- public work email / department phone;
- official source URL and page title;
- date checked;
- evidence excerpt or concise evidence note;
- verification state: `published_unverified`, `mailbox_confirmed`, `role_reconfirmed`, `invalid`, or `needs_manual_call`;
- confidence and next action.

An email visible on an official website is a published contact, not proof that the mailbox accepts mail. Do not mark as validated until there is a legitimate delivery/response signal. A delivery receipt alone does not prove the person still holds the role.

## 3. Initial leads supplied by the business owner — NOT YET VERIFIED

These are user-supplied starting leads, not independently re-checked by this knowledge document. Preserve the source URL and verify current role/contact before outreach.

| Company | Person / role as supplied | Public work contact as supplied | Source |
|---|---|---|---|
| АВИЛОН AURUS | Леонид Иянов — директор по сервису | leonid.iyanov@avilon.ru; +7 (495) 730-11-22 | https://aurus-avilon.ru/staff/ |
| РОЛЬФ TANK | Денис Романов — руководитель отдела сервиса | Denis.Romanov@rolf-tank.ru; +7 (499) 403-98-63 | https://rolf-tank.ru/dealer/info/about/ |
| РОЛЬФ HAVAL | Рустам Низамиев — руководитель отдела сервиса | rinizamiev@rolf.ru; +7 (495) 788-88-28 | https://rolf-haval.ru/about-dealer/our-team/ |
| Rolls-Royce АВИЛОН | Станислав Широков — директор сервиса | stanislav.shirokov@rrmc-avilon.com; +7 (495) 232-41-41, доб. 8555 | https://rolls-royce-avilon.ru/about |
| БорисХоф | Марина Маркина — руководитель качества обслуживания клиентов | marina.markina@borishof.ru; +7 (495) 785-11-11, доб. 16906 | https://landrover.borishof.ru/ |
| Rolls-Royce БорисХоф | Дмитрий Забель — руководитель направления (as supplied); direct email not supplied | +7 (495) 011-11-66 | https://borishof.ru/ |
| AURUS | Procurement / commercial proposal route | purchasing@aurus-auto.ru; 8 800 600-16-16 | https://aurusmotors.com/ |

Additional AVILON department phones supplied by the owner:
- GAC АВИЛОН: +7 (495) 844-32-08
- Ferrari АВИЛОН: +7 (495) 232-41-41
- Кузовной ремонт АВИЛОН: +7 (495) 126-34-74
- ROX АВИЛОН: +7 (495) 730-65-15
Official source supplied: https://avilon.ru/contacts/

All names, job titles, email addresses, phone numbers and URLs above must be rechecked on the cited official page or by a direct call before being treated as current. Do not silently correct spelling or assume that an email is live.

## 4. Outreach quality

First establish the business relevance: PPF PROFI offers protective film / paint protection services and has 15 years of installation experience (owner-supplied business context). Ask to send a concise proposal to the person responsible for service, aftersales, body repair or fleet/corporate partnerships.

Suggested phone opener:
“Добрый день. Меня зовут Илья, PPF PROFI. Более 15 лет занимаюсь защитной оклейкой автомобилей. Хочу предложить вашему дилерскому центру сотрудничество по защите кузова новых автомобилей. Подскажите, пожалуйста, могу ли я направить коммерческое предложение непосредственно руководителю сервиса?”

Use individualized, truthful messages. Do not claim prior relationships, approvals, endorsements, or verified delivery unless evidenced. Respect opt-outs and applicable anti-spam/privacy rules. Avoid repeated unsolicited messages after refusal or opt-out. Keep an auditable record of source, sent date, recipient, outcome and follow-up date.

## 5. Mandatory tool-selection policy: Kali Linux and Shodan

The owner requires agents to understand and use Kali Linux and Shodan as part of the toolset. This does NOT mean running irrelevant or unauthorized scans for every B2B lead. Agents must select the tool only when the task actually concerns technical asset discovery, exposure review, or security validation.

### Kali Linux
Use Kali for authorized technical testing of PPF PROFI-owned or explicitly authorized assets, for example:
- PPF PROFI website/domain and approved subdomains;
- owned servers, test/staging environments and owned IP ranges;
- approved vulnerability validation and configuration checks.

Before any active test, require a written scope: asset/domain/IP, allowed methods, time window, rate limits, exclusions, and owner authorization. Start with passive checks and low-impact validation. Avoid destructive tests, persistence, credential theft, exploitation of third-party systems, denial-of-service, or lateral movement. Stop if ownership/scope is unclear.

Kali is a toolkit/OS, not an automatic source of dealer-manager contact data. Do not run Kali scans against a dealership, its network, or a third party just because it is a sales prospect.

### Shodan
Use Shodan for internet-exposure intelligence only within an authorized scope:
- search indexed public metadata for PPF PROFI-owned domains/IPs;
- identify exposed services on owned assets for remediation;
- compare approved assets against known exposure baselines.

Shodan results are observations, not proof of vulnerability or ownership. Confirm asset attribution before action. Do not use Shodan to identify private individuals, obtain personal contact details, or justify probing third-party infrastructure. Do not attempt to access discovered services.

### Required preflight for technical tools
Every technical-tool task must record:
- `asset_owner`;
- `authorized_scope` and authorization reference;
- `tool` and exact command/query;
- timestamp and operator/agent;
- observed output and evidence source;
- risk/impact and whether any active request was sent;
- remediation or next step.

If the agent has no Kali environment, Shodan entitlement, credentials, or authorized scope, it must report the limitation and ask for access/approval. It must never claim that a scan or query ran when it did not.

## 6. Agent workflow and handoffs

1. B2B Partnerships agent researches companies and named decision-makers using public business sources.
2. A separate verification step checks source freshness, role, email syntax/domain and phone against official sources. Mailbox verification must use permitted, non-invasive methods; never use password reset or account probing.
3. QA Security checks source traceability, privacy, duplicate leads, unsupported claims, and any proposed technical action against the authorization policy.
4. Coordinator ranks leads by role relevance, evidence quality, service fit and reachable next step.
5. Supervisor approves outbound batches and any technical testing scope. Sending messages is a separate authorized action, not implied by research approval.
6. Experience memory records response/outcome and whether the lead became a meeting, quote, partner or customer. A sent email or completed task is not a business success metric.

## 7. Local and external agent parity

Local and external agents must use the same policy, schema, source hierarchy and review states. Differences are execution-only:
- local agent: use installed local tools and local repository data; do not assume it can access the user's desktop unless a connected runtime is explicitly available;
- external agent: use its own approved environment and connected services; do not imply it can execute Kali commands on the user's Windows computer;
- both: disclose unavailable tools, preserve source evidence, enforce scope, and never fabricate results.

The knowledge becomes active only after QA/Supervisor review and an explicit promotion/sync step. This file alone does not automatically change live agent prompts or deployed systems.

## 8. Learning and success metrics

Track:
- named decision-makers found;
- percentage with official source URL;
- percentage with role reconfirmed;
- percentage with publicly published direct work contact;
- valid delivery/response rate where lawfully observable;
- positive replies, introductions, meetings, quotes and signed partnerships;
- time from discovery to verified contact and from contact to meeting;
- false-positive rate and opt-out rate.

Do not optimize for number of emails sent. Optimize for qualified conversations and profitable partnerships.
