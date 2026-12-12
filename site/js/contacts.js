// Email e telefono non compaiono mai interi nell'HTML, dove li leggerebbero i bot dello
// spam: li compone qui il browser.

// Email: data-user + data-domain
document.querySelectorAll('a[data-user]').forEach((link) => {
  const address = link.dataset.user + String.fromCharCode(64) + link.dataset.domain;
  link.href = 'mail' + 'to:' + address;
  if (!link.querySelector('svg')) link.textContent = address;
});

// Telefono: data-phone contiene il numero scritto al contrario
document.querySelectorAll('a[data-phone]').forEach((link) => {
  const number = [...link.dataset.phone].reverse().join('');
  link.href = 'te' + 'l:' + number.replace(/\s/g, '');
  link.textContent = number;
});
