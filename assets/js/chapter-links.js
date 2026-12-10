const chapterTabs = Array.from(document.querySelectorAll("nav button[data-tab]"));
const languageLink = document.querySelector(".chapter-links .language-switch");
const peerPage = languageLink.getAttribute("href");

function updateLanguageLink() {
  const selected = chapterTabs.find(tab => tab.matches('[aria-selected="true"], .on, .active'));
  languageLink.href = selected ? peerPage + "#module=" + encodeURIComponent(selected.dataset.tab) : peerPage;
}

const requested = new URLSearchParams(location.hash.slice(1)).get("module");
const requestedTab = chapterTabs.find(tab => tab.dataset.tab === requested);
if (requestedTab) requestedTab.click();
updateLanguageLink();
document.addEventListener("click", updateLanguageLink);
