// The page is intentionally mostly static. This small enhancement keeps the FAQ
// focused: opening one answer closes the others, which mirrors a compact hub UI.
document.querySelectorAll('.faq details').forEach((item) => {
  item.addEventListener('toggle', () => {
    if (!item.open) return;
    document.querySelectorAll('.faq details').forEach((other) => {
      if (other !== item) other.removeAttribute('open');
    });
  });
});
