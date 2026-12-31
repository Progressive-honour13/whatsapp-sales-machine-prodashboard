# Apple App Store: readiness

Checked against Apple's review guidelines on 31 December 2026. Nothing was submitted, bought or approved.

State: not ready. The present website, put into an app without changes, would probably be refused.

## Why

Guideline 4.2 says that an app must offer more than a repackaged website. An iPhone app of WSM Pro needs real iPhone features and needs its own small project on a Mac.

| Guideline | Situation |
|---|---|
| 4.2 Minimum functionality | Needs work: see below |
| 3.1.1 and 3.1.3(b) Payment | An app may open plans bought elsewhere only if the same plans can also be bought through Apple. This means adding Apple's In-App Purchase. Apple keeps a share |
| 3.1.3(c) Enterprise | An exception for services sold directly to organisations for their staff. WSM Pro is also sold to single people, so it does not fit safely |
| 5.1.1(v) Account deletion | Ready |
| 4.8 Sign in with Apple | Not needed. WSM Pro uses only its own accounts |
| 4.1(c) and 2.3.7 Name and icon | Problem: the name and icon use WhatsApp's brand |

## Work needed for an iPhone and iPad app

1. A small app around the website, made with Capacitor, which is free
2. At least three iPhone features: notifications for due follow-ups, choosing a customer from the phone's contacts, and unlocking with Face ID
3. Apple's In-App Purchase for each plan, and the server side that confirms it
4. Name and icon without WhatsApp's brand
5. A Mac with Xcode, or a rented one
6. Apple Developer Program membership, paid every year. Needs your approval

## Already usable today, without the store

On an iPhone or iPad, open the website in Safari, press Share and then "Add to Home Screen". It opens in full screen with its own icon.

## Ready for the submission

- /.well-known/apple-app-site-association for links that open the app. Set WSM_APPLE_APP_ID later
- Pictures for iPhone 6.9 inch and iPad 13 inch
- Texts in LISTING.md
- Privacy answers: the same facts as in GOOGLE-PLAY.md. "Data used to track you": none

## Not tested

A real iPhone and iPad, VoiceOver and Safari. The program was tested in Chrome, and partly in WebKitGTK, which is related to Safari but not the same.

## Recommendation

Publish the website first, then Google Play. Start the iPhone app when paying customers ask for it.
