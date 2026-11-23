# IDIF demo guide — AQUA-1 “AquaLoop”

IDIF is the on-chain layer for **ideas, projects, crowdfunding and licensing**.
This guide walks the reference demo — **AQUA-1 “AquaLoop”**, a solid-desiccant
atmospheric water harvester — from a registered idea to a funded, licensed
product, using the Android client against the **live** backend. Every step is a
signed `social.*` record on the chain; the pages you see are rebuildable
projections, never the source of truth. There is no mock mode in a demo build.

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

One install holds one wallet key, so a full demo uses one device per actor (or a
reset between roles). Each role only touches the screens it needs:

| Role | What they do in the app |
| --- | --- |
| **Inventor / owner** — Dr. Ada Okoye | Creates the wallet key, publishes the idea, signs the anchor, grants licences, opens the project and the campaign, reviews logged hours and approves the payout. |
| **Engineer / collaborator** — Ben Iro | Accepts the project invitation, opens the shared workspace, adds the specification and CAD files, and logs hours against the project. |
| **Investor / backer** — Talia Osei | Discovers the campaign under **Funding**, opens the pitch, pledges a transfer and follows the milestone progress. |
| **Manufacturer / licensee** — NimbusWorks GmbH | Receives the licence on the claim, sees it under **My licences** and reads the sealed files it covers. |

**Inventor / owner.** Profile → **Publish** (payload, details, protection,
review) → sign with the device credential → **View proof certificate**. Then
**Projects → New Project** for the prototype, **Funding → My campaigns** for the
raise, and **Profile → My Intellectual Property** to grant a licence
(`social.ip-license`) or transfer ownership (`social.ip-transfer`).

**Engineer / collaborator.** Open the invitation, accept it, then use the
project workspace: **Projects → AquaLoop → Files** to add the spec, and **Team →
Log hours** to post a `social.worklog`. The owner sees it and records the
payout; the worklog is marked settled only after the indexer verifies the
transfer.

**Investor / backer.** **Funding** → filter/search → open the AquaLoop campaign →
**Pledge**. Enter the amount and confirm the wallet transfer; the pledge is
shown as pending until the transfer is verified, then counts toward the goal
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
enclave proof) is listed here.

## Step 4 — Sign and anchor

![Confirm notarization](assets/demo/12-publish-confirm.jpg) ![Wallet unlock](assets/demo/13-wallet-unlock.jpg)

Tick the ownership declaration and confirm: the device asks for its credential
(fingerprint, face or device PIN) to unlock the wallet key, and only an unlocked
key can sign. The record is then written to the ledger; nothing is anchored
before that signature.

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

## Help and the in-app guide

![Help & support](assets/demo/20-help.jpg) ![In-app demo guide](assets/demo/21-guide.jpg)

**Profile → Help** carries the FAQ, the support contact, the PDF download and
the **IDIF demo guide**: the same seven live steps as this PDF, each row
deep-linking to the screen it describes and ending with the current live-status
note.

## Live status of this demo

The validated live path is onboarding → device-key sign-in → publish/protect →
`social.ip-register` + group/project → projection → dashboard/projects/
certificate. Campaign discovery, detail and pledges read live. Three steps of
the original web demo still need work before the mobile app covers them
end-to-end:

- **Space ACL / encrypted item** — the `Space` screen is still a workspace mock;
  the real `space/access` + encrypted envelope flow is not wired.
- **Worklog → verified payout** — the worklog screen is a design stub and the
  payout flow hardcodes a project/txRef; the indexer-verified non-custodial
  path is not wired.
- **Campaign creation** — plan-gated in live mode; a fresh identity is `FREE`,
  so seed or subscribe a plan (or demo with a subscribed key).
