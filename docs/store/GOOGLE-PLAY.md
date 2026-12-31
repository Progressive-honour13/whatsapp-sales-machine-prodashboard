# Google Play: readiness

Checked against Google's pages on 31 December 2026. Nothing was submitted, bought or approved.

State: the website side is ready. The Android file does not exist yet. It needs a final name, a final web address and a developer account.

## The right way

Use a Trusted Web Activity: a small Android app that shows the real website in full screen. One program serves the website and the app, and a new website version reaches both. A separate Android program would cost far more and add nothing that customers need today.

## Done in the program

- Installable website: manifest, icons for round and square shapes, short cuts and pictures
- A clear page without internet. No customer data is kept on the phone for this
- /.well-known/assetlinks.json proves that app and website belong together. Set WSM_ANDROID_PACKAGE and WSM_ANDROID_SHA256 after the key exists
- Inside the app nothing can be bought, and prices are hidden. The start address /app?app=android switches this on
- Account deletion in the app and on a public page
- Pages fit from 320 pixels wide, with a menu at the bottom of a phone

## Google's rules that matter here

| Rule | What it means for WSM Pro |
|---|---|
| New apps must target Android 16, API level 36 | Set it when the Android file is built |
| Digital plans sold in the app must use Google's own payment | Nothing is sold in the app. Google allows apps that only use what was bought elsewhere, but the app may not lead people to another payment |
| New personal developer accounts need a closed test: 12 testers for 14 days without a break | Plan two to three weeks, or use an account of a registered business, which needs a D-U-N-S number |
| Account deletion inside the app and on the web | Both exist |
| Registration costs 25 US dollars once | Not paid. Needs your approval |

## Risk: name and icon

The icon shows WhatsApp's green telephone bubble, and the name begins with WhatsApp. Both belong to Meta. A store can refuse the app for this. Decide the name and a new icon before anything is submitted.

## Data safety form: answers

| Question | Answer |
|---|---|
| Is data collected? | Yes |
| Personal information | Name, email address, and phone number of the business. To run the account |
| Financial information | Record of purchases made on the website. No card numbers |
| Messages, photos, location, contacts of the phone | Not read from the phone. A person can choose a contacts file to import |
| Records of the business's own customers | Kept for the business |
| App activity | Actions in the workspace, as a safety record |
| Is data shared with others? | No sale and no advertising. Service companies process it for us |
| Encrypted on the way? | Yes |
| Can people ask for deletion? | Yes, in the app and on the web |

Camera, microphone, location and notifications: not used. Ask for no permission.

## Steps

1. Decide name, icon and web address
2. Approve the payment and open the developer account
3. Put the package name in twa-manifest.json and build with Google's free Bubblewrap tool: bubblewrap init, then bubblewrap build
4. Keep the signing key in two safe places. Without it the app can never be updated
5. Turn on Play App Signing. Copy its SHA-256 fingerprint to WSM_ANDROID_SHA256
6. Upload to internal testing. The address bar must not be visible
7. Fill in the listing, data safety, content rating and app access. Give Google a test account with invented records
8. Run the closed test, then apply for production

## Test list before submission

- [ ] Sign in, close the app, open it again: still signed in
- [ ] Reset the password: the link in the email opens and works
- [ ] Turn the internet off: the offline page appears
- [ ] Import a contacts file, download an export
- [ ] Back button leaves a page, not the app
- [ ] No price and no payment page can be reached
- [ ] Close the account
- [ ] Android 10, 13 and 16, one small and one large screen
