# IDIF demo guide — AQUA-1 “AquaLoop” + full-wallet demo

IDIF is the on-chain layer for **ideas, projects, crowdfunding and licensing**.
This guide walks the reference demo — **AQUA-1 “AquaLoop”**, a solid-desiccant
atmospheric water harvester — from a registered idea to a funded, licensed
product, using the Android client against the **live** backend. Every step is a
signed `social.*` record on the chain; the pages you see are rebuildable
projections, never the source of truth. There is no mock mode in a demo build.

It also includes a second, **wallet-first demo** for the full wallet file
(post-quantum + Ethereum keys), network fees and payments — the flow adapted
from the companion wallet app (`../wallet`). See
[Full-wallet demo](#full-wallet-demo--wallet-file-fees-and-payments).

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
post-quantum Bigtangle key plus an Ethereum EC key). A full demo uses one device
per actor (or a reset between roles). Each role only touches the screens it
needs:

| Role | What they do in the app |
| --- | --- |
| **Inventor / owner** — Dr. Ada Okoye | Creates the sign-in key and the full wallet file, publishes the idea, signs the anchor, grants licences, opens the project and the campaign, reviews logged hours and approves the payout. |
| **Engineer / collaborator** — Ben Iro | Accepts the project invitation, opens the shared workspace, adds the specification and CAD files, and logs hours against the project. |
| **Investor / backer** — Talia Osei | Discovers the campaign under **Funding**, opens the pitch, pledges a transfer and follows the milestone progress. Pays with BIG from the wallet file or with ETH/ERC-20 on Ethereum. |
| **Manufacturer / licensee** — NimbusWorks GmbH | Receives the licence on the claim, sees it under **My licences** and reads the sealed files it covers. |

**Inventor / owner.** Create the sign-in key and the full wallet file
(**Profile → Wallet → Manage Keys**). Then **Profile → Publish** (payload,
details, protection, review) → sign with the device credential → **View proof
certificate**. Then **Projects → New Project** for the prototype, **Funding →
My campaigns** for the raise, and **Profile → My Intellectual Property** to
grant a licence (`social.ip-license`) or transfer ownership
(`social.ip-transfer`).

**Engineer / collaborator.** Open the invitation, accept it, then use the
project workspace: **Projects → AquaLoop → Files** to add the spec, and **Team →
Log hours** to post a `social.worklog`. The owner sees it and records the
payout; the worklog is marked settled only after the indexer verifies the
transfer.

**Investor / backer.** **Funding** → filter/search → open the AquaLoop campaign →
**Pledge**. Enter the amount and confirm the wallet transfer; pay from the
full wallet file in BIG, or use the Ethereum (EC) rail for ETH/USDT. The pledge
is shown as pending until the transfer is verified, then counts toward the goal
and the milestone bar.

**Manufacturer / licensee.** Nothing to create: open the claim from the shared
link, and the granted licence appears under **Profile → My licences** with its
scope. The sealed files are downloadable through the licence; the underlying
record stays private and zero-knowledge.


## Before you start

The demo runs against the **live** IDIF backend — there is no mock mode in a
demo build. You need the signed app and an invite (or the public install link);
operators running their own stack find the endpoints and build flags in
`BACKEND_INTEGRATION.md`.

## Install the Android client

![Welcome carousel](assets/demo/01-welcome.jpg) ![Language sheet](assets/demo/02-language.jpg)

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
payments. AQUA-1 only needs the sign-in key; the
[full-wallet demo](#full-wallet-demo--wallet-file-fees-and-payments) creates the
PQ + EC wallet file and pays with BIG or Ethereum.

## Step 2 — The dashboard

![Confirm the wallet key](assets/demo/06-confirm.jpg) ![Live dashboard](assets/demo/07-dashboard.jpg)

The confirm step shows the profile and the new wallet key, then opens the
**dashboard** — the projection of everything the ledger knows about this
identity: projects, ideas, tasks, campaigns, the wallet balance and the current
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

The profile holds the identity, licence count, wallet balance and plan.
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
backup), then **Create wallet** so the whole flow is visible. Removing a wallet
deletes the local file; export it first if it holds funds.

