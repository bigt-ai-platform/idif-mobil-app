# IDIF demo guide — AQUA-1 “AquaLoop” + full-wallet demo

IDIF is the on-chain layer for **ideas, projects, crowdfunding and licensing**.
This guide walks the reference demo — **AQUA-1 “AquaLoop”**, a solid-desiccant
atmospheric water harvester — from a registered idea to a funded, licensed
product, using the Android client against the **live** backend. Every step is a
signed `social.*` record on the chain; the pages you see are rebuildable
projections, never the source of truth. The demo APK is built with
`EXPO_PUBLIC_BACKEND_MODE=live`; the seeded mock simulator exists only in
development and E2E builds (`EXPO_PUBLIC_BACKEND_MODE=mock`), never in a demo
build.

It also includes a second, **wallet-first demo** for the full wallet file
(post-quantum + Ethereum keys), network fees and payments — the flow adapted
from the companion wallet app (`../wallet`). See
[Full-wallet demo](#full-wallet-demo--wallet-file-fees-and-payments). A separate
section maps the rest of the build — social feed, search, collaboration, safety
and account controls — that sits outside the AQUA-1 walkthrough, and a
[Role guide](#role-guide) expands the four demo actors. See
[Features outside the AQUA-1 path](#features-outside-the-aqua-1-path).

The screenshots come from a live run on a physical Android phone as the demo
identity **Aurora Solitude** (`aurora.solitude`).

## The cast

| Actor | Role |
| --- | --- |
| Dr. Ada Okoye | inventor / project owner |
| Ben Iro | hardware engineer |
| Talia Osei | investor / backer |
| NimbusWorks GmbH | manufacturer / licensee |

## Who does what

One install holds one sign-in identity **and** one full wallet file (a
post-quantum BIGT-AI key plus an Ethereum EC key). A full demo uses one device
per actor (or a reset between roles). Each role only touches the screens it
needs:

| Role | What they do in the app |
| --- | --- |
| **Inventor / owner** — Dr. Ada Okoye | Creates the sign-in key and the full wallet file, publishes the idea, signs the anchor, grants licences, opens the project and the campaign, reviews logged hours and approves the payout. |
| **Engineer / collaborator** — Ben Iro | Accepts the project invitation, opens the shared workspace, adds the specification and CAD files, and logs hours against the project. |
| **Investor / backer** — Talia Osei | Discovers the campaign under **Funding**, opens the pitch, pledges a transfer and follows the milestone progress. Pays with BIG from the wallet file or with ETH/ERC-20 on Ethereum. |
| **Manufacturer / licensee** — NimbusWorks GmbH | Receives the licence on the claim, sees it under **My licenses → Granted to me**, and reviews its scope. |

**Inventor / owner.** Register the sign-in key; on Android registration also
creates the full wallet file (on web create it at **Profile → Wallet → Manage
Keys**, where a wallet password is required). Then **Profile → Publish** (payload,
details, protection, review) → sign with the device credential → **View proof
certificate**. **Projects → New Project** opens that same publish wizard; the
project projection appears once the IP record is registered. Then **Funding →
My campaigns** for the raise, and **Profile → My licenses** to
grant a licence (`social.ip-license`) or transfer ownership
(`social.ip-transfer`).

**Engineer / collaborator.** Open the invitation, accept it, then use the
project workspace: **Projects → AquaLoop → Files** to add the spec, and **Team →
secure workspace → End session & record worklog** (or the `/worklog` deep link)
to post a `social.worklog`. The owner sees it and records the payout; the
worklog is marked settled only after the indexer verifies the transfer.

**Investor / backer.** **Funding** → filter/search → open the AquaLoop campaign →
**Support this project** → pledge. Enter the amount and confirm the wallet
transfer; pay from the full wallet file in BIG, or use the Ethereum (EC) rail for
ETH/USDT. The pledge is shown as pending until the transfer is verified, then
counts toward the goal and the milestone bar.

**Manufacturer / licensee.** Nothing to create: the owner grants the licence to
your DID, and it appears under **Profile → My licenses → Granted to me** with its
scope, royalty, exclusivity, status and terms CID. Encrypted/sealed file delivery
through the licence is still part of the Space ACL gap; the underlying record
stays private and zero-knowledge. Each path is expanded, with prerequisites and
verification steps, in the [Role guide](#role-guide).

## Role guide

The app has two role systems, and a full demo uses both:

- **Profile role** — **Creator / Freelancer / Investor / Supporter**. It is
  self-asserted and personalizes the workspace: the default home mode and the
  kind of match recommendations. It does **not** grant on-chain permissions.
- **Team role** — **Owner / Maintainer / Contributor / Viewer**. It is granted
  per project by an invitation or by an accepted application and describes what
  a collaborator can do inside that project.

Plans and KYC are separate gates: a paid plan is required to create campaigns
and for premium matching, and KYC is required for equity campaigns. None of that
is implied by the profile role.

| Cast member | Profile role | Home default | Typical path |
| --- | --- | --- | --- |
| Dr. Ada Okoye | **Creator** | Dashboard | Publish → project → campaign → licence/transfer |
| Ben Iro | **Freelancer** | Dashboard | Join project → files → worklog → tasks/chat |
| Talia Osei | **Investor** | Discover | Discover campaign → KYC → pledge → track |
| NimbusWorks GmbH | **Supporter** | Discover | Receive licence → read scope → support |

### Selecting or changing the profile role

New accounts default to **Creator**. Change it in **Profile → Edit profile →
Role → Save**; saving anchors a newer `social.profile`. The role is not part of
the registration form, so choose it before walking a non-creator script. Match
recommendations use the new value on the next refresh.

### Creator — inventor / owner (Dr. Ada Okoye)

**Prerequisites:** sign-in key; the full wallet file for fee-bearing records; a
paid plan for campaign creation; KYC for equity.

1. Register the idea: **Publish** → payload → details → protection → review →
   sign → **View proof certificate** (`social.ip-register`).
2. **Projects → New Project** opens the publish wizard; the project projection
   (`social.project`) appears once the IP record is registered.
3. **Funding → My campaigns → Start campaign** runs the four-step wizard. The
   plan gate applies; equity also needs KYC.
4. **Team** tab: accept or decline submitted applications, invite collaborators
   with a team role, review logged hours and open **Contributor Compensation**.
5. **Profile → My licenses**: grant a licence
   (`social.ip-license`) or transfer ownership (`social.ip-transfer`). Revoke an
   active licence from the project **Proof** tab's licence list.
6. **Profile → Identity verification** for the KYC tier the raise needs.

**Verify:** the proof certificate opens, the campaign appears under **My
campaigns**, the licence appears under **Granted by me**, and the payout stays
pending until the indexer confirms the transfer.

### Freelancer — engineer / collaborator (Ben Iro)

**Prerequisites:** a sign-in key. No campaign plan is needed to contribute.

1. **Join.** Accept the project invitation from **Notifications** (a live invite
   needs your `did:key:…`). Alternatively open a project you do not own and use
   **Apply to join this project** with a pitch and optional rate; an owner or
   maintainer accepts it from the project **Team** tab.
2. **Files.** Add the specification/CAD through **Projects → AquaLoop → Files**
   (the project tab opens the shared vault).
3. **Log work.** Open **Team → secure workspace → End session & record worklog**,
   or the `/worklog` deep link, and sign `social.worklog` against the project.
4. **Tasks and chat.** Use the dai task board (`social.dai-task`) and the signed
   project group chat (`/messages`, deep link).
5. **Get paid.** The owner records `social.payout` from unsettled worklogs; it
   stays pending until the indexer verifies the transfer.

**Verify:** your name and hours appear on the Team roster, the worklog is in the
ledger, and the payout flips from pending to verified.

### Investor — backer (Talia Osei)

**Prerequisites:** a full wallet file; KYC for equity (the private-equity model
asks for accredited).

1. **Set the role to Investor.** Home opens on **Discover**.
2. **Find the raise:** **Funding → Discover** → filter/search → open the
   campaign. Read the pitch, milestones, updates and backers.
3. **Pledge:** **Support this project**, enter the amount, choose BIG from the
   wallet file or the Ethereum (EC) rail for ETH/USDT, unlock and broadcast.
   Copy the transaction ID back if the flow asks for it.
4. **Equity raises:** wait for the token approval, confirm the equity-unit
   estimate, complete the KYC/risk checkbox and optionally pledge anonymously;
   funding is closed until the token is approved.
5. **Track it:** **Funding → My investments**, the campaign's **Backers** tab,
   and any **Plans & Billing → Payment requests** addressed to you. A pledge is
   pending until the transfer is verified, then counts toward the goal.

**Verify:** the pledge shows pending → confirmed with a transaction reference,
and the campaign progress and backer count increase.

### Supporter — manufacturer / licensee (NimbusWorks GmbH)

**Prerequisites:** a DID for the licence grant. Nothing is published in this
script.

1. **Set the role to Supporter.** Home opens on **Discover**.
2. **Receive the licence:** the owner grants it to your DID; no acceptance step
   is required.
3. **Read it:** **Profile → My licenses → Granted to me** shows the scope,
   royalty, exclusivity, status, terms CID and chain status. A revoked licence
   shows the revoked status; an ownership transfer changes who can grant future
   licences.
4. **Support:** you can still back campaigns and pay payment requests from the
   wallet file.

**Verify:** the licence appears under **Granted to me** with the expected scope,
and its chain status matches the grant transaction. Encrypted/sealed file
delivery is not wired yet (see **Live status**).

### Team roles inside a project

| Team role | Intended access |
| --- | --- |
| **Owner** | Full project control: applicant decisions, payouts, invites |
| **Maintainer** | Manage the workspace and team, review applicants/payouts |
| **Contributor** | Add files, log work, post in project chat, work tasks |
| **Viewer** | Read-only access to the shared project |

The profile role and the team role are independent: the same Freelancer can be
Owner of one project and Viewer of another.

## Before you start

The demo runs against the **live** IDIF backend — there is no mock mode in a
demo build. You need the signed app and an invite (or the public install link);
operators running their own stack find the endpoints and build flags in
`BACKEND_INTEGRATION.md`.

## Install the Android client

![Welcome carousel](assets/demo/01-welcome.jpg) ![Language sheet](assets/demo/02-language.jpg) ![Sign in](assets/demo/03-sign-in.jpg)

Install the signed APK from the download page (scan the QR code at
`bigt.ai/app`) or from the link in your invitation. Open the app and confirm the
update prompt when a newer build is offered — the wallet key stays on the
phone.

The first screen introduces the ledger-backed flow and shows the live block
height. All 12 languages are available under **Profile → Settings → Language**;
the choice applies to the whole app immediately. Returning users land on the
wallet-key unlock: the device credential releases the key on this phone.

## Step 1 — Create the wallet key

![Profile](assets/demo/04-profile.jpg) ![Wallet key](assets/demo/05-wallet-key.jpg)

Registration collects only the **public profile** — full name, e-mail, username
and the age/terms consent — and then creates the **wallet key**. There is no
account password, no PIN to choose and no recovery phrase to write down: the
key is an Ed25519 seed generated on the phone, kept in the Android Keystore, and
identified by its `did:key`. The app never uploads it; only the public key ever
leaves the device.

This sign-in key is separate from the **full wallet file** used for fees and
payments. On Android, **Create wallet key** also creates the PQ + EC wallet
file and shows its `1…` wallet address next to the DID, so registration gives
you both keys in one step. On web the wallet file is created from
**Profile → Wallet → Manage Keys** with a wallet password. The sign-in DID
authenticates the account; the wallet address is the one whose balances are
read on L0 and the L1 order chain. AQUA-1 only needs the sign-in key; the
[full-wallet demo](#full-wallet-demo--wallet-file-fees-and-payments) covers the
PQ + EC wallet file and its BIG/Ethereum rails.

## Step 2 — The dashboard

![Confirm the wallet key](assets/demo/06-confirm.jpg) ![Live dashboard](assets/demo/07-dashboard.jpg)

The confirm step shows the profile and the new wallet key, then opens the
**dashboard** — the projection of everything the ledger knows about this
identity: projects, ideas, tasks, campaigns, the L0 and L1 order wallet balances and the current
block height. It is empty for a new key and fills as records are anchored.

## Step 3 — Register the idea

![Publish step 1 — payload](assets/demo/08-publish-upload.jpg) ![Publish step 2 — details](assets/demo/09-publish-details.jpg)

**Publish** (“Protect Idea”) is a four-step wizard. Step 1 uploads the proof
payload — documents, code, designs or recordings, up to 10 files of 100 MB — and
hashes it locally, so only ciphertext and the digest leave the phone. Step 2 sets
the title (`AquaLoop water harvester`), the abstract and the category, plus the
visibility: **private** means zero-knowledge, on-chain.

![Publish step 3 — protection](assets/demo/10-publish-protection.jpg) ![Publish step 4 — review](assets/demo/11-publish-review.jpg)

Step 3 picks the protection framework — the demo uses **Patent Prior Art**
(WIPO / Paris Convention) — and step 4 reviews the record: framework,
visibility, payload, licence, jurisdictions and co-authors, above the Merkle
root and the SHA-256 digest. The fee estimate (network gas, IPFS pinning,
enclave proof) is listed here. The L0 network fee is 0.001 BIG and is paid from
the full wallet file; the EVM rail and its gas model are covered in the
[full-wallet demo](#full-wallet-demo--wallet-file-fees-and-payments).

## Step 4 — Sign and anchor

![Confirm notarization](assets/demo/12-publish-confirm.jpg) ![Wallet unlock](assets/demo/13-wallet-unlock.jpg)

Tick the ownership declaration and confirm: the device asks for its credential
(fingerprint, face or device PIN) to unlock the wallet file, and only an
unlocked key can sign. The record is then written to the ledger; nothing is
anchored before that signature.

## Step 5 — Confirmation and the certificate

![Record submitted](assets/demo/14-record-submitted.jpg) ![Proof certificate](assets/demo/15-certificate.jpg)

The record comes back **submitted** and then **confirmed** with a transaction
hash. **View proof certificate** opens the attestation: certificate ID, signer
DID, IP ID, transaction, block hash and chain height. It can be re-verified on
the ledger at any time — the timestamp proof anyone can check.

## Step 6 — Projects and funding

![Projects](assets/demo/16-projects.jpg) ![Funding](assets/demo/17-funding.jpg)

**Projects** lists what was created from the published record (published and
draft tabs, search by title, hash or tag). **Funding** is the capital-discovery
side: campaigns, the projects backing them and the investor view, all read from
the live projection.

## Step 7 — Profile, subscription and KYC

![Profile](assets/demo/18-profile.jpg) ![Identity verification](assets/demo/19-kyc.jpg)

The profile holds the identity, licence count, L0/L1 order wallet balances and plan.
**Identity verification** starts the KYC flow: a tiered check whose result is a
PII-free on-chain attestation (tier, issuer, expiry, hash), with the personal
data encrypted off-chain. Publishing campaigns, collecting royalties and
executing payouts require the matching tier.

## Full-wallet demo — wallet file, fees and payments

This second demo starts from a **fresh full wallet file** instead of the app's
sign-in identity. It covers the three things the wallet port adds: the wallet
file itself, the network fee, and paying from the two rails of the companion
wallet (`../wallet`) — BIG on Bigt-Ai L0 and ETH/ERC-20 on Ethereum.

Start clean: **Profile → Wallet → Manage Keys → Remove wallet** (or load a
backup), then **Create wallet** so the whole flow is visible. On Android the
registration step already created a wallet, so remove it first for a fresh
walkthrough; on web the wallet is created here with a password. Removing a
wallet deletes the local file; export it first if it holds funds.

With no wallet password, the **exported** full wallet file is plain JSON with
one or more keys (the app still stores it encrypted at rest). With a password it
is the scrypt-encrypted layout from the companion wallet. The plain form is:

```json
{
  "keys": [
    { "address": "1…",  "pubkey": "…", "privateKey": "…", "keyType": "PQ", "role": "bigtangle" },
    { "address": "0x…", "pubkey": "…", "privateKey": "…", "keyType": "EC", "network": "Main", "role": "ethereum" }
  ]
}
```

New wallets are dual-key. A PQ-only wallet can add an Ethereum key later; an
EC-only wallet can add a PQ key. The file is stored encrypted at rest (a random
device key seals it, and an optional wallet password additionally
scrypt-encrypts it). It is only decrypted into memory after the device
credential — and, for a password-protected file, the wallet password — succeeds.
On web a wallet password is required.

### 1. Create the full wallet file

On Android the registration step already created this file; this section is for
a fresh/replacement wallet (and the required flow on web).

**Profile → Wallet → Manage Keys → Create wallet.**

![Wallet file](assets/demo/23-wallet-file.png) ![Wallet keys](assets/demo/24-wallet-keys.png)

The screen shows the primary **BIGT-AI (PQ)** address and the **Ethereum
(EC)** address, plus the key count. From here:

- **Export wallet file** writes `idif-wallet_<address>_<timestamp>.json` and
  opens the share sheet. This is the only backup: it contains every private key.
- **Load wallet file** imports a plain or password-protected wallet JSON; a
  protected file asks for its password. On web the password is required.
- **Import PQ private key** / **Import Ethereum private key** adds a key to the
  current file and replaces the key with the same role. **Add missing key** adds
  the second role to a single-key wallet.
- **Set wallet password** (optional on Android, required on web) scrypt-encrypts
  the stored and exported file; from then on the wallet asks for that password
  when it is unlocked.
- **Lock wallet** clears the decrypted keys from memory. **Unlock with device**
  asks for the OS PIN, fingerprint or face before loading them again; a
  password-protected wallet also asks for its password (**Unlock with
  password**).

![Wallet created](assets/demo/25-wallet-created.png)

A wallet file created here is **not** the same object as the Ed25519 sign-in
identity. The sign-in identity still proves “this device is this IDIF account”;
the wallet file holds the keys that pay fees and sign wallet transfers.

### Balances on L0 and the L1 order chain

**Profile → Wallet** shows the **Available Balance** plus a breakdown:

- **L0 balance** — BIG on the settlement chain, read from the public L0 node.
- **L1 order balance** — BIG and project tokens on the order-match chain
  (`EXPO_PUBLIC_L1_ORDER_URL`).

The headline balance is the sum of the two. Reads are public and use the wallet
file's public keys, so the app does not need the private keys to show a balance;
writes still go through the selected payment rail (L1 order by default, L0 only
when explicitly selected).

### 2. Review the fee before signing

The publish review and payment confirmation always show the fee first. The
models come straight from the wallet app:

| Spend | Fee | Source |
| --- | --- | --- |
| L1 order-match chain (`ordermatch`, IDIF default) | fee-free | `../wallet/expo-app/sources/constants/app.ts` |
| BIG on Bigt-Ai L0 (explicit settlement) | **0.001 BIG** per spend (`TX_FEE_RAW = 1000` raw) | `../wallet/expo-app/sources/lib/txFee.ts` |
| Another token on L0 | transfer is fee-free, but a separate **BIG** fee transaction burns 0.001 BIG | same |
| ETH / EVM native | **gas × maxFee**, paid in ETH | `eth_estimateGas × 1.2` + `eth_feeHistory` |
| ERC-20 (USDT/USDC) | transfer is in the token; gas is still paid in **ETH** | same |

IDIF requests and wallet handoffs default to the **L1 order-match chain**
`ordermatch` (`https://92.5.34.128/l1/`, same config as the wallet app); pick
L0 settlement only when you explicitly need it. For a native ETH send the total
debit is **amount + max fee**; for an ERC-20 send the token amount and the ETH
gas are separate balances. Keep a little BIG for L0 fees and a little ETH for
EVM gas.

### 3. Pay with the wallet (BIG)

Use the wallet file for a pledge, a subscription or a payment request:

1. **Funding → campaign → Pledge** (or **Plans & Billing → subscribe**, or a
   payment request row).
2. Confirm the amount, token and recipient. The fee line shows the 0.001 BIG
   L0 fee.
3. **Unlock with device** — the wallet file is decrypted only after the OS
   credential succeeds.
4. The wallet selects UTXOs, signs `SIGHASH_ALL`, adds the fee and a change
   output, writes the memo, broadcasts and tracks the transfer.
5. The row moves **pending → confirmed** with a transaction reference and
   explorer link. IDIF never holds the funds; a pledge only counts after the
   transfer is verified.

### 4. Pay with Ethereum (EC key)

The Ethereum key is the **same EC secret** already in the wallet file. The
address is `0x` + the last 20 bytes of `keccak256(uncompressed public key)`,
shown with an EIP-55 checksum. The companion wallet provides the EVM rails:

- **Ethereum** screen: ETH + ERC-20 balances (built-in USDT, add-by-contract),
  EIP-681 receive QR (`ethereum:0x…@1`), deposit history.
- **Withdraw**: choose asset → network (Ethereum or Sepolia) → recipient
  (EIP-55 checked) → amount → gas preset (Slow/Standard/Fast) → review sheet
  with full address and fee → sign on device → broadcast → receipt/explorer.
- **Fees**: EIP-1559 with an explicit chain id; no cross-chain replay. Native
  total debit is amount + max fee; token transfers pay gas in ETH.
- **Safety**: the full address is shown on the confirm sheet; list rows are
  truncated; sending to the wallet's own address is rejected.

The two addresses are linkable because they share one EC public key: whoever
holds the wallet file controls both the BIGT-AI and Ethereum funds. Treat the
exported file as the recovery secret.

In the current IDIF Android build, the Ethereum rail is handed to the companion
wallet (or a linked EVM rail); the wallet file supplies the EC key and address,
and the resulting transfer reference is attached to the IDIF payment record.
The BIG rail is the in-app wallet file.

### What to verify

- The wallet file contains **both** roles and exports/imports as one JSON file.
- Lock/unlock clears and reloads the keys. An unprotected native wallet uses only
  the device credential; a password-protected file and the web build ask for the
  wallet password.
- Setting a wallet password protects the stored file and the exported JSON, and
  loading it again asks for that password.
- The wallet screen shows the L0 and L1 order balances separately, and the
  headline balance is their sum.
- An L0 payment shows the 0.001 BIG fee and a change output.
- An ETH payment shows the gas fee in ETH and a receipt/explorer link.
- Re-importing the exported file restores the same two addresses.

## Live verification

The complete journey is covered by the live Playwright suite (no mock backend):

```bash
npm run e2e:live                 # starts dai + L1-SOCIAL, builds the web app, runs all specs
E2E_KEEP_INFRA=1 npm run e2e:live # leave the stack running for inspection
```

It registers a fresh device, creates the wallet, publishes a project, checks
the L0 and L1 order balances, follows the anchor to L1-SOCIAL finality, and
exercises KYC, campaigns, billing, licensing, worklogs, messages and account
export. After the run it deletes the test accounts and their projections, stops
the services and drops the disposable `idif_e2e` / `social_e2e` databases.

L1-SOCIAL can be checked directly:

```bash
curl -s -X POST http://127.0.0.1:10091/getChainNumber \
  -H 'content-type: application/json' -d '{}'
curl -s -X POST http://127.0.0.1:10091/getValidators \
  -H 'content-type: application/json' -d '{}'
```

## Features outside the AQUA-1 path

The walkthrough above is the shortest proof that the ledger works. The same
build also ships the social, collaboration, safety and account layers below.
They use the same signed-record model; only the listed stubs and flags differ.

### Home, Discover and the feed

**Home** switches between two modes:

- **Dashboard** — the identity summary: projects, tasks, campaigns, balance,
  featured project, matches and recent activity. This is what Step 2 shows.
- **Discover** — the social feed. It has **For you** and **Following** tabs, a
  composer (text up to 5,000 characters, an image attachment and an optional link
  to a protected idea), follow/unfollow, and a per-post menu with **report**,
  **block** and content-warning review. The feed reads the live feed service and
  filters authors on your block list.

The post menu's **Message** action is a placeholder until encrypted DMs ship; it
does not open a conversation yet.

### Search and Ask IDIF

Global search opens from the home header. It searches **All / Ideas / Projects /
People / Campaigns**, keeps recent searches and deep-links people to their public
profile.

**Ask IDIF** in the same screen takes a free-text question, answers from the
projected ledger with a source list, and can prepare a draft (for example a
campaign story or IP registration). Drafts and tool proposals are never applied
automatically: you review, then **use** or **discard** them, which prefills the
publish or campaign wizard. Settings → Privacy keeps the AI activity log.
In this build the assistant is a deterministic local implementation (no remote
model call).

### Matches and people

**Matches** (`Profile → Matches`, and the home section) ranks recommended people,
projects and campaigns with a score and reasons (skills, interests, activity,
ending soon). Premium matching is plan-gated. Recommendations are computed
locally from the projection; there is no server-side matcher yet.

**People** opens the directory; a person page shows their public profile, public
projects, follow state, block action and a link to a shared proof certificate.

### Collaboration

**Applications.** A project you do not own shows **Apply to join this project** on
the overview. The application carries a pitch and an optional rate expectation
and is anchored as `social.project-application`.

**Invitations.** Team → **Invite collaborator** accepts a DID, username or e-mail
address and an access role (Owner, Maintainer, Contributor, Viewer). A live invite
needs a `did:key:…`; accept or decline it from **Notifications**.

**Team.** The project **Team** tab shows the roster, roles and logged hours,
suggested people, the invite action, the secure workspace and **Pay
collaborators**.

**Tasks.** The home task counter opens the dai board: create a task and mark it
done; each change is a signed `social.dai-task`.

**Worklog and payouts.** The standalone `/worklog` screen (deep link) and the
secure-workspace **End session & record worklog** action both write
`social.worklog` against the selected project. The owner pays selected unsettled
worklogs from **Team → Contributor Compensation** (`social.payout`); a payout
stays pending until the indexer's reconciliation confirms the transfer.

**Project chat.** `/messages` (deep link) lists signed project group chats from
`social.message` and lets members post. Direct messages are deliberately
read-only until encrypted DM/MLS chat is enabled.

**Files.** **Profile → Files** is the vault: folders, upload, storage quota,
search/filter/sort, rename, download, copy link, delete and a chain status per
file. A project's **Files** tab is a shortcut into the same vault.

**Ledger.** `/ledger` (deep link) lists the append-only signed records and can
**rebuild** the projection from them, showing confirmed, pending and rejected
entries side by side.

### Funding and billing lifecycle

**Campaign creation** is a four-step wizard: **Basics** (project, title, model),
**Goals** (target, duration, destination address), **Story** (at least 50
characters, optional cover) and **Milestones**. The reward model creates a normal
campaign; `public-equity` and `private-equity` are shown only when
`EXPO_PUBLIC_EQUITY_CAMPAIGNS=1`, and equity campaigns require KYC before they can
be created.

**Campaign detail** has **About / Milestones / Updates / Backers** tabs. The
creator can post an update (`social.campaign-update`), submit a milestone with
evidence (`social.campaign-milestone`) and open **Funds received**; backers have a
supporters screen. Equity campaigns show the token ID and approval state, block
funding until the order-chain token is approved, show the equity-unit estimate,
require accredited KYC and a risk acknowledgement, and can mask the backer on the
public list.

**Subscriptions, invoices and payment requests.** **Profile → Plans & Billing**
shows the current plan, monthly/yearly plan cards, invoices, renewal state and
payment requests (create, pay, cancel, QR). Subscriptions activate through the
same settlement handoff as pledges. In the Android release
`EXPO_PUBLIC_PLAN_PURCHASE_MODE=none`, so prices and purchase buttons are hidden
until Play Billing ships.

### Safety, legal and account

**Safety.** Posts expose report reasons (spam, harassment, illegal, stolen,
impersonation, other); posts and person pages support block/unblock, and
Settings holds the blocked-users list. The composer shows a content-warning
review before publishing, and removed content shows a placeholder. The
moderation queue is developer-only.

**Legal.** Terms, privacy, guidelines, risk disclosure and open-source licences
live under **Profile → Settings** and **Profile → Help**. A consent-version change
shows the **Updated terms** gate; equity pledges require the risk
acknowledgement sheet.

**Profile.** **Edit profile** anchors a newer `social.profile` (name, role,
skills, experience, interests). **Security & Keys** controls Smart ID/biometric
unlock and the auto-lock timer. **Settings** also holds language, technical-details
and escrow-preview toggles, network/payment-rail information, blocked users and
the AI activity log.

**Data controls.** **Export my data** writes a user-scoped JSON file after device
authentication (counts and records, no private keys). **Delete account** checks
for active campaigns, pending payouts, an active subscription and project
ownership, requires typing `DELETE`, then removes local data and signs out.

### Platform and operations

- **Updates** — the APK channel self-updates and can check manually from
  Settings; Play-distributed builds never self-update.
- **Remote gates** — `EXPO_PUBLIC_CONFIG_URL` can force maintenance or a minimum
  version (update-required screen); the offline banner warns that ledger
  anchoring is disabled while the network is down.
- **Push** — the app registers a signed device token per DID; delivery still
  depends on the backend push configuration.
- **Observability** — crash reports post to `EXPO_PUBLIC_CRASH_REPORT_URL`.

### Feature state in this build

| State | Features |
| --- | --- |
| **Live** | Feed, search, people, applications, invites, tasks, worklog, group chat, files, campaigns/updates/milestones, billing/payment requests, KYC, data export/deletion |
| **Local implementation** | Ask IDIF assistant, match recommendations |
| **Flagged** | Equity campaigns (`EXPO_PUBLIC_EQUITY_CAMPAIGNS=1`, `IDIF_EQUITY_MINTING=1`) |
| **Stub / not wired** | Play Billing, encrypted DM/MLS, Space ACL + encrypted item envelopes |
| **Deep link only** | `/worklog`, `/messages`, `/ledger`, `/application`, `/find-projects` |

## Help and the in-app guide

![Help & support](assets/demo/20-help.jpg) ![In-app demo guide](assets/demo/21-guide.jpg) ![Guide PDF](assets/demo/22-guide-pdf.jpg)

**Profile → Help** carries the FAQ, the support contact, the PDF download and
the **IDIF demo guide**: the AQUA-1 walkthrough plus the full-wallet demo, each
row deep-linking to the screen it describes and ending with the current
live-status note. The PDF is regenerated from this markdown after a guide
change.

## Live status of this demo

The validated live path is onboarding → device-key sign-in → publish/protect →
`social.ip-register` + group/project → projection → dashboard/projects/
certificate. Feed, applications, tasks, project chat, files and the campaign /
billing projections read and write live. Wallet-file creation, export/import,
the optional wallet password and device-credential unlock are live. Accepted
records are anchored to L1-SOCIAL (deployed from `../blockchain`) by an
asynchronous relay with automatic retries. Campaign discovery, detail and
pledges read live. Identity verification is live through the KYC service (dev
uses the deterministic stub provider). Remaining gaps:

- **Space ACL / encrypted item** — the secure workspace seals a session and can
  record a worklog, but the real `space/access` ACL and encrypted item envelopes
  are not wired. The in-app guide's ACL step describes the intended flow, not
  the current one.
- **Worklog → verified payout** — the standalone worklog screen and the
  secure-workspace session both select a real project and read the payout amount
  from the form; the payout is still recorded with `settlementVerified: false`
  until the indexer's reconciliation confirms the transfer.
- **Local-only intelligence** — Ask IDIF is a deterministic local assistant and
  matching is computed from the local projection; there is no remote model or
  server-side matcher yet.
- **Campaign creation** — plan-gated in live mode; a fresh identity is `FREE`,
  so seed or subscribe a plan (or demo with a subscribed key).
- **BIG / ETH payment handoff** — the wallet file (PQ + EC) and its unlock are
  live. The pledge screen now asks for the wallet's actual transaction ID,
  verifies that transfer on chain, and anchors the pledge with it; the pledge
  stays pending until the indexer's reconciliation confirms amount/recipient.
  Subscriptions still hand the transfer to the companion wallet, and the
  Ethereum rail lives there.
- **Equity tokens:** equity campaigns create the campaign first, then mint one
  fixed-supply token on L1 order through the KYC-gated issuer service. The
  owner signs the exact terms under a dedicated proof domain, the issuer
  transaction digest is persisted before submission, the order-chain domain key
  validates that exact proposal before co-signing, campaign terms are immutable
  after issuance, and confirmed tokens are verified from their creation block.
  Funding stays closed until approval; delivered shares are tracked per backer
  so later transfers do not reappear as pending. Enable with
  `EXPO_PUBLIC_EQUITY_CAMPAIGNS=1` and `IDIF_EQUITY_MINTING=1`.
- **Still unimplemented:** encrypted Space ACLs/items, encrypted DM/MLS chat,
  and Play Billing. Signed project group chat and native push **registration**
  are wired; push delivery depends on the backend configuration. Group chat is
  reachable by deep link (`/messages`); add a navigation entry before presenting
  it as a tab-level feature. Remote maintenance/config gates already ship through
  `EXPO_PUBLIC_CONFIG_URL`.
