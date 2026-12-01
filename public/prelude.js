
// Early Boot Protection untuk Google Apps Script HtmlService Iframe
window.handleLoginSubmit = window.handleLoginSubmit || function(e) {
  if (e && e.preventDefault) e.preventDefault();
  return false;
};
window.handleCrudFormSubmit = window.handleCrudFormSubmit || function(e) {
  if (e && e.preventDefault) e.preventDefault();
  return false;
};
window.applyTheme = window.applyTheme || function(t) {
  document.documentElement.setAttribute('data-theme', t || 'emerald');
};
window.openInstallPwaModal = window.openInstallPwaModal || function() {};