The **exported** full wallet file is plain JSON with one or more keys (the app
stores it encrypted at rest):

```json
{
  "keys": [
    { "address": "1…",  "pubkey": "…", "privateKey": "…", "keyType": "PQ", "role": "bigtangle" },
    { "address": "0x…", "pubkey": "…", "privateKey": "…", "keyType": "EC", "network": "Main", "role": "ethereum" }
  ]
}
```

New wallets are dual-key. A PQ-only wallet can add an Ethereum key later; an
EC-only wallet can add a PQ key. The file is stored encrypted at rest and is
only decrypted into memory after the device credential succeeds.

### 1. Create the full wallet file

**Profile → Wallet → Manage Keys → Create wallet.**

![Wallet file](assets/demo/23-wallet-file.png) ![Wallet keys](assets/demo/24-wallet-keys.png)

The screen shows the primary **Bigtangle (PQ)** address and the **Ethereum
(EC)** address, plus the key count. From here:

- **Export wallet file** writes `idif-wallet_<address>_<timestamp>.json` and
  opens the share sheet. This is the only backup: it contains every private key.
- **Load wallet file** imports a plain wallet JSON (password-protected files
  from the legacy wallet are rejected — this build has no master vault
  password).
- **Import PQ private key** / **Import Ethereum private key** adds a key to the
  current file and replaces the key with the same role.
- **Lock wallet** clears the decrypted keys from memory. **Unlock with device**
  asks for the OS PIN, fingerprint or face before loading them again.

![Wallet created](assets/demo/25-wallet-created.png)

A wallet file created here is **not** the same object as the Ed25519 sign-in
identity. The sign-in identity still proves “this device is this IDIF account”;
the wallet file holds the keys that pay fees and sign wallet transfers.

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
holds the wallet file controls both the Bigtangle and Ethereum funds. Treat the
exported file as the recovery secret.

In the current IDIF Android build, the Ethereum rail is handed to the companion
wallet (or a linked EVM rail); the wallet file supplies the EC key and address,
and the resulting transfer reference is attached to the IDIF payment record.
The BIG rail is the in-app wallet file.

### What to verify

- The wallet file contains **both** roles and exports/imports as one JSON file.
- Lock/unlock clears and reloads the keys; no password prompt appears.
- An L0 payment shows the 0.001 BIG fee and a change output.
- An ETH payment shows the gas fee in ETH and a receipt/explorer link.
- Re-importing the exported file restores the same two addresses.



## Help and the in-app guide

![Help & support](assets/demo/20-help.jpg) ![In-app demo guide](assets/demo/21-guide.jpg)

**Profile → Help** carries the FAQ, the support contact, the PDF download and
the **IDIF demo guide**: the AQUA-1 walkthrough plus the full-wallet demo, each
row deep-linking to the screen it describes and ending with the current
live-status note. The PDF is regenerated from this markdown after a guide
change.

## Live status of this demo

The validated live path is onboarding → device-key sign-in → publish/protect →
`social.ip-register` + group/project → projection → dashboard/projects/
certificate. Wallet-file creation, export/import and device-credential unlock
are live. Accepted records are anchored to L1-SOCIAL (deployed from
`../blockchain`) by an asynchronous relay with automatic retries. Campaign
discovery, detail and pledges read live. Identity verification is live through
the KYC service (dev uses the deterministic stub provider). Remaining gaps:

- **Space ACL / encrypted item** — the `Space` screen is still a workspace mock;
  the real `space/access` + encrypted envelope flow is not wired.
- **Worklog → verified payout** — the worklog screen now selects a real project
  and reads the payout amount from the form; the payout is still recorded with
  `settlementVerified: false` until the indexer's reconciliation confirms the
  transfer.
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
  and Play Billing. On-chain project chat and native push registration/sending
  are wired. Remote maintenance/config gates already ship through
  `EXPO_PUBLIC_CONFIG_URL`.
