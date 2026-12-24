# Google Play answers for GO KAKUMA

Package: `com.gokakuma.app` · Privacy policy: https://www.gokakuma.org/privacy · Account deletion: https://www.gokakuma.org/delete-account · Contact: Gokakuma12@gmail.com

Review these against the app before submitting. They describe the app as of Terms version 2026-12-24.

## Store listing
- **App name:** GO KAKUMA
- **Short description:** Request a boda boda in Kakuma, offer your fare and share your trip.
- **Category:** Maps & Navigation (or Auto & Vehicles)
- **Contact email:** Gokakuma12@gmail.com · **Website:** https://www.gokakuma.org

## App content
- **Privacy policy URL:** https://www.gokakuma.org/privacy
- **Ads:** No ads.
- **Target audience:** 18 and over.
- **App access:** Needs login. Give reviewers a test passenger account and a test approved rider account (create them and write the details in the "App access" box).
- **Account deletion:** In-app (Profile → Delete my account) and web https://www.gokakuma.org/delete-account.
- **Permissions:** location (foreground only). There is no background location. Photos are used only when the user chooses a profile photo.
- **Government / financial / health apps:** No.

## Data safety form
Data is encrypted in transit: **Yes**. Users can request deletion: **Yes**. Data is **not sold**.

| Data type | Collected | Shared | Purpose | Optional |
|---|---|---|---|---|
| Approximate location | Yes | Yes (with other app users on a trip) | App functionality | No (can type pickup instead) |
| Precise location | Yes | Yes (with other app users on a trip) | App functionality | No (can type pickup instead) |
| Name | Yes | Yes (with other users on a trip) | App functionality, account management | No |
| Email address | Yes | No | Account management | No |
| Phone number | Yes | No | App functionality, account management | Yes for trusted contact |
| User IDs | Yes | No | Account management | No |
| Photos | Yes (profile photo; rider ID and licence photos) | Profile photo shared with trip partner | App functionality, account management | Yes for profile photo |
| Other personal info (ID document type, plate number) | Yes (riders) | No | Account management, safety | No for riders |
| App interactions (trip history, ratings) | Yes | Shared with trip partner | App functionality | No |
| Other user-generated content (safety reports/SOS) | Yes | No | Safety | Yes |

"Shared" in Google's form means transferred to a third party. Data given to other users of the app to run a trip is usually not counted as "sharing"; service providers (Google Firebase, Vercel) are processors and are also not counted. If you are unsure, answer conservatively and keep the privacy policy as the source of truth.

## Content rating questionnaire
Social features: users can interact and share their location with each other (during a trip). No user-generated public content, no gambling, no violence.

## Before you submit
1. Publish `firestore.rules` in the Firebase console.
2. Enable Firebase Storage (needs the Blaze plan) only if you want riders to upload ID and licence photos, then add Storage security rules so only the owner and admins can read them.
3. Create at least one admin user (`role: "admin"` in Firestore) to approve riders.
4. Install the test build on a phone and test: sign-up with the Terms tick box, going online as a rider, requesting a ride, deleting a test account.
