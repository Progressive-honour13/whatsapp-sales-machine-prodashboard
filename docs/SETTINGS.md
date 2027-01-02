# Settings of WSM Pro

Every name that the program reads, checked in the code of version 0.27.3 on 2 January 2027. No value is written here.

| Name | What for | Needed | On staging | Checked | Cost |
|---|---|---|---|---|---|
| NODE_VERSION | Node version on Render | required on staging | yes | yes | free |
| STAGING_ACCESS_CODE | Opens the owner's test desk. Staging only | required on staging | yes | yes | free |
| WSM_HMAC_SECRET | Signs every email request. Older name: MAIL_RELAY_SECRET | needed for real email | yes | works with real email | free |
| MAIL_RELAY_URL | Address of the Google script, ends in /exec | needed for real email | yes | works with real email | free |
| CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_AI_TOKEN | AI drafts with the free daily amount of Cloudflare Workers AI | needed for AI drafts | not yet | simulated | free |
| CLOUDFLARE_AI_MODEL | Another model of Cloudflare. Preset: Mistral Small 3.1 24B | leave out | no | simulated | free |
| LLM7_ENABLED, LLM7_API_KEY, LLM7_MODEL, LLM7_BASE_URL, LLM7_ALLOW_UNAUTHENTICATED | Earlier AI service. Off unless LLM7_ENABLED is true. Staging no longer reads it | leave out | key still there, unused. You may delete it | the real service asks for a paid balance | paid |
| AI_PRIMARY_PROVIDER, AI_PROVIDER_ORDER | Which AI service answers first | optional | no | presets tested | free |
| DEEPSEEK_API_KEY, DEEPSEEK_MODEL | Second AI service | optional | no | simulated | paid |
| TINYFISH_API_KEY | Web search and page reading | optional | yes | real search and page reading work | free with account |
| VOICE_PROVIDER | Switches an outside voice service on. Empty: the free voice of each device | leave out | no | yes | free |
| ELEVENLABS_API_KEY, ELEVENLABS_VOICE_ID, ELEVENLABS_MODEL_ID | Voice | optional | no | no | free plan for private use only, paid for business |
| PAYSTACK_SECRET_KEY | Real payments. Staging refuses to start with it | live only, later | no | refusal tested | fee for each payment |
| PAYSTACK_TEST_KEY | Paystack's own test system. Staging only, starts with sk_test_ | optional | no | no | free |
| WSM_CHECKOUT_ENABLED | Opens the checkout. Staging sets it itself, with simulated payments | live: leave out | set by the program | yes | - |
| WSM_LIFETIME_ON_SALE | Set to false, it takes Lifetime PRO off sale. Otherwise it is sold at the price in the database | leave out | no | tested | - |
| META_APP_SECRET | Checks notices from WhatsApp. Staging makes its own | live, for WhatsApp | set by the program | false notices refused | Meta account |
| WHATSAPP_VERIFY_TOKEN | Word that Meta repeats once when the address is registered | live, for WhatsApp | set by the program | wrong word refused | Meta account |
| WSM_CHANNEL_KEY | Encrypts each business's own WhatsApp token | live, for WhatsApp | set by the program | simulated | free |
| WSM_WHATSAPP_SENDING_ENABLED | Switch for sending | leave out | off | closed, tested | messages can cost money |
| WHATSAPP_GRAPH_VERSION | Version of Meta's interface. Preset v25.0 | optional | no | no | - |
| SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY | Database and sign-in of the live service | required on live | set by the program to its own database. A real one is refused | yes | free plan |
| APP_ORIGIN | Public address of the website | required on live | set by the program | yes | - |
| WSM_PLATFORM_ADMIN_USER_IDS | Who may open /admin | required on live | set by the program | yes | - |
| NODE_ENV, PORT | Run mode and port | required on live, Render gives PORT | set by the program | yes | - |
| STAGING_ORIGIN, RENDER_EXTERNAL_URL | Address of staging. Render gives the second one | Render gives it | yes | yes | - |
| WSM_ADS_ENABLED | Advertising space | leave out | set by the program | yes | - |
| RESEND_API_KEY, MAIL_FROM, MAIL_REPLY_TO, RESEND_WEBHOOK_SECRET | Another email service, needs an own domain | optional | no. Staging refuses a key | no | free plan, domain costs money |
| WSM_SITE_INDEXING, GOOGLE_SITE_VERIFICATION, BING_SITE_VERIFICATION | Listing in search engines | optional, later | no | no | free |
| WSM_ANDROID_PACKAGE, WSM_ANDROID_SHA256, WSM_APPLE_APP_ID | Links into phone apps | optional, later | no | no | store accounts cost money |

Never set WSM_TEST_MODE on the live service. WSM_TEST_FOLDER, WSM_MAIL_EVERY_MS and WSM_COUNT_FLUSH_MS are for tests only.
