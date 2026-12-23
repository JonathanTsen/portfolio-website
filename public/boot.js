// Loaded blocking from <head> on the home page, before first paint, so the page never flashes under the
// launch screen. A file rather than an inline script so the CSP can stay at script-src 'self'.
// Without JavaScript the page renders deployed; a deep link (#contact) skips straight to it (deploy.ts).
document.documentElement.classList.add('js', location.hash.length > 1 ? 'st-deployed' : 'st-idle');
