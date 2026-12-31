# Search engines and directories

State: ready in the program. Search engines cannot find anything yet, because the new website is not live and WSM_ALLOW_INDEXING is off.

## In the program

- A title and description for each page, and one main address for each page
- Facts for search engines: organisation, courses, course pages, questions, articles and bread crumbs
- /sitemap.xml with all public pages, and /robots.txt that keeps the private parts out
- Picture and text for shared links
- Private pages, search results and empty pages ask not to be listed
- Settings for proof of ownership: GOOGLE_SITE_VERIFICATION and BING_SITE_VERIFICATION

## After the release, in this order

1. Decide the web address. Moving later loses time in search
2. Set APP_ORIGIN to that address and WSM_ALLOW_INDEXING to true in Render
3. Google Search Console: add the address, choose the HTML tag, put its content in GOOGLE_SITE_VERIFICATION, press Verify, then send sitemap.xml. Free
4. Bing Webmaster Tools: import from Google Search Console. Free. Yahoo and DuckDuckGo use much of Bing's results
5. Check the home page and one course page with Google's Rich Results Test
6. After two weeks, read the report on pages and correct what it names

## Directories

Submit only after the website is live and a stranger can register. Say only what works.

| Where | When |
|---|---|
| Google Business Profile | Only if customers can visit, or you visit them |
| Product Hunt | After ten real users have used it for two weeks |
| G2, Capterra, SourceForge | After the first real customers. Never write reviews yourself |
| AlternativeTo, SaaSHub | At launch |
