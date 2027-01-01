// Runs after `expo export`. Adds search-engine and sharing tags to the generated dist/index.html,
// because Expo's template only contains a <title>.
const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'dist', 'index.html');
let html = fs.readFileSync(file, 'utf8');

const SITE = 'https://www.gokakuma.org';
const DESC = 'GO KAKUMA lets you request a boda boda in Kakuma, Turkana County, Kenya, offer your fare and share your trip. Get around Kakuma, safely.';

const tags = `
    <meta name="description" content="${DESC}" />
    <meta name="theme-color" content="#0B0B0C" />
    <link rel="canonical" href="${SITE}/" />
    <link rel="icon" type="image/png" sizes="192x192" href="/favicon.png" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="GO KAKUMA" />
    <meta property="og:title" content="GO KAKUMA – Get around Kakuma, safely" />
    <meta property="og:description" content="${DESC}" />
    <meta property="og:url" content="${SITE}/" />
    <meta property="og:image" content="${SITE}/og-image.png" />
    <meta name="twitter:card" content="summary_large_image" />
    <script type="application/ld+json">${JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'GO KAKUMA',
      alternateName: 'GOK',
      url: `${SITE}/`,
      description: DESC,
      image: `${SITE}/favicon.png`,
    })}</script>
    <noscript>GO KAKUMA is a boda boda ride-request service in Kakuma, Kenya. Please enable JavaScript to use the app. Read our <a href="/about">About</a>, <a href="/privacy">Privacy Policy</a> and <a href="/terms">Terms of Service</a>.</noscript>`;

if (!html.includes('rel="canonical"')) {
  html = html.replace('</head>', `${tags}\n  </head>`);
}
// Make the page title more descriptive for search results.
html = html.replace(/<title>[^<]*<\/title>/, '<title>GO KAKUMA – Get around Kakuma, safely</title>');

fs.writeFileSync(file, html);
console.log('Added SEO and icon tags to dist/index.html');
