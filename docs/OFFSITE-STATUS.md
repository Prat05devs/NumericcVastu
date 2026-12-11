# Off-site profiles: status

What happens outside the website matters as much as the website itself. Google and AI assistants check that the name, address, phone and website match everywhere, and they trust reviews and listings on other sites more than anything on numericcvaastu.com.

Use the same details everywhere:

- **Name:** Adarshh Panndey (business: NumericcVaastu)
- **Address:** exactly as on the Google Business Profile. Confirm the spelling of "Creative Hight Apartment" first (OWNER-QUESTIONS B3).
- **Phone:** +91 98701 97315
- **Website:** https://www.numericcvaastu.com
- **Consultation count:** one number everywhere (OWNER-QUESTIONS B9)

Nothing below has been checked or completed yet. When you finish a row, change **Status** to "Done", add the date and paste the link.

| Action | Owner | Status | Date | Link |
|---|---|---|---|---|
| Google Business Profile: check the name, address, phone, hours and categories (Numerologist, Vastu consultant); set the website to https://www.numericcvaastu.com | Adarshh / team | Not started | | https://share.google/3UZ673B6qO3Dah6Vj |
| Google review link: copy the "Ask for reviews" link (g.page/r/…/review) and send it to the developer for `reviewUrl` in `src/data/contact.js` | Adarshh / team | Not started | | |
| Google Search Console: verify `numericcvaastu.com` as a Domain property; submit `https://www.numericcvaastu.com/sitemap.xml` | Developer | Not started | | |
| Bing Webmaster Tools: add the site (it can import from Search Console); submit the sitemap. Bing also feeds ChatGPT search and Copilot | Developer | Not started | | |
| Bing Places for Business: claim the listing (it can import from Google Business Profile) | Adarshh / team | Not started | | |
| Apple Business Connect: claim the place card for Apple Maps and Siri | Adarshh / team | Not started | | |
| Justdial: claim or correct the listing (name, address, phone, website) | Adarshh / team | Not started | | |
| Sulekha: claim or correct the listing | Adarshh / team | Not started | | |
| IndiaMART: list or correct the business profile, mainly for the crystal store | Adarshh / team | Not started | | |
| Amazon Author Central: create the author page for *Numerology – Numbers That Speak*, add bio, photo and website; send the link to the developer (`amazonAuthor` in `src/data/seo.js`) | Adarshh | Not started | | |
| Instagram bio link: set it to https://www.numericcvaastu.com (it is learn.numericcvaastu.com today); make the bio's consultation count match the site | Adarshh | Not started | | https://www.instagram.com/numerologybyaadarshh/ |
| YouTube channel links: add https://www.numericcvaastu.com to the channel's links and "About" | Adarshh | Not started | | https://www.youtube.com/@Numerologistadarshpandey |
| Wikidata: create an item for Adarshh Panndey (numerologist, author, founder of NumericcVaastu) with sources such as the book and the award. Do this only with independent references; send the link to the developer (`wikidata` in `src/data/seo.js`) | Adarshh / team | Not started | | |

## After each deploy of SEO changes

1. Google Rich Results Test (https://search.google.com/test/rich-results) on:
   - the home page
   - one consultation and one course page
   - a calculator and a blog post
2. Search Console: resubmit the sitemap.
3. Use "URL inspection → Request indexing" on the pages that changed most: home, /consultations, /courses, both calculators, /horoscope and the renamed Mulank post.
4. Bing Webmaster Tools: submit the same URLs (URL Submission).
